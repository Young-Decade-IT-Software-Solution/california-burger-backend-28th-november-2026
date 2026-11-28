const mongoose = require('mongoose');

const loyaltyTransactionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: {
      type: String,
      enum: ['earned_order', 'redeemed_order', 'game_reward', 'bonus_signup', 'admin_adjustment'],
      required: true
    },
    points: { type: Number, required: true }, // positive for earned, negative for redeemed
    balanceAfter: { type: Number, required: true },
    descriptionEn: { type: String, required: true },
    descriptionAr: { type: String, required: true },
    orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order' },
    gameSessionId: { type: mongoose.Schema.Types.ObjectId, ref: 'GameSession' }
  },
  { timestamps: true }
);

module.exports = mongoose.model('LoyaltyTransaction', loyaltyTransactionSchema);
