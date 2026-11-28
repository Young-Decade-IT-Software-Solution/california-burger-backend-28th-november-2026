const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true, default: '' },
    phone: { type: String, required: true, unique: true, index: true, trim: true },
    email: { type: String, trim: true, lowercase: true, default: '' },
    loyaltyPoints: { type: Number, default: 0, min: 0 },
    tier: {
      type: String,
      enum: ['bronze', 'silver', 'gold', 'platinum'],
      default: 'bronze'
    },
    preferredLanguage: { type: String, enum: ['en', 'ar'], default: 'en' },
    fcmTokens: [{ type: String }],
    defaultAddress: { type: mongoose.Schema.Types.ObjectId, ref: 'Address' },
    isBlocked: { type: Boolean, default: false }
  },
  { timestamps: true }
);

module.exports = mongoose.model('User', userSchema);
