const mongoose = require('mongoose');

const merchandiseOrderItemSchema = new mongoose.Schema({
  merchandise: { type: mongoose.Schema.Types.ObjectId, ref: 'Merchandise', required: true },
  nameEn: String,
  nameAr: String,
  selectedSize: String,
  selectedColorEn: String,
  selectedColorAr: String,
  quantity: { type: Number, required: true, min: 1 },
  unitPrice: { type: Number, required: true },
  totalPrice: { type: Number, required: true }
});

const merchandiseOrderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, required: true, unique: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    items: [merchandiseOrderItemSchema],
    deliveryAddress: {
      city: String,
      district: String,
      street: String,
      buildingNumber: String,
      floor: String,
      apartment: String,
      phone: String
    },
    subtotal: { type: Number, required: true },
    vatRate: { type: Number, default: 0.15 },
    vatAmount: { type: Number, required: true },
    shippingFee: { type: Number, default: 25 }, // SAR
    totalAmount: { type: Number, required: true },
    paymentMethod: {
      type: String,
      enum: ['mada', 'apple_pay', 'visa', 'mastercard'],
      required: true
    },
    paymentStatus: {
      type: String,
      enum: ['pending', 'paid', 'failed', 'refunded'],
      default: 'pending'
    },
    orderStatus: {
      type: String,
      enum: ['pending', 'processing', 'shipped', 'delivered', 'cancelled'],
      default: 'pending'
    },
    trackingNumber: { type: String, default: '' }
  },
  { timestamps: true }
);

module.exports = mongoose.model('MerchandiseOrder', merchandiseOrderSchema);
