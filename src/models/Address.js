const mongoose = require('mongoose');

const addressSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, default: 'Home' }, // Home, Work, Other
    city: { type: String, required: true },
    district: { type: String, required: true },
    street: { type: String, required: true },
    buildingNumber: { type: String, default: '' },
    floor: { type: String, default: '' },
    apartment: { type: String, default: '' },
    additionalDirections: { type: String, default: '' },
    coordinates: {
      latitude: { type: Number, required: true },
      longitude: { type: Number, required: true }
    },
    isDefault: { type: Boolean, default: false }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Address', addressSchema);
