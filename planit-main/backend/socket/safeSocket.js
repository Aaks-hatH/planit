// A bad payload must not crash the server: every handler on this socket is wrapped. (Finding 50)
module.exports = (socket) => {
  if (socket.wrapped) return;
  socket.wrapped = true;
  const on = socket.on.bind(socket);
  socket.on = (name, handler) => on(name, async (...args) => {
    try { await handler(...args); } catch (err) { console.error(`[socket] ${name} failed:`, err.message); }
  });
};
