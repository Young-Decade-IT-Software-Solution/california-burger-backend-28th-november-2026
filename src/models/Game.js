const mongoose = require('mongoose');

const gameSchema = new mongoose.Schema(
  {
    gameId: { type: String, required: true, unique: true }, // e.g. 'burger_stack', 'burger_catch'
    titleEn: { type: String, required: true },
    titleAr: { type: String, required: true },
    descriptionEn: { type: String, default: '' },
    descriptionAr: { type: String, default: '' },
    iconUrl: { type: String, default: '' },
    minScoreForReward: { type: Number, default: 50 },
    rewardPoints: { type: Number, default: 20 },
    rewardVoucherPercent: { type: Number, default: 10 }, // 10% off
    maxPlaysPerDayPerUser: { type: Number, default: 5 },
    isActive: { type: Boolean, default: true }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Game', gameSchema);
