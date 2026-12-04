const transientStatus = new Set([408, 429, 502, 503, 504]);

// Keep the timeout active while a slow or interrupted response body is read.
export async function readPageJSON(url, options = {}, timeout = 15000) {
  for (let attempt = 0; ; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeout);
    let retryable = true;
    try {
      const response = await fetch(url, {...options, signal:controller.signal});
      retryable = transientStatus.has(response.status) && !response.headers.has('Retry-After');
      if (!response.ok) {
        const problem = await response.json().catch(() => null);
        throw new Error(problem?.error || `请求失败（${response.status}）`);
      }
      retryable = true;
      return await response.json();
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
