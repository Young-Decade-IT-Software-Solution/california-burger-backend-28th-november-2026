const mongoose = require('mongoose');

const branchSchema = new mongoose.Schema(
  {
    nameEn: { type: String, required: true, trim: true },
    nameAr: { type: String, required: true, trim: true },
    brand: { type: mongoose.Schema.Types.ObjectId, ref: 'Brand' },
    city: { type: String, required: true }, // e.g. Riyadh, Jeddah, Dammam, Khobar
    districtEn: { type: String, default: '' },
    districtAr: { type: String, default: '' },
    addressEn: { type: String, required: true },
    addressAr: { type: String, required: true },
    coordinates: {
      latitude: { type: Number, required: true },
      longitude: { type: Number, required: true }
    },
    phone: { type: String, required: true },
    operatingHoursEn: { type: String, default: '12:00 PM - 02:00 AM' },
    operatingHoursAr: { type: String, default: '١٢:٠٠ ظهراً - ٠٢:٠٠ صباحاً' },
    googleMapsUrl: { type: String, required: true },
    googleReviewUrl: { type: String, required: true },
    averageRating: { type: Number, default: 4.8 },
    reviewCount: { type: Number, default: 1250 },
    isWaitlistEnabled: { type: Boolean, default: true },
    isDeliveryEnabled: { type: Boolean, default: true },
    isOpen: { type: Boolean, default: true }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Branch', branchSchema);
