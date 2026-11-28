const jwt = require('jsonwebtoken');
const { User } = require('../models');
const { normalizeSaudiPhone, isValidSaudiPhone, generateOTP, verifyOTP } = require('../utils/otp');
const { successResponse, errorResponse } = require('../utils/response');

class AuthController {
  static async requestOtp(req, res) {
    try {
      const { phone } = req.body;
      if (!phone) {
        return errorResponse(res, 'Phone number is required.', 400);
      }

      if (!isValidSaudiPhone(phone)) {
        return errorResponse(res, 'Please provide a valid Saudi mobile number (e.g. +9665xxxxxxxx or 05xxxxxxxx).', 400);
      }

      const otpResult = generateOTP(phone);
      if (process.env.NODE_ENV !== 'production') {
        console.log(`[AUTH OTP SENT] Phone: ${otpResult.phone}, Code: ${otpResult.code}`);
      } else {
        console.log(`[AUTH OTP SENT] Phone: ${otpResult.phone}, Code: [SECURE_DISPATCHED]`);
      }

      return successResponse(res, {
        phone: otpResult.phone,
        expiresInSeconds: 300,
        // In development/test mode, return code to facilitate testing
        devOtp: process.env.NODE_ENV !== 'production' ? otpResult.code : undefined
      }, 'OTP verification code sent successfully.');
    } catch (error) {
      return errorResponse(res, error.message, 500);
    }
  }

  static async verifyOtp(req, res) {
    try {
      const { phone, code, name } = req.body;
      if (!phone || !code) {
        return errorResponse(res, 'Phone and OTP code are required.', 400);
      }

      const verification = verifyOTP(phone, code);
      if (!verification.valid) {
        return errorResponse(res, verification.message, 400);
      }

      const normalizedPhone = normalizeSaudiPhone(phone);
      let user = await User.findOne({ phone: normalizedPhone });
      let isNewUser = false;

      if (!user) {
        user = await User.create({
          phone: normalizedPhone,
          name: name || 'California Burger Fan',
          loyaltyPoints: 50, // Welcome signup bonus 50 points
          tier: 'bronze'
        });
        isNewUser = true;
      } else if (name && !user.name) {
        user.name = name;
        await user.save();
      }

      const secret = process.env.JWT_SECRET || 'super_secret_california_burger_jwt_key_2026_saudi';
      const token = jwt.sign(
        { id: user._id, phone: user.phone },
        secret,
        { expiresIn: process.env.JWT_EXPIRES_IN || '30d' }
      );

      return successResponse(res, {
        token,
        isNewUser,
        user: {
          id: user._id,
          name: user.name,
          phone: user.phone,
          email: user.email,
          loyaltyPoints: user.loyaltyPoints,
          tier: user.tier,
          preferredLanguage: user.preferredLanguage
        }
      }, 'Authenticated successfully.');
    } catch (error) {
      return errorResponse(res, error.message, 500);
    }
  }

  static async getProfile(req, res) {
    try {
      const user = await User.findById(req.user._id).populate('defaultAddress');
      return successResponse(res, { user });
    } catch (error) {
      return errorResponse(res, error.message, 500);
    }
  }

  static async updateProfile(req, res) {
    try {
      const { name, email, preferredLanguage, fcmToken } = req.body;
      const user = await User.findById(req.user._id);

      if (name) user.name = name;
      if (email) user.email = email;
      if (preferredLanguage) user.preferredLanguage = preferredLanguage;
      if (fcmToken && !user.fcmTokens.includes(fcmToken)) {
        user.fcmTokens.push(fcmToken);
      }

      await user.save();
      return successResponse(res, { user }, 'Profile updated successfully.');
    } catch (error) {
      return errorResponse(res, error.message, 500);
    }
  }
}

module.exports = AuthController;
