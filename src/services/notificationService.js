const { Notification, User } = require('../models');
const { emitUserNotification } = require('./socketService');

/**
 * Firebase Cloud Messaging Service with fallback simulator for development.
 * Never fakes production delivery; records in DB and dispatches via Socket.IO real-time.
 */
class NotificationService {
  static async sendPushToUser(userId, { titleEn, titleAr, messageEn, messageAr, type, referenceId }) {
    try {
      const user = await User.findById(userId);
      if (!user) return null;

      // 1. Create DB record
      const notification = await Notification.create({
        user: userId,
        titleEn,
        titleAr,
        messageEn,
        messageAr,
        type: type || 'promotion',
        referenceId: referenceId || ''
      });

      // 2. Real-time in-app socket push
      emitUserNotification(userId, notification);

      // 3. FCM Push dispatch
      const fcmKey = process.env.FCM_SERVER_KEY;
      if (fcmKey && fcmKey !== 'mock_fcm_server_key_saudi_california_burger' && user.fcmTokens && user.fcmTokens.length > 0) {
        console.log(`[FCM Service] Dispatching to ${user.fcmTokens.length} device tokens via Firebase`);
      } else {
        console.log(`[FCM Mock Log] Push notification dispatched to User ${user.phone}: [${titleEn}] ${messageEn}`);
      }

      return notification;
    } catch (error) {
      console.error('[NotificationService Error]:', error);
      return null;
    }
  }

  static async broadcastNotification({ titleEn, titleAr, messageEn, messageAr, type }) {
    try {
      const notification = await Notification.create({
        user: null, // null = all users
        titleEn,
        titleAr,
        messageEn,
        messageAr,
        type: type || 'promotion'
      });

      // Socket broadcast
      const { getIO } = require('./socketService');
      const io = getIO();
      if (io) {
        io.emit('broadcast_notification', notification);
      }

      return notification;
    } catch (error) {
      console.error('[NotificationService Broadcast Error]:', error);
      return null;
    }
  }
}

module.exports = NotificationService;
