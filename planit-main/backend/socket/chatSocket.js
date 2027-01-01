const { setting } = require('../services/settings');
const { isEventToken, isActiveStaff, canUseSocket } = require('../middleware/auth');
const Event = require('../models/Event');
const jwt = require('jsonwebtoken');
const { secrets } = require('../keys');
const Message = require('../models/Message');

// ─────────────────────────────────────────────────────────────────────────────
// SOCKET-LEVEL RATE LIMITER
// express-rate-limit only applies to HTTP routes.  Chat messages travel over
// the WebSocket connection (Socket.IO "send_message" events), so they bypass
// every HTTP middleware.  This in-memory limiter runs directly inside the
// socket event handlers where it can actually intercept the traffic.
//
// Design: sliding-window per socket.id
//   • Stores an array of timestamps for each socket
//   • On every message, prunes entries older than WINDOW_MS
//   • Rejects the event if the remaining count >= MAX_MESSAGES
//   • Emits a structured "rate_limited" event so the client can show a toast
//   • Cleans up the Map entry when the socket disconnects
// ─────────────────────────────────────────────────────────────────────────────

const WINDOW_MS    = 60 * 1000; // 1-minute rolling window
const maxMessages  = () => setting('chat.socketPerMinute');
const WARN_LEFT    = 5;         // warn the user when this few are left

// socketId → array of message timestamps (milliseconds)
const messageTimestamps = new Map();

/**
 * Returns { allowed, remaining, resetInMs }
 * Mutates the timestamps Map as a side-effect (prune + push).
 */
function checkSocketRateLimit(socketId) {
  const now = Date.now();
  const cutoff = now - WINDOW_MS;

  // Get or initialise the window for this socket
  let timestamps = messageTimestamps.get(socketId) || [];

  // Prune timestamps outside the rolling window
  timestamps = timestamps.filter(ts => ts > cutoff);

  if (timestamps.length >= maxMessages()) {
    // Do NOT push — reject before recording
    messageTimestamps.set(socketId, timestamps);
    const oldestInWindow = timestamps[0];
    return {
      allowed:   false,
      remaining: 0,
      resetInMs: oldestInWindow + WINDOW_MS - now,
    };
  }

  // Allow and record
  timestamps.push(now);
  messageTimestamps.set(socketId, timestamps);

  return {
    allowed:   true,
    remaining: maxMessages() - timestamps.length,
    resetInMs: WINDOW_MS,
  };
}

// ─────────────────────────────────────────────────────────────────────────────

module.exports = (io) => {
  // Authenticate every socket connection via JWT
  io.use(async (socket, next) => {
    const token = socket.handshake.auth.token || socket.handshake.query.token;

    if (!token) {
      return next(new Error('Authentication error: No token provided'));
    }

    try {
      const decoded = jwt.verify(token, secrets.jwt);
      const isAdminSession = decoded.isAdmin === true && !decoded.restricted && !decoded.isDemo;
      // Only event sessions and admin sessions connect: no poll, override or alert-link tokens.
      if (!isAdminSession && decoded.isAdminAccess !== true && !isEventToken(decoded, decoded.eventId)) return next(new Error('Authentication error: Invalid token'));
      socket.token = token;
      if (decoded.role === 'staff' && !(await isActiveStaff(decoded))) return next(new Error('Authentication error: Invalid token'));
      if (isAdminSession && !decoded.isAdminAccess) {
        decoded.isAdminAccess = true;
        decoded.role = 'organizer';
        decoded.username = decoded.username || decoded.name || 'ADMIN';
      }
      socket.user = decoded;
      next();
    } catch (error) {
      next(new Error('Authentication error: Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    require('./safeSocket')(socket);
    console.log(`User connected: ${socket.user.username} (${socket.id})`);

    // Initialise a clean rate-limit window for this socket
    messageTimestamps.set(socket.id, []);

    // Refuses the action and drops the room, so a session that has ended also stops receiving.
    const allowed = async (eventId) => {
      if (await canUseSocket(socket.user, socket.token, eventId)) return true;
      socket.leave(`event_${eventId}`);
      socket.emit('error', { message: 'Unauthorized' });
      return false;
    };
    // Typing fires on every keystroke, so its answer is reused for a few seconds.
    let typing = {};
    const mayType = (eventId) => {
      if (typing.eventId !== eventId || Date.now() - typing.at > 10000) {
        typing = { eventId, at: Date.now(), ok: canUseSocket(socket.user, socket.token, eventId) };
      }
      return typing.ok;
    };

    // ── Join event room ──────────────────────────────────────────────────────
    socket.on('join_event', async (eventId) => {
      const isAdminAccess = socket.user.isAdminAccess === true;
      try {
        if (!(await canUseSocket(socket.user, socket.token, eventId))) {
          return socket.emit('error', { message: 'Unauthorized access to event' });
        }
      } catch (err) {
        console.error('join_event failed:', err.message);
        return socket.emit('error', { message: 'Could not join the event. Please refresh.' });
      }

      if (!isAdminAccess && await require('../middleware/blockedEvents').isBlocked(eventId).catch(() => false)) {
        return socket.emit('error', { message: 'This event is not available.' });
      }
      socket.join(`event_${eventId}`);
      console.log(`${socket.user.username}${isAdminAccess ? ' (ADMIN)' : ''} joined event ${eventId}`);

      socket.to(`event_${eventId}`).emit('user_joined', {
        username:  socket.user.username,
        timestamp: new Date(),
      });

      io.in(`event_${eventId}`).allSockets().then(sockets => {
        socket.emit('room_info', { participants: sockets.size });
      });
    });

    // ── Leave event room ─────────────────────────────────────────────────────
    socket.on('leave_event', (eventId) => {
      if (!socket.rooms.has(`event_${eventId}`)) return; // no fake "left" notices to other events
      socket.leave(`event_${eventId}`);
      console.log(`${socket.user.username} left event ${eventId}`);

      socket.to(`event_${eventId}`).emit('user_left', {
        username:  socket.user.username,
        timestamp: new Date(),
      });
    });

    // ── Send message (rate-limited) ──────────────────────────────────────────
    socket.on('send_message', async (data) => {
      try {
        const { eventId, content } = data;
        if (!(await allowed(eventId))) return;

        const chatCfg = await Event.findById(eventId).select('settings').lean();
        if (chatCfg?.settings?.allowChat === false) {
          socket.emit('error', { message: 'The organizer has turned chat off.' });
          return;
        }

        // ── Rate limit check ─────────────────────────────────────────────────
        const limit = checkSocketRateLimit(socket.id);

        if (!limit.allowed) {
          const retryAfterSec = Math.ceil(limit.resetInMs / 1000);
          socket.emit('rate_limited', {
            message: `Too many messages. Slow down — try again in ${retryAfterSec}s.`,
            retryAfterMs: limit.resetInMs,
          });
          console.warn(
            `Rate limit hit: ${socket.user.username} (${socket.id}) — ` +
            `retry in ${retryAfterSec}s`
          );
          return; // Drop the message entirely — do NOT save or broadcast
        }

        // Warn the user when they are approaching the limit
        if (limit.remaining <= WARN_LEFT) {
          socket.emit('rate_limit_warning', {
            message: `Slow down — you can send ${limit.remaining} more message${limit.remaining === 1 ? '' : 's'} in this minute.`,
            remaining: limit.remaining,
          });
        }
        // ────────────────────────────────────────────────────────────────────

        // Validate content
        if (!content || content.trim().length === 0 || content.length > 5000) {
          socket.emit('error', { message: 'Invalid message content' });
          return;
        }

        // Save and broadcast
        const message = new Message({
          eventId,
          username: socket.user.username,
          content:  content.trim(),
          type:     'text',
        });

        await message.save();
        io.to(`event_${eventId}`).emit('new_message', message);

        // Fire webhooks non-blocking
        const { fireWebhooks } = require('../routes/events');
        fireWebhooks(eventId, 'message_sent', {
          username: socket.user.username,
          message: content.trim().slice(0, 200),
        }).catch(() => {});

      } catch (error) {
        console.error('Error sending message:', error);
        socket.emit('error', { message: 'Failed to send message' });
      }
    });

    // ── Typing indicators ────────────────────────────────────────────────────
    socket.on('typing_start', async (eventId) => {
      if (!(await mayType(eventId))) return;
      socket.to(`event_${eventId}`).emit('user_typing', { username: socket.user.username });
    });

    socket.on('typing_stop', async (eventId) => {
      if (!(await mayType(eventId))) return;
      socket.to(`event_${eventId}`).emit('user_stopped_typing', { username: socket.user.username });
    });

    // ── Edit message ─────────────────────────────────────────────────────────
    socket.on('edit_message', async (data) => {
      try {
        const { eventId, messageId, content } = data;
        if (!(await allowed(eventId))) return;

        const message = await Message.findOne({
          _id:      messageId,
          eventId,
          username: socket.user.username,
        });

        if (!message) {
          socket.emit('error', { message: 'Message not found or unauthorized' });
          return;
        }

        message.content  = content;
        message.isEdited = true;
        message.editedAt = new Date();
        await message.save();

        io.to(`event_${eventId}`).emit('message_edited', message);

      } catch (error) {
        console.error('Error editing message:', error);
        socket.emit('error', { message: 'Failed to edit message' });
      }
    });

    // ── Delete message ───────────────────────────────────────────────────────
    socket.on('delete_message', async (data) => {
      try {
        const { eventId, messageId } = data;
        if (!(await allowed(eventId))) return;

        const message = await Message.findOne({ _id: messageId, eventId });

        if (!message) {
          socket.emit('error', { message: 'Message not found' });
          return;
        }

        if (message.username !== socket.user.username && socket.user.role !== 'organizer') {
          socket.emit('error', { message: 'Unauthorized to delete this message' });
          return;
        }

        await message.softDelete();
        io.to(`event_${eventId}`).emit('message_deleted', { messageId });

      } catch (error) {
        console.error('Error deleting message:', error);
        socket.emit('error', { message: 'Failed to delete message' });
      }
    });

    // ── Reactions ────────────────────────────────────────────────────────────
    socket.on('add_reaction', async (data) => {
      try {
        const { eventId, messageId, emoji } = data;
        if (!(await allowed(eventId))) return;

        const message = await Message.findOne({ _id: messageId, eventId });
        if (!message) { socket.emit('error', { message: 'Message not found' }); return; }

        await message.addReaction(emoji, socket.user.username);

        io.to(`event_${eventId}`).emit('reaction_added', {
          messageId,
          emoji,
          username: socket.user.username,
        });

      } catch (error) {
        console.error('Error adding reaction:', error);
        socket.emit('error', { message: 'Failed to add reaction' });
      }
    });

    socket.on('remove_reaction', async (data) => {
      try {
        const { eventId, messageId, emoji } = data;
        if (!(await allowed(eventId))) return;

        const message = await Message.findOne({ _id: messageId, eventId });
        if (!message) { socket.emit('error', { message: 'Message not found' }); return; }

        await message.removeReaction(emoji, socket.user.username);

        io.to(`event_${eventId}`).emit('reaction_removed', {
          messageId,
          emoji,
          username: socket.user.username,
        });

      } catch (error) {
        console.error('Error removing reaction:', error);
        socket.emit('error', { message: 'Failed to remove reaction' });
      }
    });

    // ── Disconnect — clean up rate-limit state ───────────────────────────────
    socket.on('disconnect', () => {
      console.log(`User disconnected: ${socket.user.username} (${socket.id})`);

      // Free memory — no need to keep timestamps for dead sockets
      messageTimestamps.delete(socket.id);

      const rooms = Array.from(socket.rooms).filter(r => r.startsWith('event_'));
      rooms.forEach(room => {
        socket.to(room).emit('user_disconnected', {
          username:  socket.user.username,
          timestamp: new Date(),
        });
      });
    });

    socket.on('error', (error) => {
      console.error('Socket error:', error);
    });
  });

  io.engine.on('connection_error', (err) => {
    console.error('Connection error:', err);
  });
};
