const transientStatus = new Set([408, 429, 502, 503, 504]);

// Limit time without progress, including the initial wait for response headers.
export async function readPageJSON(url, options = {}, timeout = 30000) {
  for (let attempt = 0; ; attempt++) {
    const controller = new AbortController();
    let timer;
    function progress() {
      clearTimeout(timer);
      timer = setTimeout(() => controller.abort(), timeout);
    }
    progress();
    let retryable = true;
    try {
      const response = await fetch(url, {...options, signal:controller.signal});
      progress();
      retryable = transientStatus.has(response.status) && !response.headers.has('Retry-After');
      if (!response.ok) {
        const problem = await response.json().catch(() => null);
        throw new Error(problem?.error || `请求失败（${response.status}）`);
      }
      retryable = true;
      if (!response.body) return await response.json();
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      const parts = [];
      try {
        while (true) {
          const {value,done} = await reader.read();
          if (done) break;
          progress();
          parts.push(decoder.decode(value,{stream:true}));
        }
        parts.push(decoder.decode());
        return JSON.parse(parts.join(''));
      } finally {
        reader.releaseLock();
      }
    } catch (error) {
      if (attempt || !retryable) {
        if (controller.signal.aborted) throw new Error('网络响应超时，请刷新重试');
        throw error;
      }
    } finally {
      clearTimeout(timer);
    }
    await new Promise(resolve => setTimeout(resolve, 350));
  }
}
