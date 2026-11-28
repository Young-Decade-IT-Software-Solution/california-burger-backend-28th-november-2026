const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // null for broadcast
    titleEn: { type: String, required: true },
    titleAr: { type: String, required: true },
    messageEn: { type: String, required: true },
    messageAr: { type: String, required: true },
    type: {
      type: String,
      enum: ['waitlist_turn', 'order_status', 'promotion', 'complaint_reply', 'loyalty_earned'],
      default: 'promotion'
    },
    referenceId: { type: String, default: '' },
    isRead: { type: Boolean, default: false }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Notification', notificationSchema);
