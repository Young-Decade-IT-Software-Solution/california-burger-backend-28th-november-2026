const mongoose = require('mongoose');

const orderItemSchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  nameEn: { type: String, required: true },
  nameAr: { type: String, required: true },
  quantity: { type: Number, required: true, min: 1 },
  unitPrice: { type: Number, required: true },
  selectedOptions: [
    {
      nameEn: String,
      nameAr: String,
      priceExtra: Number
    }
  ],
  totalPrice: { type: Number, required: true }
});

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, required: true, unique: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    branch: { type: mongoose.Schema.Types.ObjectId, ref: 'Branch', required: true, index: true },
    items: [orderItemSchema],
    deliveryAddress: {
      city: String,
      district: String,
      street: String,
      buildingNumber: String,
      floor: String,
      apartment: String,
      additionalDirections: String,
      coordinates: {
        latitude: Number,
        longitude: Number
      }
    },
    subtotal: { type: Number, required: true },
    vatRate: { type: Number, default: 0.15 },
    vatAmount: { type: Number, required: true },
    deliveryFee: { type: Number, default: 15 },
    discountAmount: { type: Number, default: 0 },
    totalAmount: { type: Number, required: true }, // SAR
    currency: { type: String, default: 'SAR' },
    voucherCode: { type: String, default: '' },
    pointsRedeemed: { type: Number, default: 0 },
    pointsEarned: { type: Number, default: 0 },
    orderStatus: {
      type: String,
      enum: ['pending', 'confirmed', 'preparing', 'ready_for_pickup', 'out_for_delivery', 'delivered', 'cancelled'],
      default: 'pending',
      index: true
    },
    paymentMethod: {
      type: String,
      enum: ['mada', 'apple_pay', 'visa', 'mastercard', 'cash_on_delivery'],
      required: true
    },
    paymentStatus: {
      type: String,
      enum: ['pending', 'paid', 'failed', 'refunded'],
      default: 'pending'
    },
    paymentTransactionId: { type: String, default: '' },
    zatcaInvoiceQr: { type: String, default: '' }, // Base64 QR code data URL compliant with ZATCA Phase 1/2
    zatcaInvoiceHash: { type: String, default: '' },
    estimatedDeliveryTimeMinutes: { type: Number, default: 35 },
    specialNotes: { type: String, default: '' },
    statusTimeline: [
      {
        status: String,
        timestamp: { type: Date, default: Date.now },
        note: String
      }
    ]
  },
  { timestamps: true }
);

module.exports = mongoose.model('Order', orderSchema);
