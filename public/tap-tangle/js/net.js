// A WebSocket that reconnects by itself and lets screens listen for message types.

export function serverURL() {
  const q = new URLSearchParams(location.search).get('ws');
  if (q) return q;
  const h = location.hostname;
  if (h === 'arash-ahmadi.com' || h === 'www.arash-ahmadi.com') return 'wss://tangle.arash-ahmadi.com/ws';
  return `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`;
}

export class Net {
  constructor(onOpen) {
    this.handlers = new Map();
    this.onOpen = onOpen;
    this.tries = 0;
    this.closed = false;
    this.connect();
    this.badge = document.getElementById('net');
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && (!this.ws || this.ws.readyState > 1)) this.connect();
    });
  }

  connect() {
    if (this.closed) return;
    clearTimeout(this.retry);
    try { this.ws?.close(); } catch {}
    const ws = new WebSocket(serverURL());
    this.ws = ws;
    ws.onopen = () => {
      this.tries = 0;
      this.show(null);
      this.onOpen?.();
    };
    ws.onmessage = (e) => {
      let m; try { m = JSON.parse(e.data); } catch { return; }
      for (const f of this.handlers.get(m.t) || []) f(m);
      for (const f of this.handlers.get('*') || []) f(m);
    };
    ws.onclose = (e) => {
      if (this.ws !== ws || this.closed) return;
      if (e.code === 4003) return; // kicked
      this.tries++;
      this.show(this.tries > 1 ? 'Reconnecting…' : null);
      this.retry = setTimeout(() => this.connect(), Math.min(4000, 300 * 2 ** Math.min(this.tries, 4)));
    };
    ws.onerror = () => {};
  }

  show(text) {
    if (!this.badge) return;
    this.badge.hidden = !text;
    this.badge.textContent = text || '';
  }

  on(type, f) {
    if (!this.handlers.has(type)) this.handlers.set(type, []);
    this.handlers.get(type).push(f);
    return this;
  }

  send(msg) {
    if (this.ws && this.ws.readyState === 1) { this.ws.send(JSON.stringify(msg)); return true; }
    return false;
  }

  close() { this.closed = true; try { this.ws?.close(); } catch {} }
}
