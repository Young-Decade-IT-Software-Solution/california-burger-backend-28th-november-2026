const test = require('node:test');
const assert = require('node:assert');
const { normalizeSaudiPhone, isValidSaudiPhone, generateOTP, verifyOTP } = require('../utils/otp');
const { generateZatcaBase64TLV } = require('../utils/zatca');
const LoyaltyService = require('../services/loyaltyService');

test('Saudi Phone Validation & Normalization', async (t) => {
  await t.test('should validate correct Saudi mobile numbers', () => {
    assert.strictEqual(isValidSaudiPhone('0501234567'), true);
    assert.strictEqual(isValidSaudiPhone('+966501234567'), true);
    assert.strictEqual(isValidSaudiPhone('966555112233'), true);
    assert.strictEqual(isValidSaudiPhone('0599887766'), true);
  });

  await t.test('should reject invalid or non-Saudi phone numbers', () => {
    assert.strictEqual(isValidSaudiPhone('0401234567'), false); // starts with 4
    assert.strictEqual(isValidSaudiPhone('123456'), false);
    assert.strictEqual(isValidSaudiPhone('+15551234567'), false);
  });

  await t.test('should normalize phone numbers to international +966 standard', () => {
    assert.strictEqual(normalizeSaudiPhone('0501234567'), '+966501234567');
    assert.strictEqual(normalizeSaudiPhone('+966501234567'), '+966501234567');
    assert.strictEqual(normalizeSaudiPhone('966501234567'), '+966501234567');
  });
});

test('OTP Generation and Verification Flow', async (t) => {
  const phone = '0501234567';
  const otpData = generateOTP(phone);

  assert.ok(otpData.code, 'OTP code should be generated');
  assert.strictEqual(otpData.code.length, 6, 'OTP code should be 6 digits');

  // Verify wrong code
  const wrongRes = verifyOTP(phone, '000000');
  assert.strictEqual(wrongRes.valid, false, 'Wrong code should fail');

  // Verify correct code
  const correctRes = verifyOTP(phone, otpData.code);
  assert.strictEqual(correctRes.valid, true, 'Correct code should succeed');
});

test('ZATCA E-Invoicing Phase 1/2 QR Code Generator', async (t) => {
  const sampleInvoice = {
    sellerName: 'The California Burger LLC',
    vatNumber: '300000000000003',
    timestamp: '2026-11-28T12:00:00.000Z',
    totalAmount: '115.00',
    vatAmount: '15.00'
  };

  const tlvBase64 = generateZatcaBase64TLV(sampleInvoice);
  assert.ok(tlvBase64, 'TLV base64 string must not be empty');

  // Decode TLV buffer and verify tags
  const buffer = Buffer.from(tlvBase64, 'base64');
  assert.strictEqual(buffer[0], 1, 'Tag 1 should be Seller Name');
  const tag1Length = buffer[1];
  const tag1Value = buffer.subarray(2, 2 + tag1Length).toString('utf-8');
  assert.strictEqual(tag1Value, sampleInvoice.sellerName);
});

test('Loyalty Points Calculation Engine', async (t) => {
  await t.test('calculates correct SAR discount from points (20 pts = 1 SAR)', () => {
    assert.strictEqual(LoyaltyService.calculateDiscountForPoints(100), 5); // 100/20 = 5 SAR
    assert.strictEqual(LoyaltyService.calculateDiscountForPoints(400), 20); // 400/20 = 20 SAR
    assert.strictEqual(LoyaltyService.calculateDiscountForPoints(50), 2); // 50/20 = 2 SAR
    assert.strictEqual(LoyaltyService.calculateDiscountForPoints(15), 0); // < 20 = 0 SAR
  });
});
