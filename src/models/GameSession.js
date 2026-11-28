const mongoose = require('mongoose');

const gameSessionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    game: { type: mongoose.Schema.Types.ObjectId, ref: 'Game', required: true },
    score: { type: Number, required: true },
    rewardAwarded: {
      type: { type: String, enum: ['none', 'loyalty_points', 'voucher'], default: 'none' },
      points: { type: Number, default: 0 },
      voucherCode: { type: String, default: '' }
    },
    ipAddress: { type: String, default: '' }
  },
  { timestamps: true }
);

module.exports = mongoose.model('GameSession', gameSessionSchema);
