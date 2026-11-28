const express = require('express');
const router = express.Router();
const AuthController = require('../controllers/authController');
const authMiddleware = require('../middleware/authMiddleware');
const { authLimiter } = require('../middleware/rateLimiter');
const { validate, authRules } = require('../validators');

router.post('/otp/request', authLimiter, validate(authRules.requestOtp), AuthController.requestOtp);
router.post('/otp/verify', authLimiter, validate(authRules.verifyOtp), AuthController.verifyOtp);
router.get('/profile', authMiddleware, AuthController.getProfile);
router.put('/profile', authMiddleware, AuthController.updateProfile);

module.exports = router;
