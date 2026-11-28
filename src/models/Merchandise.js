const mongoose = require('mongoose');

const merchandiseVariationSchema = new mongoose.Schema({
  size: { type: String, enum: ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'Standard'], default: 'Standard' },
  colorEn: { type: String, default: 'Black' },
  colorAr: { type: String, default: 'أسود' },
  stock: { type: Number, default: 50 },
  sku: { type: String, default: '' }
});

const merchandiseSchema = new mongoose.Schema(
  {
    nameEn: { type: String, required: true },
    nameAr: { type: String, required: true },
    descriptionEn: { type: String, default: '' },
    descriptionAr: { type: String, default: '' },
    price: { type: Number, required: true, min: 0 },
    imageUrl: { type: String, default: '' },
    category: {
      type: String,
      enum: ['apparel', 'headwear', 'accessories', 'drinkware', 'collectibles'],
      default: 'apparel'
    },
    variations: [merchandiseVariationSchema],
    isAvailable: { type: Boolean, default: true },
    isFeatured: { type: Boolean, default: false }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Merchandise', merchandiseSchema);
