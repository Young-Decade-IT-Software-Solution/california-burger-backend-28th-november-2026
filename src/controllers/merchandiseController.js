const { Merchandise, MerchandiseOrder } = require('../models');
const { successResponse, errorResponse } = require('../utils/response');

class MerchandiseController {
  static async getCatalogue(req, res) {
    try {
      const { category } = req.query;
      const query = { isAvailable: true };
      if (category) query.category = category;

      const items = await Merchandise.find(query);
      return successResponse(res, { items });
    } catch (error) {
      return errorResponse(res, error.message, 500);
    }
  }

  static async getItemDetails(req, res) {
    try {
      const { id } = req.params;
      const item = await Merchandise.findById(id);
      if (!item) return errorResponse(res, 'Item not found', 404);
      return successResponse(res, { item });
    } catch (error) {
      return errorResponse(res, error.message, 500);
    }
  }

  static async placeMerchandiseOrder(req, res) {
    try {
      const { items, deliveryAddress, paymentMethod = 'mada' } = req.body;
      if (!items || items.length === 0) {
        return errorResponse(res, 'No items in order.', 400);
      }

      let subtotal = 0;
      const orderItems = [];

      for (const reqItem of items) {
        const merch = await Merchandise.findById(reqItem.merchandiseId);
        if (!merch || !merch.isAvailable) {
          return errorResponse(res, `Merchandise item unavailable.`, 400);
        }

        const qty = Number(reqItem.quantity || 1);
        const lineTotal = merch.price * qty;
        subtotal += lineTotal;

        orderItems.push({
          merchandise: merch._id,
          nameEn: merch.nameEn,
          nameAr: merch.nameAr,
          selectedSize: reqItem.size || 'Standard',
          selectedColorEn: reqItem.colorEn || 'Black',
          selectedColorAr: reqItem.colorAr || 'أسود',
          quantity: qty,
          unitPrice: merch.price,
          totalPrice: lineTotal
        });
      }

      const vatRate = 0.15;
      const vatAmount = Number((subtotal * vatRate).toFixed(2));
      const shippingFee = 25; // Standard 25 SAR merchandise courier delivery
      const totalAmount = Number((subtotal + vatAmount + shippingFee).toFixed(2));

      const orderNumber = `MERCH-${Date.now().toString().slice(-6)}`;

      const merchOrder = await MerchandiseOrder.create({
        orderNumber,
        user: req.user._id,
        items: orderItems,
        deliveryAddress: deliveryAddress || {
          city: 'Riyadh',
          district: 'Al Olaya',
          street: 'Tahliya St',
          phone: req.user.phone
        },
        subtotal,
        vatRate,
        vatAmount,
        shippingFee,
        totalAmount,
        paymentMethod,
        paymentStatus: 'paid', // Instant card payment
        orderStatus: 'processing',
        trackingNumber: `SMSA-${Date.now().toString().slice(-8)}`
      });

      return successResponse(res, { order: merchOrder }, 'Merchandise order placed successfully.', 201);
    } catch (error) {
      return errorResponse(res, error.message, 500);
    }
  }

  static async getMyMerchandiseOrders(req, res) {
    try {
      const orders = await MerchandiseOrder.find({ user: req.user._id }).sort({ createdAt: -1 });
      return successResponse(res, { orders });
    } catch (error) {
      return errorResponse(res, error.message, 500);
    }
  }
}

module.exports = MerchandiseController;
