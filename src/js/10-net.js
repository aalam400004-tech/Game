/* ================= net: PeerJS rooms (moved as-is from the live page) =================
   صاحب أول دخول للاسم هو المضيف ويوزّع حالة الجميع؛ الباقون يتصلون به. */
function joinRoom(name) {
  return new Promise((resolve, reject) => {
    const hostId = 'bottleflip-' + name, conns = new Map(), others = new Map();
    let peer, isHost = true, mine = {}, onChange = null, onLost = null, timer = 0, done = false, dead = false;
    const emit = () => { if (onChange) onChange(); };
    const lost = () => { if (dead) return; api.leave(); if (onLost) onLost(); };
    const all = () => [[peer.id, mine], ...others];
    const send = () => {
      for (const c of conns.values()) if (c.open) c.send(isHost ? { list: all() } : { p: mine });
    };
    const drop = (id) => {
      if (!isHost) return lost();
      conns.delete(id); others.delete(id); send(); emit();
    };
    const wire = (c) => {
      c.seen = Date.now();
      c.on('open', () => { conns.set(c.peer, c); send(); if (!isHost) ready(); });
      c.on('data', (d) => {
        c.seen = Date.now();
        if (!d) return;
        if (isHost && d.p) {
          const changed = JSON.stringify(others.get(c.peer)) !== JSON.stringify(d.p);
          others.set(c.peer, d.p); if (changed) { send(); emit(); }
        } else if (!isHost && Array.isArray(d.list)) {
          others.clear();
          for (const [id, p] of d.list) if (id !== peer.id) others.set(id, p);
          emit();
        }
      });
      c.on('close', () => drop(c.peer));
    };
    const api = {
      peers: () => all().map(([id, p]) => ({ kind: 'viewer', peer: id, presence: p, isMe: id === peer.id, sameTab: id === peer.id })),
      presence: (p) => { mine = p; send(); emit(); return Promise.resolve(); },
      onPeers: (cb, err) => { onChange = cb; onLost = err; return () => { onChange = onLost = null; }; },
      leave: () => { dead = true; clearInterval(timer); peer.destroy(); return Promise.resolve(); }
    };
    const fail = () => { if (done) return; done = true; dead = true; clearTimeout(limit); peer.destroy(); reject(new Error('join')); };
    const ready = () => {
      if (done) return; done = true; clearTimeout(limit);
      timer = setInterval(() => {
        send();
        for (const [id, c] of conns) if (Date.now() - c.seen > 30000) { c.close(); drop(id); }
      }, 2000);
      resolve(api);
    };
    const limit = setTimeout(fail, 15000);
    const start = (id) => {
      peer = id ? new Peer(id) : new Peer();
      peer.on('open', () => {
        if (isHost) ready(); else wire(peer.connect(hostId, { reliable: true }));
      });
      peer.on('connection', wire);
      peer.on('disconnected', () => { if (!dead && !peer.destroyed) peer.reconnect(); });
      peer.on('error', (e) => {
        if (e.type === 'unavailable-id' && !done) { isHost = false; peer.destroy(); start(); }
        else if (!done) fail();
      });
    };
    start(hostId);
  });
}
const NET = typeof window.Peer === 'function' ? { join: joinRoom } : null;
