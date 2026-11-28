const mongoose = require('mongoose');

const optionItemSchema = new mongoose.Schema({
  nameEn: { type: String, required: true },
  nameAr: { type: String, required: true },
  priceExtra: { type: Number, default: 0 },
  isDefault: { type: Boolean, default: false }
});

const productOptionSchema = new mongoose.Schema(
  {
    nameEn: { type: String, required: true },
    nameAr: { type: String, required: true },
    type: {
      type: String,
      enum: ['single', 'multiple'],
      default: 'single'
    },
    isRequired: { type: Boolean, default: false },
    minSelect: { type: Number, default: 0 },
    maxSelect: { type: Number, default: 1 },
    items: [optionItemSchema]
  },
  { timestamps: true }
);

module.exports = mongoose.model('ProductOption', productOptionSchema);
