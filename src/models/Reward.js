const mongoose = require('mongoose');

const rewardSchema = new mongoose.Schema(
  {
    titleEn: { type: String, required: true },
    titleAr: { type: String, required: true },
    descriptionEn: { type: String, default: '' },
    descriptionAr: { type: String, default: '' },
    pointsRequired: { type: Number, required: true, min: 1 },
    rewardType: {
      type: String,
      enum: ['free_item', 'discount_voucher', 'merchandise'],
      default: 'free_item'
    },
    discountPercentage: { type: Number, default: 0 },
    discountFixedAmount: { type: Number, default: 0 },
    freeProductId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
    imageUrl: { type: String, default: '' },
    isActive: { type: Boolean, default: true }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Reward', rewardSchema);
