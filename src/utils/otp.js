/**
 * Saudi Mobile OTP Utility
 * Validates Saudi numbers (+966 5x xxx xxxx / 05xxxxxxxx)
 * Generates and stores OTPs with expiry and rate limiting.
 */
const crypto = require('crypto');

const otpStore = new Map(); // phone -> { code, expiresAt, attempts }

function normalizeSaudiPhone(phone) {
  if (!phone) return '';
  let cleaned = String(phone).replace(/[\s\-\(\)]/g, '');
  if (cleaned.startsWith('+966')) {
    cleaned = cleaned.substring(4);
  } else if (cleaned.startsWith('00966')) {
    cleaned = cleaned.substring(5);
  } else if (cleaned.startsWith('966')) {
    cleaned = cleaned.substring(3);
  }
  if (cleaned.startsWith('0')) {
    cleaned = cleaned.substring(1);
  }
  return `+966${cleaned}`;
}

function isValidSaudiPhone(phone) {
  const normalized = normalizeSaudiPhone(phone);
  return /^\+9665[0-9]{8}$/.test(normalized);
}

function generateOTP(phone) {
  const normalized = normalizeSaudiPhone(phone);
  // Default debug code for dev or random 6-digit code
  const isDev = process.env.NODE_ENV !== 'production';
  const debugCode = process.env.OTP_DEBUG_CODE || '123456';
  const code = isDev && process.env.ENABLE_SMS_OTP !== 'true'
    ? debugCode
    : crypto.randomInt(100000, 999999).toString();

  const expiresAt = Date.now() + 5 * 60 * 1000; // 5 minutes
  otpStore.set(normalized, {
    code,
    expiresAt,
    attempts: 0
  });

  return {
    code,
    expiresAt,
    phone: normalized
  };
}

function verifyOTP(phone, code) {
  const normalized = normalizeSaudiPhone(phone);
  const record = otpStore.get(normalized);

  if (!record) {
    return { valid: false, message: 'OTP not found or expired. Please request a new code.' };
  }

  if (Date.now() > record.expiresAt) {
    otpStore.delete(normalized);
    return { valid: false, message: 'OTP has expired. Please request a new code.' };
  }

  if (record.attempts >= 5) {
    otpStore.delete(normalized);
    return { valid: false, message: 'Too many incorrect attempts. Please request a new code.' };
  }

  if (record.code !== String(code).trim()) {
    record.attempts += 1;
    return { valid: false, message: 'Invalid OTP code.' };
  }

  // Success
  otpStore.delete(normalized);
  return { valid: true, message: 'OTP verified successfully.' };
}

module.exports = {
  normalizeSaudiPhone,
  isValidSaudiPhone,
  generateOTP,
  verifyOTP
};
