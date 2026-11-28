const { Order, Cart, Product, Branch, Voucher, AppSettings, User } = require('../models');
const PaymentService = require('../services/paymentService');
const ZatcaService = require('../services/zatcaService');
const LoyaltyService = require('../services/loyaltyService');
const { emitOrderStatusUpdate } = require('../services/socketService');
const { successResponse, errorResponse } = require('../utils/response');

class OrderController {
  static async getCart(req, res) {
    try {
      let cart = await Cart.findOne({ user: req.user._id }).populate('items.product').populate('appliedVoucher');
      if (!cart) {
        cart = await Cart.create({ user: req.user._id, items: [] });
      }
      return successResponse(res, { cart });
    } catch (error) {
      return errorResponse(res, error.message, 500);
    }
  }

  static async addToCart(req, res) {
    try {
      const { productId, quantity = 1, selectedOptions = [], branchId } = req.body;
      const product = await Product.findById(productId);
      if (!product || !product.isAvailable) {
        return errorResponse(res, 'Product is unavailable.', 400);
      }

      let cart = await Cart.findOne({ user: req.user._id });
      if (!cart) {
        cart = new Cart({ user: req.user._id, items: [] });
      }

      if (branchId) cart.branch = branchId;

      // Calculate options additional price
      let extraPrice = 0;
      if (Array.isArray(selectedOptions)) {
        selectedOptions.forEach(opt => {
          extraPrice += Number(opt.priceExtra || 0);
        });
      }

      const itemUnitPrice = product.price + extraPrice;
      const itemTotal = itemUnitPrice * quantity;

      cart.items.push({
        product: product._id,
        quantity,
        selectedOptions,
        itemTotal
      });

      // Recalculate totals
      let subtotal = 0;
      cart.items.forEach(it => {
        subtotal += it.itemTotal;
      });

      cart.subtotal = subtotal;
      cart.vatAmount = Number((subtotal * 0.15).toFixed(2));
      cart.total = Number((subtotal + cart.deliveryFee - cart.discount).toFixed(2));

      await cart.save();
      const populatedCart = await Cart.findById(cart._id).populate('items.product');

      return successResponse(res, { cart: populatedCart }, 'Item added to cart.');
    } catch (error) {
      return errorResponse(res, error.message, 500);
    }
  }

  static async updateCartItem(req, res) {
    try {
      const { itemId } = req.params;
      const { quantity } = req.body;

      const cart = await Cart.findOne({ user: req.user._id }).populate('items.product');
      if (!cart) return errorResponse(res, 'Cart not found', 404);

      const item = cart.items.id(itemId);
      if (!item) return errorResponse(res, 'Item not found in cart', 404);

      if (quantity <= 0) {
        item.deleteOne();
      } else {
        item.quantity = quantity;
        const basePrice = item.product ? item.product.price : 0;
        let extras = 0;
        item.selectedOptions.forEach(opt => { extras += Number(opt.priceExtra || 0); });
        item.itemTotal = (basePrice + extras) * quantity;
      }

      let subtotal = 0;
      cart.items.forEach(it => { subtotal += it.itemTotal; });
      cart.subtotal = subtotal;
      cart.vatAmount = Number((subtotal * 0.15).toFixed(2));
      cart.total = Number((subtotal + cart.deliveryFee - cart.discount).toFixed(2));

      await cart.save();
      return successResponse(res, { cart });
    } catch (error) {
      return errorResponse(res, error.message, 500);
    }
  }

  static async clearCart(req, res) {
    try {
      let cart = await Cart.findOne({ user: req.user._id });
      if (cart) {
        cart.items = [];
        cart.subtotal = 0;
        cart.discount = 0;
        cart.vatAmount = 0;
        cart.total = 0;
        cart.appliedVoucher = null;
        await cart.save();
      }
      return successResponse(res, { cart }, 'Cart cleared.');
    } catch (error) {
      return errorResponse(res, error.message, 500);
    }
  }

  static async checkout(req, res) {
    try {
      const {
        branchId,
        deliveryAddress,
        paymentMethod = 'mada',
        voucherCode,
        pointsToRedeem = 0,
        specialNotes
      } = req.body;

      const userId = req.user._id;
      const cart = await Cart.findOne({ user: userId }).populate('items.product');

      if (!cart || cart.items.length === 0) {
        return errorResponse(res, 'Your cart is empty.', 400);
      }

      const branch = await Branch.findById(branchId || cart.branch);
      if (!branch) {
        return errorResponse(res, 'Branch not found or not specified.', 400);
      }

      // Compute pricing server-side strictly (client never determines price)
      let subtotal = 0;
      const orderItems = [];

      for (const cartItem of cart.items) {
        const prod = cartItem.product;
        if (!prod || !prod.isAvailable) {
          return errorResponse(res, `Item "${cartItem.nameEn || 'Burger'}" is no longer available.`, 400);
        }

        let extrasTotal = 0;
        const optionsList = [];
        if (Array.isArray(cartItem.selectedOptions)) {
          cartItem.selectedOptions.forEach(opt => {
            extrasTotal += Number(opt.priceExtra || 0);
            optionsList.push({
              nameEn: opt.nameEn,
              nameAr: opt.nameAr,
              priceExtra: opt.priceExtra || 0
            });
          });
        }

        const unitPrice = prod.price + extrasTotal;
        const itemTotal = unitPrice * cartItem.quantity;
        subtotal += itemTotal;

        orderItems.push({
          product: prod._id,
          nameEn: prod.nameEn,
          nameAr: prod.nameAr,
          quantity: cartItem.quantity,
          unitPrice,
          selectedOptions: optionsList,
          totalPrice: itemTotal
        });
      }

      // Calculate voucher discount
      let discountAmount = 0;
      if (voucherCode) {
        const voucher = await Voucher.findOne({
          code: voucherCode.toUpperCase(),
          isActive: true,
          validUntil: { $gte: new Date() }
        });

        if (voucher && subtotal >= voucher.minimumOrderAmount) {
          if (voucher.discountType === 'percentage') {
            const calculatedDisc = (subtotal * voucher.discountValue) / 100;
            discountAmount = Math.min(calculatedDisc, voucher.maxDiscountAmount || 50);
          } else {
            discountAmount = voucher.discountValue;
          }
        }
      }

      // Points redemption discount (20 points = 1 SAR)
      let pointsDiscount = 0;
      const user = await User.findById(userId);
      if (pointsToRedeem > 0) {
        if (user.loyaltyPoints < pointsToRedeem) {
          return errorResponse(res, 'Insufficient loyalty points.', 400);
        }
        pointsDiscount = LoyaltyService.calculateDiscountForPoints(pointsToRedeem);
      }

      const totalDiscount = Number((discountAmount + pointsDiscount).toFixed(2));
      const deliveryFee = 15; // 15 SAR standard delivery
      const taxableAmount = Math.max(0, subtotal - totalDiscount);
      const vatRate = 0.15; // Standard 15% VAT in Saudi Arabia
      const vatAmount = Number((taxableAmount * vatRate).toFixed(2));
      const totalAmount = Number((taxableAmount + vatAmount + deliveryFee).toFixed(2));

      const orderNumber = `TCB-${Date.now().toString().slice(-6)}`;

      // Create Order
      const newOrder = new Order({
        orderNumber,
        user: userId,
        branch: branch._id,
        items: orderItems,
        deliveryAddress: deliveryAddress || {
          city: 'Riyadh',
          district: 'Al Olaya',
          street: 'King Fahd Road',
          buildingNumber: '102',
          floor: '3'
        },
        subtotal,
        vatRate,
        vatAmount,
        deliveryFee,
        discountAmount: totalDiscount,
        totalAmount,
        currency: 'SAR',
        voucherCode: voucherCode || '',
        pointsRedeemed: pointsToRedeem,
        pointsEarned: Math.floor(subtotal), // 1 point per 1 SAR spent
        orderStatus: 'confirmed',
        paymentMethod,
        paymentStatus: paymentMethod === 'cash_on_delivery' ? 'pending' : 'paid',
        specialNotes: specialNotes || '',
        statusTimeline: [
          { status: 'confirmed', note: 'Order placed and confirmed.' }
        ]
      });

      // Generate ZATCA Phase 1/2 QR code
      const zatcaData = await ZatcaService.createInvoiceData(newOrder);
      newOrder.zatcaInvoiceQr = zatcaData.qrDataUrl;
      await newOrder.save();

      // Redeem points if applied
      if (pointsToRedeem > 0) {
        await LoyaltyService.redeemPoints(userId, {
          pointsToRedeem,
          orderId: newOrder._id
        });
      }

      // Award points for this order
      await LoyaltyService.addPoints(userId, {
        points: Math.floor(subtotal),
        type: 'earned_order',
        descriptionEn: `Earned from Order #${orderNumber}`,
        descriptionAr: `نقاط مكتسبة من الطلب #${orderNumber}`,
        orderId: newOrder._id
      });

      // Empty Cart
      cart.items = [];
      cart.subtotal = 0;
      cart.discount = 0;
      cart.vatAmount = 0;
      cart.total = 0;
      cart.appliedVoucher = null;
      await cart.save();

      // Payment session
      const paymentSession = await PaymentService.createPaymentSession({
        orderId: newOrder._id,
        orderNumber: newOrder.orderNumber,
        amount: totalAmount,
        currency: 'SAR',
        paymentMethod
      });

      // Notify via Socket
      emitOrderStatusUpdate(userId, newOrder);

      return successResponse(res, {
        order: newOrder,
        paymentSession,
        zatcaInvoice: {
          qrDataUrl: zatcaData.qrDataUrl,
          sellerName: zatcaData.sellerName,
          vatNumber: zatcaData.vatNumber
        }
      }, 'Order placed successfully.', 201);
    } catch (error) {
      return errorResponse(res, error.message, 500);
    }
  }

  static async getOrderHistory(req, res) {
    try {
      const orders = await Order.find({ user: req.user._id })
        .populate('branch')
        .sort({ createdAt: -1 });

      return successResponse(res, { orders });
    } catch (error) {
      return errorResponse(res, error.message, 500);
    }
  }

  static async getOrderDetails(req, res) {
    try {
      const { id } = req.params;
      const order = await Order.findOne({ _id: id, user: req.user._id }).populate('branch');
      if (!order) {
        return errorResponse(res, 'Order not found.', 404);
      }
      return successResponse(res, { order });
    } catch (error) {
      return errorResponse(res, error.message, 500);
    }
  }

  static async handlePaymentWebhook(req, res) {
    try {
      const signature = req.headers['x-signature'] || req.headers['x-webhook-signature'];
      const rawPayload = JSON.stringify(req.body);

      // Verify HMAC-SHA256 signature
      const isValidSignature = PaymentService.verifyWebhookSignature(rawPayload, signature);
      if (!isValidSignature) {
        return errorResponse(res, 'Invalid webhook signature.', 401);
      }

      const { orderNumber, transactionId, status } = req.body;
      if (!orderNumber) {
        return errorResponse(res, 'Order number is required in webhook payload.', 400);
      }

      const order = await Order.findOne({ orderNumber });
      if (!order) {
        return errorResponse(res, 'Order not found.', 404);
      }

      // Duplicate Webhook Protection (Idempotency)
      if (order.paymentStatus === 'paid') {
        return successResponse(res, {
          orderId: order._id,
          orderNumber: order.orderNumber,
          status: 'already_processed'
        }, 'Webhook already processed (idempotent).', 200);
      }

      if (status === 'paid' || status === 'success') {
        order.paymentStatus = 'paid';
        order.orderStatus = 'confirmed';
        order.paymentTransactionId = transactionId || order.paymentTransactionId;
        order.statusTimeline.push({
          status: 'confirmed',
          timestamp: new Date(),
          note: `Payment confirmed via webhook (${order.paymentMethod}).`
        });
        await order.save();
        emitOrderStatusUpdate(order.user, order);
      } else if (status === 'failed') {
        order.paymentStatus = 'failed';
        order.orderStatus = 'cancelled';
        order.statusTimeline.push({
          status: 'cancelled',
          timestamp: new Date(),
          note: 'Payment failed at gateway.'
        });
        await order.save();
        emitOrderStatusUpdate(order.user, order);
      }

      return successResponse(res, { orderNumber: order.orderNumber, paymentStatus: order.paymentStatus }, 'Webhook processed successfully.');
    } catch (error) {
      return errorResponse(res, error.message, 500);
    }
  }
}

module.exports = OrderController;
