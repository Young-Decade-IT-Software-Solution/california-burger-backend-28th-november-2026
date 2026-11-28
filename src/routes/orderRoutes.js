const express = require('express');
const router = express.Router();
const OrderController = require('../controllers/orderController');
const authMiddleware = require('../middleware/authMiddleware');
const { validate, orderRules } = require('../validators');

// Public Webhook for Saudi Payment Gateways (mada / Apple Pay / Visa / HyperPay / Moyasar)
router.post('/webhook', OrderController.handlePaymentWebhook);

// Protected Customer Cart & Order endpoints
router.get('/cart', authMiddleware, OrderController.getCart);
router.post('/cart/items', authMiddleware, validate(orderRules.cartItem), OrderController.addToCart);
router.put('/cart/items/:itemId', authMiddleware, OrderController.updateCartItem);
router.delete('/cart/clear', authMiddleware, OrderController.clearCart);
router.post('/checkout', authMiddleware, validate(orderRules.checkout), OrderController.checkout);
router.get('/history', authMiddleware, OrderController.getOrderHistory);
router.get('/:id', authMiddleware, OrderController.getOrderDetails);

module.exports = router;
