// AR 识别运行时（MediaPipe Tasks Vision）的预热与复用。
//
// 原来两个试戴页都是「拿到摄像头权限 → 开始播放 → 才去下载 wasm 与模型」，
// 移动端上等于串行等待十几 MB。改成页面一打开就在后台拉取并初始化，
// 摄像头授权与模型下载并行；关闭摄像头也不再销毁识别器，再开时直接复用。

const BASE = '/vendor/mediapipe';

// 两个试戴页用的阈值一致，统一放在这里，页面只管要哪种识别器。
const MODELS = {
  hand: {
    path: `${BASE}/hand_landmarker.task`,
    options: {
      runningMode: 'VIDEO',
      numHands: 2,
      minHandDetectionConfidence: 0.35,
      minHandPresenceConfidence: 0.35,
      minTrackingConfidence: 0.45,
    },
  },
  pose: {
    path: `${BASE}/pose_landmarker_lite.task`,
    options: { runningMode: 'VIDEO', numPoses: 1, outputSegmentationMasks: false },
  },
};

const downloads = new Map();
const detectors = new Map();
const listeners = new Set();
let runtimePromise = null;
let filesetPromise = null;
let wasmBlobUrl = null;

function notify() {
  const value = arProgress();
  for (const listener of listeners) {
    try { listener(value); } catch { /* 进度回调出错不影响下载 */ }
  }
}

/** 已启动下载的整体进度，0–1；还没有任何下载时为 0。 */
export function arProgress() {
  let loaded = 0;
  let total = 0;
  for (const entry of downloads.values()) {
    loaded += entry.loaded;
    total += entry.total || entry.loaded;
  }
  return total > 0 ? Math.min(1, loaded / total) : 0;
}

/** 订阅下载进度，返回取消订阅函数。 */
export function onArProgress(listener) {
  listeners.add(listener);
  listener(arProgress());
  return () => listeners.delete(listener);
}

function startDownload(url) {
  if (downloads.has(url)) return downloads.get(url).promise;
  const entry = { loaded: 0, total: 0, promise: null };
  entry.promise = (async () => {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`识别模型下载失败（${response.status}）`);
    entry.total = Number(response.headers.get('content-length')) || 0;
    if (!response.body) {
      const bytes = new Uint8Array(await response.arrayBuffer());
      entry.loaded = entry.total = bytes.length;
      notify();
      return bytes;
    }
    const reader = response.body.getReader();
    const chunks = [];
    let size = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      size += value.length;
      entry.loaded = size;
      if (!entry.total) entry.total = size;
      notify();
    }
    const bytes = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.length;
    }
    return bytes;
  })().catch(error => {
    // 预热失败不留给后面复用，真正要用时会重新下载。
    downloads.delete(url);
    throw error;
  });
  downloads.set(url, entry);
  return entry.promise;
}

function releaseDownload(url) {
  downloads.delete(url);
}

function loadRuntime() {
  runtimePromise ??= (async () => {
    const vision = await import(`${BASE}/vision_bundle.mjs`);
    const fileset = await vision.FilesetResolver.forVisionTasks(`${BASE}/wasm`);
    return { vision, fileset };
  })().catch(error => {
    runtimePromise = null;
    throw error;
  });
  return runtimePromise;
}

// wasm 二进制预取后用 blob 地址交给 MediaPipe，避免它自己再请求一次；
// 连接策略已允许 blob:，脚本仍走原地址，不涉及 script-src。
function filesetWithWasm() {
  filesetPromise ??= (async () => {
    const { fileset } = await loadRuntime();
    const bytes = await startDownload(fileset.wasmBinaryPath).catch(() => null);
    if (!bytes) return fileset;
    wasmBlobUrl = URL.createObjectURL(new Blob([bytes], { type: 'application/wasm' }));
    releaseDownload(fileset.wasmBinaryPath);
    return { ...fileset, wasmBinaryPath: wasmBlobUrl };
  })().catch(error => {
    filesetPromise = null;
    throw error;
  });
  return filesetPromise;
}

/** 后台预取运行时与指定识别器的模型文件，不创建识别器。 */
export function prefetchArRuntime(kinds = Object.keys(MODELS)) {
  const jobs = [
    loadRuntime().then(({ fileset }) => {
      startDownload(fileset.wasmLoaderPath).catch(() => {});
      startDownload(fileset.wasmBinaryPath).catch(() => {});
    }),
  ];
  for (const kind of kinds) if (MODELS[kind]) jobs.push(startDownload(MODELS[kind].path));
  return Promise.allSettled(jobs);
}

/** 取识别器；同一类型只创建一次，跨摄像头开关复用。 */
export function getArDetector(kind) {
  if (!MODELS[kind]) return Promise.reject(new Error('未知的识别器类型：' + kind));
  if (!detectors.has(kind)) {
    const promise = (async () => {
      const { vision } = await loadRuntime();
      const Model = kind === 'pose' ? vision.PoseLandmarker : vision.HandLandmarker;
      const bytes = await startDownload(MODELS[kind].path).catch(() => null);
      const baseOptions = bytes ? { modelAssetBuffer: bytes } : { modelAssetPath: MODELS[kind].path };
      const options = { baseOptions, ...MODELS[kind].options };
      let detector;
      try {
        detector = await Model.createFromOptions(await filesetWithWasm(), options);
      } catch (error) {
        // blob 形式的 wasm 在个别环境不可用时，退回 MediaPipe 自己加载。
        if (!wasmBlobUrl) throw error;
        URL.revokeObjectURL(wasmBlobUrl);
        wasmBlobUrl = null;
        filesetPromise = null;
        detector = await Model.createFromOptions((await loadRuntime()).fileset, options);
      }
      releaseDownload(MODELS[kind].path);
      return detector;
    })().catch(error => {
      detectors.delete(kind);
      throw error;
    });
    detectors.set(kind, promise);
  }
  return detectors.get(kind);
}

/** 后台创建识别器，失败静默（真正使用时再报错）。 */
export function prewarmArDetectors(kinds = Object.keys(MODELS)) {
  return Promise.allSettled(kinds.filter(kind => MODELS[kind]).map(kind => getArDetector(kind)));
}

/** 页面卸载时释放 wasm 与识别器占用的内存。 */
export function disposeArRuntime() {
  for (const promise of detectors.values()) promise.then(detector => detector.close()).catch(() => {});
  detectors.clear();
  if (wasmBlobUrl) URL.revokeObjectURL(wasmBlobUrl);
  wasmBlobUrl = null;
  filesetPromise = null;
  runtimePromise = null;
  downloads.clear();
  listeners.clear();
}
