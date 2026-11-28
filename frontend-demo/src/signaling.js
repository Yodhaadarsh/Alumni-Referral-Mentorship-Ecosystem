// Frontend-only demo: two browser tabs on the same computer set up the call through BroadcastChannel (no server needed).
// The full build uses Socket.io instead (see client/src/signaling.js). The video itself always flows directly between browsers (WebRTC).
export function connectCall(room, h, { userId, peerId, name }) {
  const ch = new BroadcastChannel('call:' + room);
  const myTs = Date.now() + Math.random(); let started = false;
  const iAmFirst = (ts, from) => myTs < ts || (myTs === ts && userId < from);   // the one who joined first starts the connection
  const meet = (ts, from) => { if (!started && iAmFirst(ts, from)) { started = true; h.onPeerJoined(); } };
  ch.onmessage = ({ data: m }) => {
    if (m.from === userId) return;                                              // ignore another tab of the same user
    if (m.t === 'join') { ch.postMessage({ t: 'here', from: userId, ts: myTs }); meet(m.ts, m.from); }
    else if (m.t === 'here') meet(m.ts, m.from);
    else if (m.t === 'signal') h.onSignal(m.data);
    else if (m.t === 'leave') { started = false; h.onPeerLeft(); }
  };
  ch.postMessage({ t: 'join', from: userId, ts: myTs });
  const bell = new BroadcastChannel('incoming-calls'); bell.postMessage({ to: peerId, from: userId, name }); bell.close();   // ring the other person
  const bye = () => ch.postMessage({ t: 'leave', from: userId });
  window.addEventListener('beforeunload', bye);
  return { send: data => ch.postMessage({ t: 'signal', from: userId, data }), leave: () => { bye(); window.removeEventListener('beforeunload', bye); ch.close(); } };
}

// Shows the "is calling you" banner when another tab starts a call with this user.
export function watchIncoming(userId, cb) {
  const ch = new BroadcastChannel('incoming-calls');
  ch.onmessage = ({ data }) => { if (data.to === userId) cb(data); };
  return () => ch.close();
}
