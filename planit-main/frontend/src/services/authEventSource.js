// Like EventSource, but sends the login token in a header so it never appears in a URL or a log.
export default function authEventSource(url, token) {
  const ctrl = new AbortController();
  let timer;
  const es = { onopen: null, onmessage: null, onerror: null, close() { ctrl.abort(); clearTimeout(timer); } };

  async function connect() {
    let retry = true;
    try {
      const res = await fetch(url, { headers: { Accept: 'text/event-stream', Authorization: `Bearer ${token}` }, cache: 'no-store', signal: ctrl.signal });
      if (!res.ok) { retry = res.status !== 401 && res.status !== 403; throw new Error(`Stream failed: ${res.status}`); }
      es.onopen?.();
      const reader = res.body.getReader(), decoder = new TextDecoder();
      let buf = '';
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        const blocks = buf.split(/\r?\n\r?\n/);
        buf = blocks.pop();
        for (const block of blocks) {
          const lines = block.split(/\r?\n/);
          if (lines.some(l => l.startsWith('event:') && l.slice(6).trim() !== 'message')) continue;
          const data = lines.filter(l => l.startsWith('data:')).map(l => l.slice(5).replace(/^ /, ''));
          if (data.length) es.onmessage?.({ data: data.join('\n') });
        }
      }
    } catch { /* handled below */ }
    if (ctrl.signal.aborted) return;
    es.onerror?.();
    if (retry && !ctrl.signal.aborted) timer = setTimeout(connect, 3000);
  }
  connect();
  return es;
}
