const express = require('express');
const router = express.Router();

const authRoutes = require('./authRoutes');
const menuRoutes = require('./menuRoutes');
const branchRoutes = require('./branchRoutes');
const waitlistRoutes = require('./waitlistRoutes');
const complaintRoutes = require('./complaintRoutes');
const orderRoutes = require('./orderRoutes');
const loyaltyRoutes = require('./loyaltyRoutes');
const merchandiseRoutes = require('./merchandiseRoutes');
const gameRoutes = require('./gameRoutes');
const adminRoutes = require('./adminRoutes');

// Customer API endpoints
router.use('/auth', authRoutes);
router.use('/menu', menuRoutes);
router.use('/branches', branchRoutes);
router.use('/waitlist', waitlistRoutes);
router.use('/complaints', complaintRoutes);
router.use('/orders', orderRoutes);
router.use('/loyalty', loyaltyRoutes);
router.use('/merchandise', merchandiseRoutes);
router.use('/games', gameRoutes);

// Admin API endpoints
router.use('/admin', adminRoutes);

// Health check endpoint
router.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    brand: 'The California Burger',
    market: 'Saudi Arabia (KSA)',
    currency: 'SAR',
    vatRate: '15%',
    timestamp: new Date().toISOString()
  });
});

module.exports = router;
