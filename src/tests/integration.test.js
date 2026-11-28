const test = require('node:test');
const assert = require('node:assert');
const http = require('http');
const mongoose = require('mongoose');

require('dotenv').config();
const { app } = require('../server');
const {
  User, AdminUser, Branch, Brand, Category, Product, ProductOption,
  Address, Cart, Order, Waitlist, Complaint, LoyaltyTransaction,
  Reward, Merchandise, MerchandiseOrder, Game, GameSession,
  Voucher, Notification, AppSettings, AuditLog
} = require('../models');
const PaymentService = require('../services/paymentService');

let serverInstance;
let baseUrl;
let customerToken;
let adminToken;
let testBranchId;
let testProductId;
let testRewardId;
let testGameId;

test('California Burger Full System Integration Test Suite', async (t) => {
  // Connect to DB and start temporary HTTP server
  await t.test('Server Setup and DB Connection', async () => {
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(process.env.MONGODB_URI);
    }
    assert.strictEqual(mongoose.connection.readyState, 1, 'MongoDB Atlas should be connected');

    serverInstance = http.createServer(app);
    await new Promise((resolve) => serverInstance.listen(0, resolve));
    const port = serverInstance.address().port;
    baseUrl = `http://127.0.0.1:${port}/api`;
    assert.ok(port > 0, 'Server should be listening on dynamic port');
  });

  // Verify all 21 models exist and can query DB
  await t.test('Verification of 21 Mongoose Models', async () => {
    const models = [
      User, AdminUser, Branch, Brand, Category, Product, ProductOption,
      Address, Cart, Order, Waitlist, Complaint, LoyaltyTransaction,
      Reward, Merchandise, MerchandiseOrder, Game, GameSession,
      Voucher, Notification, AppSettings, AuditLog
    ];
    for (const m of models) {
      assert.ok(m, `Model ${m.modelName} must be defined`);
      const count = await m.countDocuments();
      assert.ok(typeof count === 'number', `Model ${m.modelName} can query count`);
    }
  });

  // 1. Customer Authentication (Saudi Phone + OTP)
  await t.test('1. Customer Authentication Flow', async (sub) => {
    await sub.test('POST /auth/otp/request with valid Saudi mobile number', async () => {
      const res = await fetch(`${baseUrl}/auth/otp/request`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: '0501234567' })
      });
      const data = await res.json();
      assert.strictEqual(res.status, 200);
      assert.strictEqual(data.success, true);
      assert.ok(data.data.phone.includes('+966501234567'));
    });

    await sub.test('POST /auth/otp/request with invalid phone returns 400', async () => {
      const res = await fetch(`${baseUrl}/auth/otp/request`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: '123456' })
      });
      const data = await res.json();
      assert.strictEqual(res.status, 400);
      assert.strictEqual(data.success, false);
    });

    await sub.test('POST /auth/otp/verify with code generates valid JWT session', async () => {
      const res = await fetch(`${baseUrl}/auth/otp/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: '0501234567', code: '123456', name: 'Fahad Al-Otaibi' })
      });
      const data = await res.json();
      assert.strictEqual(res.status, 200);
      assert.strictEqual(data.success, true);
      assert.ok(data.data.token, 'Token should be returned');
      customerToken = data.data.token;
    });

    await sub.test('GET /auth/profile with Bearer token', async () => {
      const res = await fetch(`${baseUrl}/auth/profile`, {
        headers: { 'Authorization': `Bearer ${customerToken}` }
      });
      const data = await res.json();
      assert.strictEqual(res.status, 200);
      assert.strictEqual(data.success, true);
      assert.ok(data.data.user.phone.includes('501234567'));
    });
  });

  // 2. Product Menu
  await t.test('2. Product Menu API', async (sub) => {
    await sub.test('GET /menu returns categories, products and pricing in SAR', async () => {
      const res = await fetch(`${baseUrl}/menu`);
      const data = await res.json();
      assert.strictEqual(res.status, 200);
      assert.strictEqual(data.success, true);
      assert.ok(Array.isArray(data.data.products));
      assert.ok(data.data.products.length > 0);
      assert.ok(Array.isArray(data.data.categories));

      testProductId = data.data.products[0]._id;
      assert.ok(data.data.products[0].price > 0, 'Price must be positive SAR');
    });

    await sub.test('GET /menu/:id returns single product with options', async () => {
      const res = await fetch(`${baseUrl}/menu/${testProductId}`);
      const data = await res.json();
      assert.strictEqual(res.status, 200);
      assert.strictEqual(data.success, true);
      assert.strictEqual(data.data.product._id, testProductId);
    });
  });

  // 3. Branches & Google Reviews
  await t.test('3. Branch Locations and Google Reviews API', async (sub) => {
    await sub.test('GET /branches returns Saudi branches', async () => {
      const res = await fetch(`${baseUrl}/branches`);
      const data = await res.json();
      assert.strictEqual(res.status, 200);
      assert.strictEqual(data.success, true);
      assert.ok(data.data.branches.length >= 3);
      testBranchId = data.data.branches[0]._id;
      assert.ok(
        data.data.branches[0].googleReviewUrl.includes('g.page') ||
        data.data.branches[0].googleReviewUrl.includes('google')
      );
    });

    await sub.test('GET /branches/:id/google-reviews returns review destination', async () => {
      const res = await fetch(`${baseUrl}/branches/${testBranchId}/google-reviews`);
      const data = await res.json();
      assert.strictEqual(res.status, 200);
      assert.strictEqual(data.success, true);
      assert.ok(data.data.googleReviewUrl);
    });
  });

  // 4. Digital Waitlist
  await t.test('4. Digital Waitlist API', async (sub) => {
    // Clear any previous active ticket for this user in testing
    await Waitlist.deleteMany({ guestPhone: '+966501234567' });

    await sub.test('POST /waitlist/join joins waitlist and calculates position', async () => {
      const res = await fetch(`${baseUrl}/waitlist/join`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${customerToken}`
        },
        body: JSON.stringify({
          branchId: testBranchId,
          partySize: 3,
          guestName: 'Fahad Al-Otaibi',
          guestPhone: '+966501234567'
        })
      });
      const data = await res.json();
      assert.strictEqual(res.status, 201);
      assert.strictEqual(data.success, true);
      assert.ok(data.data.ticket.ticketNumber.startsWith('CB-'));
      assert.ok(data.data.ticket.queuePosition >= 1);
    });

    await sub.test('GET /waitlist/my-active returns active ticket', async () => {
      const res = await fetch(`${baseUrl}/waitlist/my-active`, {
        headers: { 'Authorization': `Bearer ${customerToken}` }
      });
      const data = await res.json();
      assert.strictEqual(res.status, 200);
      assert.strictEqual(data.success, true);
      assert.ok(data.data.ticket !== null);
    });
  });

  // 5. Customer Complaints
  await t.test('5. Customer Complaints API', async (sub) => {
    await sub.test('POST /complaints submits complaint assigned to branch', async () => {
      const res = await fetch(`${baseUrl}/complaints`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${customerToken}`
        },
        body: JSON.stringify({
          branchId: testBranchId,
          subject: 'Burger temperature',
          description: 'The burger was tasty but slightly cooled on delivery.',
          type: 'food_quality'
        })
      });
      const data = await res.json();
      assert.strictEqual(res.status, 201);
      assert.strictEqual(data.success, true);
      assert.ok(data.data.complaint.complaintNumber.startsWith('CMP-'));
    });

    await sub.test('GET /complaints/my returns user complaint history', async () => {
      const res = await fetch(`${baseUrl}/complaints/my`, {
        headers: { 'Authorization': `Bearer ${customerToken}` }
      });
      const data = await res.json();
      assert.strictEqual(res.status, 200);
      assert.strictEqual(data.success, true);
      assert.ok(data.data.complaints.length > 0);
    });
  });

  // 6. Online Delivery Orders & ZATCA QR
  await t.test('6. Online Delivery Orders & ZATCA QR Code', async (sub) => {
    await sub.test('POST /orders/cart/items adds product to cart', async () => {
      const res = await fetch(`${baseUrl}/orders/cart/items`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${customerToken}`
        },
        body: JSON.stringify({
          productId: testProductId,
          quantity: 2,
          branchId: testBranchId
        })
      });
      const data = await res.json();
      assert.strictEqual(res.status, 200);
      assert.strictEqual(data.success, true);
      assert.ok(data.data.cart.items.length > 0);
    });

    await sub.test('POST /orders/checkout completes order with 15% VAT and ZATCA QR', async () => {
      const res = await fetch(`${baseUrl}/orders/checkout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${customerToken}`
        },
        body: JSON.stringify({
          branchId: testBranchId,
          paymentMethod: 'mada',
          deliveryAddress: {
            city: 'Riyadh',
            district: 'Al Olaya',
            street: 'King Fahd Rd'
          }
        })
      });
      const data = await res.json();
      assert.strictEqual(res.status, 201);
      assert.strictEqual(data.success, true);
      assert.ok(data.data.order.orderNumber.startsWith('TCB-'));
      assert.strictEqual(data.data.order.vatRate, 0.15, 'Standard VAT rate must be 15%');
      assert.ok(data.data.zatcaInvoice.qrDataUrl.startsWith('data:image/png;base64,'), 'ZATCA TLV QR code generated');
    });
  });

  // 7. Loyalty & Rewards
  await t.test('7. Loyalty Points and Rewards API', async (sub) => {
    await sub.test('GET /loyalty/summary returns points balance and rewards', async () => {
      const res = await fetch(`${baseUrl}/loyalty/summary`, {
        headers: { 'Authorization': `Bearer ${customerToken}` }
      });
      const data = await res.json();
      assert.strictEqual(res.status, 200);
      assert.strictEqual(data.success, true);
      assert.ok(data.data.pointsBalance > 0);
      assert.ok(data.data.rewards.length > 0);
      testRewardId = data.data.rewards[0]._id;
    });
  });

  // 8. Merchandise Store
  await t.test('8. Merchandise Store API', async (sub) => {
    await sub.test('GET /merchandise returns official catalogue', async () => {
      const res = await fetch(`${baseUrl}/merchandise`);
      const data = await res.json();
      assert.strictEqual(res.status, 200);
      assert.strictEqual(data.success, true);
      assert.ok(data.data.items.length >= 3);
    });
  });

  // 9. Interactive Games & Scoring
  await t.test('9. Interactive Games API', async (sub) => {
    await sub.test('GET /games returns active waiting games', async () => {
      const res = await fetch(`${baseUrl}/games`);
      const data = await res.json();
      assert.strictEqual(res.status, 200);
      assert.strictEqual(data.success, true);
      assert.ok(data.data.games.length >= 2);
      testGameId = data.data.games[0].gameId;
    });

    await sub.test('POST /games/score submits verified score and deposits loyalty points', async () => {
      const testUser = await User.findOne({ phone: '+966501234567' });
      if (testUser) {
        await GameSession.deleteMany({ user: testUser._id });
      }

      const res = await fetch(`${baseUrl}/games/score`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${customerToken}`
        },
        body: JSON.stringify({
          gameId: testGameId,
          score: 60
        })
      });
      const data = await res.json();
      assert.strictEqual(res.status, 200);
      assert.strictEqual(data.success, true);
      assert.ok(data.data.reward.pointsAwarded > 0, 'Points should be deposited');
    });
  });

  // 10. Admin Console & Operations
  await t.test('10. Admin API and RBAC', async (sub) => {
    await sub.test('POST /admin/login authenticates Super Admin', async () => {
      const res = await fetch(`${baseUrl}/admin/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'admin@californiaburger.sa',
          password: 'Admin@123456'
        })
      });
      const data = await res.json();
      assert.strictEqual(res.status, 200);
      assert.strictEqual(data.success, true);
      assert.ok(data.data.token);
      adminToken = data.data.token;
    });

    await sub.test('GET /admin/dashboard returns operational stats in SAR', async () => {
      const res = await fetch(`${baseUrl}/admin/dashboard`, {
        headers: { 'Authorization': `Bearer ${adminToken}` }
      });
      const data = await res.json();
      assert.strictEqual(res.status, 200);
      assert.strictEqual(data.success, true);
      assert.strictEqual(data.data.stats.currency, 'SAR');
      assert.ok(data.data.stats.totalRevenue >= 0);
    });

    await sub.test('GET /admin/waitlists and calling a guest', async () => {
      const res = await fetch(`${baseUrl}/admin/waitlists`, {
        headers: { 'Authorization': `Bearer ${adminToken}` }
      });
      const data = await res.json();
      assert.strictEqual(res.status, 200);
      assert.strictEqual(data.success, true);
      assert.ok(data.data.queue.length > 0);

      const ticketId = data.data.queue[0]._id;
      const callRes = await fetch(`${baseUrl}/admin/waitlists/${ticketId}/call`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${adminToken}` }
      });
      const callData = await callRes.json();
      assert.strictEqual(callRes.status, 200);
      assert.strictEqual(callData.success, true);
    });
  });

  // 11. Payment Webhook Security & Idempotency
  await t.test('11. Payment Webhook Security & Idempotency', async (sub) => {
    const secret = process.env.PAYMENT_WEBHOOK_SECRET || 'california_burger_wh_sec_2026';
    const testOrderNumber = `TCB-WH-${Date.now().toString().slice(-4)}`;

    // Create a pending order to receive webhook
    const pendingOrder = await Order.create({
      orderNumber: testOrderNumber,
      user: (await User.findOne())._id,
      branch: testBranchId,
      items: [{
        product: testProductId,
        nameEn: 'Cali Double',
        nameAr: 'كالي دبل',
        quantity: 1,
        unitPrice: 38,
        totalPrice: 38
      }],
      subtotal: 38,
      vatRate: 0.15,
      vatAmount: 5.7,
      deliveryFee: 15,
      totalAmount: 58.7,
      orderStatus: 'pending',
      paymentMethod: 'mada',
      paymentStatus: 'pending'
    });

    const webhookBody = {
      orderNumber: testOrderNumber,
      transactionId: `TXN_WH_${Date.now()}`,
      status: 'paid'
    };
    const rawPayload = JSON.stringify(webhookBody);
    const validSignature = require('crypto').createHmac('sha256', secret).update(rawPayload).digest('hex');

    await sub.test('POST /orders/webhook with valid signature processes payment', async () => {
      const res = await fetch(`${baseUrl}/orders/webhook`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-signature': validSignature
        },
        body: rawPayload
      });
      const data = await res.json();
      assert.strictEqual(res.status, 200);
      assert.strictEqual(data.success, true);
      assert.strictEqual(data.data.paymentStatus, 'paid');

      const updated = await Order.findById(pendingOrder._id);
      assert.strictEqual(updated.paymentStatus, 'paid');
      assert.strictEqual(updated.orderStatus, 'confirmed');
    });

    await sub.test('POST /orders/webhook duplicate call is protected by idempotency', async () => {
      const res = await fetch(`${baseUrl}/orders/webhook`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-signature': validSignature
        },
        body: rawPayload
      });
      const data = await res.json();
      assert.strictEqual(res.status, 200);
      assert.strictEqual(data.data.status, 'already_processed');
    });

    await sub.test('POST /orders/webhook with forged signature is rejected with 401', async () => {
      const res = await fetch(`${baseUrl}/orders/webhook`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-signature': 'bad_forged_signature_1234'
        },
        body: rawPayload
      });
      assert.strictEqual(res.status, 401);
    });
  });

  // 12. Negative Validation Edge Cases
  await t.test('12. Negative Validation Edge Cases', async (sub) => {
    await sub.test('Reject complaint with missing branch or short description', async () => {
      const res = await fetch(`${baseUrl}/complaints`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${customerToken}`
        },
        body: JSON.stringify({
          branchId: 'invalid_id',
          subject: 'No',
          description: 'Short'
        })
      });
      const data = await res.json();
      assert.strictEqual(res.status, 400);
      assert.strictEqual(data.success, false);
      assert.ok(Array.isArray(data.errors));
    });

    await sub.test('Reject waitlist join with negative party size', async () => {
      const res = await fetch(`${baseUrl}/waitlist/join`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${customerToken}`
        },
        body: JSON.stringify({
          branchId: testBranchId,
          partySize: -5
        })
      });
      const data = await res.json();
      assert.strictEqual(res.status, 400);
    });

    await sub.test('Reject request when Authorization header is missing on protected endpoint', async () => {
      const res = await fetch(`${baseUrl}/auth/profile`);
      assert.strictEqual(res.status, 401);
    });

    await sub.test('Reject request when Bearer token is malformed', async () => {
      const res = await fetch(`${baseUrl}/auth/profile`, {
        headers: { 'Authorization': 'Bearer malformed_fake_jwt_token' }
      });
      assert.strictEqual(res.status, 401);
    });

    await sub.test('Reject OTP verify with incorrect code', async () => {
      const res = await fetch(`${baseUrl}/auth/otp/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: '0501234567', code: '000000' })
      });
      assert.strictEqual(res.status, 400);
    });

    await sub.test('Reject adding product to cart with negative quantity', async () => {
      const res = await fetch(`${baseUrl}/orders/cart/items`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${customerToken}`
        },
        body: JSON.stringify({ productId: testProductId, quantity: -3 })
      });
      assert.strictEqual(res.status, 400);
    });

    await sub.test('Reject customer token from accessing protected Admin endpoints (401 or 403)', async () => {
      const res = await fetch(`${baseUrl}/admin/dashboard`, {
        headers: { 'Authorization': `Bearer ${customerToken}` }
      });
      assert.ok([401, 403].includes(res.status), 'Customer token must be rejected from admin API');
    });

    await sub.test('Reject admin login with invalid password', async () => {
      const res = await fetch(`${baseUrl}/admin/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'admin@californiaburger.sa', password: 'IncorrectPassword999!' })
      });
      assert.strictEqual(res.status, 401);
    });
  });

  // Cleanup
  await t.test('Server Shutdown', async () => {
    if (serverInstance) {
      await new Promise((resolve) => serverInstance.close(resolve));
    }
    await mongoose.disconnect();
  });
});
