const mongoose = require('mongoose');

const waitlistSchema = new mongoose.Schema(
  {
    ticketNumber: { type: String, required: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    branch: { type: mongoose.Schema.Types.ObjectId, ref: 'Branch', required: true, index: true },
    partySize: { type: Number, required: true, min: 1, max: 20 },
    guestName: { type: String, required: true },
    guestPhone: { type: String, required: true },
    status: {
      type: String,
      enum: ['waiting', 'called', 'seated', 'cancelled', 'no_show'],
      default: 'waiting',
      index: true
    },
    queuePosition: { type: Number, default: 1 },
    estimatedWaitMinutes: { type: Number, default: 15 },
    notes: { type: String, default: '' },
    seatedAt: { type: Date },
    calledAt: { type: Date }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Waitlist', waitlistSchema);
