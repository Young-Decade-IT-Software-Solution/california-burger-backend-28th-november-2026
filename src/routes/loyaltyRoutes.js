const express = require('express');
const router = express.Router();
const LoyaltyController = require('../controllers/loyaltyController');
const authMiddleware = require('../middleware/authMiddleware');

router.get('/summary', authMiddleware, LoyaltyController.getLoyaltySummary);
router.post('/redeem', authMiddleware, LoyaltyController.redeemReward);

module.exports = router;
