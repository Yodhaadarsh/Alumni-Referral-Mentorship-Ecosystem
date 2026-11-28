const jwt = require('jsonwebtoken');
const Message = require('./models/Message');
const User = require('./models/User');
const MentorshipRequest = require('./models/MentorshipRequest');
const notify = require('./utils/notify');

// room id = the two user ids sorted and joined with "_"
module.exports = io => {
  io.use((socket, next) => {
    try { socket.userId = jwt.verify(socket.handshake.auth.token, process.env.JWT_SECRET).id; socket.data.userId = socket.userId; next(); }
    catch { next(new Error('unauthorized')); }
  });

  io.on('connection', socket => {
    socket.join(`user:${socket.userId}`);   // personal room, used for "incoming call" alerts

    // ---------------- chat
    socket.on('join', room => room.split('_').includes(socket.userId) && socket.join(room));
    socket.on('message', async ({ room, text }) => {
      if (!socket.rooms.has(room) || !text?.trim()) return;
      const msg = await Message.create({ room, sender: socket.userId, text });
      io.to(room).emit('message', msg);
      const other = room.split('_').find(id => id !== socket.userId);
      notify(other, 'New message', text.slice(0, 80));
    });

    // ---------------- video calls (WebRTC set-up)
    // The server only relays offers, answers and ICE candidates. Audio and video go directly between the two browsers.
    const leaveCall = () => {
      if (!socket.callKey) return;
      socket.to(socket.callKey).emit('call:peer-left'); socket.leave(socket.callKey); socket.callKey = null;
    };
    socket.on('call:join', async room => {
      const ids = String(room).split('_');
      if (ids.length !== 2 || !ids.includes(socket.userId)) return socket.emit('call:denied', 'You cannot join this call.');
      const [a, b] = ids; const other = a === socket.userId ? b : a;
      const allowed = await MentorshipRequest.exists({ status: 'accepted', $or: [{ student: a, alumni: b }, { student: b, alumni: a }] });
      if (!allowed) return socket.emit('call:denied', 'Video calls are available after a mentorship request is accepted.');
      const key = `call:${room}`;
      if ((await io.in(key).fetchSockets()).some(m => m.data.userId === socket.userId)) return socket.emit('call:denied', 'You are already in this call in another tab.');
      leaveCall(); socket.join(key); socket.callKey = key; socket.data.joinedAt = Number(process.hrtime.bigint() / 1000n);
      const others = (await io.in(key).fetchSockets()).filter(m => m.id !== socket.id);
      others.filter(m => m.data.joinedAt < socket.data.joinedAt).forEach(m => m.emit('call:peer-joined'));   // the person already waiting starts the connection
      if (!others.length) {                                                                                    // nobody there yet: ring the other person
        const me = await User.findById(socket.userId).select('name');
        io.to(`user:${other}`).emit('call:incoming', { from: socket.userId, name: me?.name });
        notify(other, 'Incoming video call', `${me?.name || 'Someone'} is calling you`);
      }
    });
    socket.on('call:signal', ({ room, data }) => { if (socket.callKey && socket.callKey === `call:${room}`) socket.to(socket.callKey).emit('call:signal', data); });
    socket.on('call:leave', leaveCall);
    socket.on('disconnecting', leaveCall);
  });
};
