import { io } from 'socket.io-client';
import { API, tokenStore } from './api';

// Video call set-up over Socket.io: the server only relays offers, answers and ICE candidates between the two users.
// The video itself flows directly between the two browsers (WebRTC).
export function connectCall(room, h) {
  const socket = io(API, { auth: { token: tokenStore.get() } });
  socket.on('connect', () => socket.emit('call:join', room));
  socket.on('call:peer-joined', () => h.onPeerJoined());
  socket.on('call:signal', d => h.onSignal(d));
  socket.on('call:peer-left', () => h.onPeerLeft());
  socket.on('call:denied', m => h.onDenied(m));
  socket.on('connect_error', () => h.onDenied('Cannot reach the server. Start the backend and try again.'));
  return { send: data => socket.emit('call:signal', { room, data }), leave: () => { socket.emit('call:leave', room); socket.disconnect(); } };
}

// Shows the "is calling you" banner when someone starts a call with this user.
export function watchIncoming(userId, cb) {
  const socket = io(API, { auth: { token: tokenStore.get() } });
  socket.on('call:incoming', cb);
  return () => socket.disconnect();
}
