const express = require('express');
const router = express.Router();
const AdminController = require('../controllers/adminController');
const adminAuthMiddleware = require('../middleware/adminAuthMiddleware');

// Auth
router.post('/login', AdminController.login);

// Protected Admin Routes
router.use(adminAuthMiddleware());

// Dashboard
router.get('/dashboard', AdminController.getDashboardStats);

// Orders
router.get('/orders', AdminController.getAllOrders);
router.put('/orders/:id/status', AdminController.updateOrderStatus);

// Waitlists
router.get('/waitlists', AdminController.getWaitlistQueue);
router.post('/waitlists/:id/call', AdminController.callWaitlistGuest);
router.put('/waitlists/:id/status', AdminController.updateWaitlistStatus);

// Complaints
router.get('/complaints', AdminController.getAllComplaints);
router.post('/complaints/:id/respond', AdminController.respondToComplaint);

// Menu CRUD
router.post('/products', AdminController.createProduct);
router.put('/products/:id', AdminController.updateProduct);
router.delete('/products/:id', AdminController.deleteProduct);

// Categories
router.post('/categories', AdminController.createCategory);
router.put('/categories/:id', AdminController.updateCategory);

// Branches
router.post('/branches', AdminController.createBranch);
router.put('/branches/:id', AdminController.updateBranch);

// Customers
router.get('/customers', AdminController.getAllCustomers);
router.put('/customers/:id/toggle-status', AdminController.toggleCustomerStatus);

// Merchandise
router.post('/merchandise', AdminController.createMerchandise);
router.put('/merchandise/:id', AdminController.updateMerchandise);

// Vouchers
router.get('/vouchers', AdminController.getAllVouchers);
router.post('/vouchers', AdminController.createVoucher);

// Rewards
router.get('/rewards', AdminController.getAllRewards);
router.post('/rewards', AdminController.createReward);

// Games
router.get('/games', AdminController.getAllGames);
router.put('/games/:id', AdminController.updateGameConfig);

// Admin Users & Permissions (RBAC)
router.get('/users', AdminController.getAllAdminUsers);
router.post('/users', AdminController.createAdminUser);

// Notifications Broadcast
router.post('/notifications/broadcast', AdminController.broadcastPush);

// Settings
router.get('/settings', AdminController.getSettings);
router.put('/settings', AdminController.updateSettings);

module.exports = router;
