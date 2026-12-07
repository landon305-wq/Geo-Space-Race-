// Fore! — private rooms over WebRTC (PeerJS public broker). The host relays everyone's progress.
(function () {
const PREFIX = 'fore-golf-v1-', ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function niceError(e) {
  const t = e && e.type;
  if (t === 'network' || t === 'server-error' || t === 'socket-error') return 'Could not reach the matchmaking server. Check your internet connection.';
  if (t === 'browser-incompatible') return 'Your browser does not support online play.';
  return (e && e.message) || 'Connection error';
}
class Net {
  constructor() { this.peer = null; this.conns = new Map(); this.isHost = false; this.hostConn = null; this.handlers = {}; this.code = null; this.id = null; }
  on(type, fn) { this.handlers[type] = fn; }
  emit(type, msg, from) { const h = this.handlers[type]; if (h) h(msg, from); }
  get available() { return typeof window.Peer === 'function'; }
  host() {
    return new Promise((resolve, reject) => {
      if (!this.available) return reject(new Error('The online library failed to load. Check your connection and refresh.'));
      const tryOpen = (attempt) => {
        const code = Array.from({ length: 5 }, () => ALPHA[Math.floor(Math.random() * ALPHA.length)]).join('');
        const peer = new window.Peer(PREFIX + code, { debug: 0 }); let done = false;
        peer.on('open', () => { done = true; this.peer = peer; this.isHost = true; this.code = code; this.id = 'host'; resolve(code); });
        peer.on('connection', (conn) => this.accept(conn));
        peer.on('error', (e) => { if (!done && e.type === 'unavailable-id' && attempt < 4) { peer.destroy(); tryOpen(attempt + 1); return; } if (!done) reject(new Error(niceError(e))); });
        peer.on('disconnected', () => { try { peer.reconnect(); } catch (e) {} });
      };
      tryOpen(0);
    });
  }
  accept(conn) {
    conn.on('open', () => { this.conns.set(conn.peer, conn); });
    conn.on('data', (d) => { if (d && d.type) this.emit(d.type, d, conn.peer); });
    const gone = () => { if (this.conns.has(conn.peer)) { this.conns.delete(conn.peer); this.emit('_leave', null, conn.peer); } };
    conn.on('close', gone); conn.on('error', gone);
  }
  join(code) {
    return new Promise((resolve, reject) => {
      if (!this.available) return reject(new Error('The online library failed to load. Check your connection and refresh.'));
      code = String(code || '').trim().toUpperCase();
      if (!/^[A-Z0-9]{5}$/.test(code)) return reject(new Error('Room codes are 5 letters or numbers.'));
      const peer = new window.Peer({ debug: 0 }); let done = false;
      const timer = setTimeout(() => { if (!done) { done = true; peer.destroy(); reject(new Error('Could not reach that room. Check the code and try again.')); } }, 12000);
      peer.on('open', (id) => {
        this.peer = peer; this.id = id;
        const conn = peer.connect(PREFIX + code, { reliable: true });
        conn.on('open', () => { if (done) return; done = true; clearTimeout(timer); this.hostConn = conn; this.code = code; resolve(); });
        conn.on('data', (d) => { if (d && d.type) this.emit(d.type, d, 'host'); });
        conn.on('close', () => this.emit('_hostLeft')); conn.on('error', () => this.emit('_hostLeft'));
      });
      peer.on('error', (e) => { if (!done) { done = true; clearTimeout(timer); reject(new Error(e.type === 'peer-unavailable' ? 'No room found with that code.' : niceError(e))); } });
    });
  }
  send(id, msg) { const c = this.conns.get(id); if (c && c.open) c.send(msg); }
  broadcast(msg) { for (const c of this.conns.values()) if (c.open) c.send(msg); }
  toHost(msg) { if (this.hostConn && this.hostConn.open) this.hostConn.send(msg); }
  close() {
    try { for (const c of this.conns.values()) c.close(); if (this.hostConn) this.hostConn.close(); if (this.peer) this.peer.destroy(); } catch (e) {}
    this.peer = null; this.conns.clear(); this.hostConn = null; this.isHost = false; this.code = null; this.handlers = {};
  }
}
window.ForeNet = Net;
})();
