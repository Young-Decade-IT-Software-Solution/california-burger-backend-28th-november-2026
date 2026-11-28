const { validationResult, body, param, query } = require('express-validator');
const { errorResponse } = require('../utils/response');

function validate(validations) {
  return async (req, res, next) => {
    for (const validation of validations) {
      const result = await validation.run(req);
      if (result.errors.length) break;
    }

    const errors = validationResult(req);
    if (errors.isEmpty()) {
      return next();
    }

    return errorResponse(
      res,
      'Validation failed for one or more fields.',
      400,
      errors.array().map(err => ({ field: err.path || err.param, message: err.msg }))
    );
  };
}

const authRules = {
  requestOtp: [
    body('phone')
      .trim()
      .notEmpty().withMessage('Phone number is required.')
      .matches(/^(?:\+?966|0)?5[0-9]{8}$/).withMessage('Please provide a valid Saudi mobile number (e.g. +9665xxxxxxxx or 05xxxxxxxx).')
  ],
  verifyOtp: [
    body('phone').trim().notEmpty().withMessage('Phone number is required.'),
    body('code').trim().isLength({ min: 4, max: 8 }).withMessage('Valid OTP code is required.')
  ]
};

const waitlistRules = {
  join: [
    body('branchId').isMongoId().withMessage('Valid branch ID is required.'),
    body('partySize').isInt({ min: 1, max: 20 }).withMessage('Party size must be between 1 and 20 guests.'),
    body('guestName').optional().trim().isLength({ max: 80 }).withMessage('Guest name must not exceed 80 characters.')
  ]
};

const complaintRules = {
  submit: [
    body('branchId').isMongoId().withMessage('Valid branch ID is required.'),
    body('subject').trim().isLength({ min: 3, max: 120 }).withMessage('Subject must be between 3 and 120 characters.'),
    body('description').trim().isLength({ min: 10, max: 2000 }).withMessage('Description must be between 10 and 2000 characters.'),
    body('type').optional().isIn(['food_quality', 'delivery_delay', 'staff_behavior', 'missing_item', 'billing', 'inquiry', 'general_feedback']).withMessage('Invalid complaint type category.')
  ]
};

const orderRules = {
  checkout: [
    body('branchId').isMongoId().withMessage('Valid branch ID is required.'),
    body('paymentMethod').isIn(['mada', 'apple_pay', 'visa', 'mastercard', 'cash_on_delivery']).withMessage('Valid Saudi payment method is required (mada, apple_pay, visa, mastercard, cash_on_delivery).'),
    body('deliveryAddress.city').optional().trim().notEmpty().withMessage('Delivery city is required.'),
    body('deliveryAddress.district').optional().trim().notEmpty().withMessage('Delivery district is required.')
  ],
  cartItem: [
    body('productId').isMongoId().withMessage('Valid product ID is required.'),
    body('quantity').optional().isInt({ min: 1, max: 50 }).withMessage('Quantity must be between 1 and 50.')
  ]
};

const gameRules = {
  score: [
    body('gameId').trim().notEmpty().withMessage('Game ID is required.'),
    body('score').isInt({ min: 0, max: 10000 }).withMessage('Score must be a positive integer.')
  ]
};

module.exports = {
  validate,
  authRules,
  waitlistRules,
  complaintRules,
  orderRules,
  gameRules
};
