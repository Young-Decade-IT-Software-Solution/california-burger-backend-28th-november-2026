const mongoose = require('mongoose');

const cartItemOptionSchema = new mongoose.Schema({
  optionId: { type: mongoose.Schema.Types.ObjectId, ref: 'ProductOption' },
  itemId: { type: mongoose.Schema.Types.ObjectId },
  nameEn: String,
  nameAr: String,
  priceExtra: { type: Number, default: 0 }
});

const cartItemSchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  quantity: { type: Number, required: true, min: 1, default: 1 },
  selectedOptions: [cartItemOptionSchema],
  itemTotal: { type: Number, required: true }
});

const cartSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
    branch: { type: mongoose.Schema.Types.ObjectId, ref: 'Branch' },
    items: [cartItemSchema],
    appliedVoucher: { type: mongoose.Schema.Types.ObjectId, ref: 'Voucher' },
    subtotal: { type: Number, default: 0 },
    discount: { type: Number, default: 0 },
    vatAmount: { type: Number, default: 0 },
    deliveryFee: { type: Number, default: 15 }, // Standard 15 SAR
    total: { type: Number, default: 0 }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Cart', cartSchema);
