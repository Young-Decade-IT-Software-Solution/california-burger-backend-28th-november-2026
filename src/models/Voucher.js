const mongoose = require('mongoose');

const voucherSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    titleEn: { type: String, required: true },
    titleAr: { type: String, required: true },
    discountType: {
      type: String,
      enum: ['percentage', 'fixed_amount'],
      default: 'percentage'
    },
    discountValue: { type: Number, required: true }, // e.g. 15 for 15% or 20 for 20 SAR
    minimumOrderAmount: { type: Number, default: 50 }, // Minimum order in SAR
    maxDiscountAmount: { type: Number, default: 50 }, // For percentage caps
    validFrom: { type: Date, default: Date.now },
    validUntil: { type: Date, required: true },
    usageLimitPerUser: { type: Number, default: 1 },
    totalUsageLimit: { type: Number, default: 1000 },
    currentUsageCount: { type: Number, default: 0 },
    assignedUser: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // Optional private voucher
    isActive: { type: Boolean, default: true }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Voucher', voucherSchema);
