let ioInstance = null;

function initSocket(io) {
  ioInstance = io;

  io.on('connection', (socket) => {
    console.log(`[Socket.IO] Client connected: ${socket.id}`);

    // Join branch waitlist room
    socket.on('join_branch_waitlist', (branchId) => {
      socket.join(`waitlist_${branchId}`);
      console.log(`[Socket.IO] Client ${socket.id} joined waitlist room waitlist_${branchId}`);
    });

    // Join specific user room for personal notifications and order updates
    socket.on('join_user_channel', (userId) => {
      socket.join(`user_${userId}`);
      console.log(`[Socket.IO] Client ${socket.id} joined user room user_${userId}`);
    });

    // Leave rooms
    socket.on('leave_branch_waitlist', (branchId) => {
      socket.leave(`waitlist_${branchId}`);
    });

    socket.on('disconnect', () => {
      // client disconnected
    });
  });
}

function getIO() {
  return ioInstance;
}

function emitWaitlistUpdate(branchId, payload) {
  if (ioInstance) {
    ioInstance.to(`waitlist_${branchId}`).emit('waitlist_updated', payload);
    ioInstance.emit('admin_waitlist_updated', { branchId, payload });
  }
}

function emitOrderStatusUpdate(userId, order) {
  if (ioInstance) {
    ioInstance.to(`user_${userId}`).emit('order_status_updated', order);
    ioInstance.emit('admin_order_updated', order);
  }
}

function emitUserNotification(userId, notification) {
  if (ioInstance) {
    ioInstance.to(`user_${userId}`).emit('new_notification', notification);
  }
}

module.exports = {
  initSocket,
  getIO,
  emitWaitlistUpdate,
  emitOrderStatusUpdate,
  emitUserNotification
};
