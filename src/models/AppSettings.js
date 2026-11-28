const mongoose = require('mongoose');

const appSettingsSchema = new mongoose.Schema(
  {
    companyNameEn: { type: String, default: 'The California Burger' },
    companyNameAr: { type: String, default: 'ذا كاليفورنيا برجر' },
    vatNumber: { type: String, default: '300000000000003' },
    standardVatRate: { type: Number, default: 0.15 },
    defaultCurrency: { type: String, default: 'SAR' },
    standardDeliveryFee: { type: Number, default: 15 },
    pointsPerSarSpent: { type: Number, default: 1 },
    sarValuePerPoint: { type: Number, default: 0.05 }, // 20 pts = 1 SAR
    isWaitlistActiveGlobally: { type: Boolean, default: true },
    isDeliveryActiveGlobally: { type: Boolean, default: true },
    supportPhone: { type: String, default: '+966920000123' },
    supportEmail: { type: String, default: 'care@californiaburger.sa' }
  },
  { timestamps: true }
);

module.exports = mongoose.model('AppSettings', appSettingsSchema);
