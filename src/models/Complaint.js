const mongoose = require('mongoose');

const complaintSchema = new mongoose.Schema(
  {
    complaintNumber: { type: String, required: true, unique: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    branch: { type: mongoose.Schema.Types.ObjectId, ref: 'Branch', required: true },
    type: {
      type: String,
      enum: ['food_quality', 'delivery_delay', 'staff_behavior', 'missing_item', 'billing', 'inquiry', 'general_feedback'],
      default: 'food_quality'
    },
    subject: { type: String, required: true },
    description: { type: String, required: true },
    contactPhone: { type: String, required: true },
    orderReference: { type: String, default: '' },
    priority: {
      type: String,
      enum: ['low', 'medium', 'high', 'urgent'],
      default: 'medium'
    },
    status: {
      type: String,
      enum: ['open', 'in_progress', 'resolved', 'rejected'],
      default: 'open'
    },
    adminResponse: { type: String, default: '' },
    respondedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'AdminUser' },
    respondedAt: { type: Date }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Complaint', complaintSchema);
