const jwt = require('jsonwebtoken');
const {
  AdminUser, User, Branch, Brand, Category, Product, ProductOption,
  Order, Waitlist, Complaint, Reward, LoyaltyTransaction,
  Merchandise, MerchandiseOrder, Game, Voucher, Notification, AppSettings, AuditLog
} = require('../models');
const WaitlistService = require('../services/waitlistService');
const NotificationService = require('../services/notificationService');
const { emitOrderStatusUpdate } = require('../services/socketService');
const { successResponse, errorResponse } = require('../utils/response');

class AdminController {
  // Admin Login
  static async login(req, res) {
    try {
      const { email, password } = req.body;
      if (!email || !password) {
        return errorResponse(res, 'Email and password are required.', 400);
      }

      const admin = await AdminUser.findOne({ email: email.toLowerCase() });
      if (!admin || !(await admin.comparePassword(password))) {
        return errorResponse(res, 'Invalid credentials.', 401);
      }

      if (!admin.isActive) {
        return errorResponse(res, 'Admin account is deactivated.', 403);
      }

      admin.lastLogin = new Date();
      await admin.save();

      const secret = process.env.ADMIN_JWT_SECRET || 'super_secret_california_burger_admin_jwt_key_2026_saudi';
      const token = jwt.sign(
        { id: admin._id, role: admin.role, email: admin.email },
        secret,
        { expiresIn: process.env.ADMIN_JWT_EXPIRES_IN || '7d' }
      );

      return successResponse(res, {
        token,
        admin: {
          id: admin._id,
          name: admin.name,
          email: admin.email,
          role: admin.role,
          assignedBranch: admin.assignedBranch
        }
      }, 'Admin logged in successfully.');
    } catch (error) {
      return errorResponse(res, error.message, 500);
    }
  }

  // Dashboard Overview
  static async getDashboardStats(req, res) {
    try {
      const [
        totalOrders,
        totalCustomers,
        activeWaitlists,
        openComplaints,
        recentOrders,
        salesStats
      ] = await Promise.all([
        Order.countDocuments(),
        User.countDocuments(),
        Waitlist.countDocuments({ status: { $in: ['waiting', 'called'] } }),
        Complaint.countDocuments({ status: { $in: ['open', 'in_progress'] } }),
        Order.find().populate('user branch').sort({ createdAt: -1 }).limit(8),
        Order.aggregate([
          { $match: { paymentStatus: 'paid' } },
          {
            $group: {
              _id: null,
              totalRevenue: { $sum: '$totalAmount' },
              totalVat: { $sum: '$vatAmount' },
              count: { $sum: 1 }
            }
          }
        ])
      ]);

      const revenue = salesStats.length > 0 ? salesStats[0].totalRevenue : 0;
      const vatCollected = salesStats.length > 0 ? salesStats[0].totalVat : 0;

      return successResponse(res, {
        stats: {
          totalOrders,
          totalCustomers,
          activeWaitlists,
          openComplaints,
          totalRevenue: Number(revenue.toFixed(2)),
          totalVatCollected: Number(vatCollected.toFixed(2)),
          currency: 'SAR'
        },
        recentOrders
      });
    } catch (error) {
      return errorResponse(res, error.message, 500);
    }
  }

  // Orders Management
  static async getAllOrders(req, res) {
    try {
      const { status, branchId } = req.query;
      const filter = {};
      if (status) filter.orderStatus = status;
      if (branchId) filter.branch = branchId;

      const orders = await Order.find(filter)
        .populate('user')
        .populate('branch')
        .sort({ createdAt: -1 });

      return successResponse(res, { orders });
    } catch (error) {
      return errorResponse(res, error.message, 500);
    }
  }

  static async updateOrderStatus(req, res) {
    try {
      const { id } = req.params;
      const { orderStatus, paymentStatus, note } = req.body;

      const order = await Order.findById(id).populate('user branch');
      if (!order) return errorResponse(res, 'Order not found', 404);

      if (orderStatus) {
        order.orderStatus = orderStatus;
        order.statusTimeline.push({
          status: orderStatus,
          timestamp: new Date(),
          note: note || `Order updated to ${orderStatus}`
        });

        // Push real-time notification
        NotificationService.sendPushToUser(order.user._id, {
          titleEn: `Order #${order.orderNumber} Status Updated`,
          titleAr: `تحديث حالة الطلب #${order.orderNumber}`,
          messageEn: `Your order is now ${orderStatus.replace('_', ' ')}.`,
          messageAr: `حالة طلبك الآن: ${orderStatus}.`,
          type: 'order_status',
          referenceId: order._id.toString()
        }).catch(err => console.error(err));
      }

      if (paymentStatus) order.paymentStatus = paymentStatus;

      await order.save();
      emitOrderStatusUpdate(order.user._id, order);

      return successResponse(res, { order }, 'Order updated successfully.');
    } catch (error) {
      return errorResponse(res, error.message, 500);
    }
  }

  // Digital Waitlist Management
  static async getWaitlistQueue(req, res) {
    try {
      const { branchId } = req.query;
      const filter = {};
      if (branchId) filter.branch = branchId;

      const queue = await Waitlist.find(filter)
        .populate('branch')
        .populate('user')
        .sort({ queuePosition: 1, createdAt: 1 });

      return successResponse(res, { queue });
    } catch (error) {
      return errorResponse(res, error.message, 500);
    }
  }

  static async callWaitlistGuest(req, res) {
    try {
      const { id } = req.params;
      const ticket = await Waitlist.findById(id).populate('branch');
      if (!ticket) return errorResponse(res, 'Ticket not found', 404);

      ticket.status = 'called';
      ticket.calledAt = new Date();
      await ticket.save();

      // Send push alert
      await NotificationService.sendPushToUser(ticket.user, {
        titleEn: 'Your table is ready!',
        titleAr: 'طاولتك جاهزة الآن!',
        messageEn: `Please proceed to the host desk at ${ticket.branch.nameEn}. Ticket #${ticket.ticketNumber}`,
        messageAr: `يرجى التوجه إلى مكتب الاستقبال في ${ticket.branch.nameAr}. تذكرة #${ticket.ticketNumber}`,
        type: 'waitlist_turn',
        referenceId: ticket._id.toString()
      });

      await WaitlistService.refreshBranchWaitlist(ticket.branch._id);

      return successResponse(res, { ticket }, 'Guest has been called and notified.');
    } catch (error) {
      return errorResponse(res, error.message, 500);
    }
  }

  static async updateWaitlistStatus(req, res) {
    try {
      const { id } = req.params;
      const { status } = req.body; // seated, cancelled, no_show

      const ticket = await Waitlist.findById(id);
      if (!ticket) return errorResponse(res, 'Ticket not found', 404);

      ticket.status = status;
      if (status === 'seated') ticket.seatedAt = new Date();
      await ticket.save();

      await WaitlistService.refreshBranchWaitlist(ticket.branch);

      return successResponse(res, { ticket }, `Waitlist ticket marked as ${status}.`);
    } catch (error) {
      return errorResponse(res, error.message, 500);
    }
  }

  // Customer Complaints Management
  static async getAllComplaints(req, res) {
    try {
      const { branchId, status, priority } = req.query;
      const filter = {};
      if (branchId) filter.branch = branchId;
      if (status) filter.status = status;
      if (priority) filter.priority = priority;

      const complaints = await Complaint.find(filter)
        .populate('user')
        .populate('branch')
        .populate('respondedBy', 'name email')
        .sort({ createdAt: -1 });

      return successResponse(res, { complaints });
    } catch (error) {
      return errorResponse(res, error.message, 500);
    }
  }

  static async respondToComplaint(req, res) {
    try {
      const { id } = req.params;
      const { adminResponse, status = 'resolved' } = req.body;

      const complaint = await Complaint.findById(id).populate('branch');
      if (!complaint) return errorResponse(res, 'Complaint not found', 404);

      complaint.adminResponse = adminResponse;
      complaint.status = status;
      complaint.respondedBy = req.admin._id;
      complaint.respondedAt = new Date();
      await complaint.save();

      // Notify customer
      NotificationService.sendPushToUser(complaint.user, {
        titleEn: `Update on Ticket #${complaint.complaintNumber}`,
        titleAr: `تحديث بخصوص الشكوى #${complaint.complaintNumber}`,
        messageEn: `Our care team has responded: "${adminResponse}"`,
        messageAr: `تم الرد من فريق خدمة العملاء: "${adminResponse}"`,
        type: 'complaint_reply',
        referenceId: complaint._id.toString()
      }).catch(err => console.error(err));

      return successResponse(res, { complaint }, 'Response sent to customer successfully.');
    } catch (error) {
      return errorResponse(res, error.message, 500);
    }
  }

  // Menu Management (CRUD)
  static async createProduct(req, res) {
    try {
      const product = await Product.create(req.body);
      return successResponse(res, { product }, 'Product created successfully.', 201);
    } catch (error) {
      return errorResponse(res, error.message, 500);
    }
  }

  static async updateProduct(req, res) {
    try {
      const { id } = req.params;
      const product = await Product.findByIdAndUpdate(id, req.body, { new: true });
      return successResponse(res, { product }, 'Product updated successfully.');
    } catch (error) {
      return errorResponse(res, error.message, 500);
    }
  }

  static async deleteProduct(req, res) {
    try {
      const { id } = req.params;
      await Product.findByIdAndDelete(id);
      return successResponse(res, null, 'Product deleted successfully.');
    } catch (error) {
      return errorResponse(res, error.message, 500);
    }
  }

  // Categories & Brands CRUD
  static async createCategory(req, res) {
    try {
      const category = await Category.create(req.body);
      return successResponse(res, { category }, 'Category created.', 201);
    } catch (error) {
      return errorResponse(res, error.message, 500);
    }
  }

  static async updateCategory(req, res) {
    try {
      const category = await Category.findByIdAndUpdate(req.params.id, req.body, { new: true });
      return successResponse(res, { category }, 'Category updated.');
    } catch (error) {
      return errorResponse(res, error.message, 500);
    }
  }

  // Branches CRUD
  static async createBranch(req, res) {
    try {
      const branch = await Branch.create(req.body);
      return successResponse(res, { branch }, 'Branch created successfully.', 201);
    } catch (error) {
      return errorResponse(res, error.message, 500);
    }
  }

  static async updateBranch(req, res) {
    try {
      const branch = await Branch.findByIdAndUpdate(req.params.id, req.body, { new: true });
      return successResponse(res, { branch }, 'Branch updated successfully.');
    } catch (error) {
      return errorResponse(res, error.message, 500);
    }
  }

  // Customers Management
  static async getAllCustomers(req, res) {
    try {
      const customers = await User.find().sort({ createdAt: -1 });
      return successResponse(res, { customers });
    } catch (error) {
      return errorResponse(res, error.message, 500);
    }
  }

  static async toggleCustomerStatus(req, res) {
    try {
      const { id } = req.params;
      const user = await User.findById(id);
      if (!user) return errorResponse(res, 'User not found', 404);

      user.isBlocked = !user.isBlocked;
      await user.save();

      return successResponse(res, { user }, `Customer account ${user.isBlocked ? 'suspended' : 'activated'}.`);
    } catch (error) {
      return errorResponse(res, error.message, 500);
    }
  }

  // Merchandise CRUD
  static async createMerchandise(req, res) {
    try {
      const item = await Merchandise.create(req.body);
      return successResponse(res, { item }, 'Merchandise item created.', 201);
    } catch (error) {
      return errorResponse(res, error.message, 500);
    }
  }

  static async updateMerchandise(req, res) {
    try {
      const item = await Merchandise.findByIdAndUpdate(req.params.id, req.body, { new: true });
      return successResponse(res, { item }, 'Merchandise item updated.');
    } catch (error) {
      return errorResponse(res, error.message, 500);
    }
  }

  // Vouchers & Offers CRUD
  static async getAllVouchers(req, res) {
    try {
      const vouchers = await Voucher.find().sort({ createdAt: -1 });
      return successResponse(res, { vouchers });
    } catch (error) {
      return errorResponse(res, error.message, 500);
    }
  }

  static async createVoucher(req, res) {
    try {
      const voucher = await Voucher.create(req.body);
      return successResponse(res, { voucher }, 'Voucher created.', 201);
    } catch (error) {
      return errorResponse(res, error.message, 500);
    }
  }

  // Broadcast Notification
  static async broadcastPush(req, res) {
    try {
      const { titleEn, titleAr, messageEn, messageAr, type } = req.body;
      const notif = await NotificationService.broadcastNotification({
        titleEn,
        titleAr,
        messageEn,
        messageAr,
        type
      });
      return successResponse(res, { notification: notif }, 'Push notification broadcasted successfully.');
    } catch (error) {
      return errorResponse(res, error.message, 500);
    }
  }

  // Settings
  static async getSettings(req, res) {
    try {
      let settings = await AppSettings.findOne();
      if (!settings) settings = await AppSettings.create({});
      return successResponse(res, { settings });
    } catch (error) {
      return errorResponse(res, error.message, 500);
    }
  }

  static async updateSettings(req, res) {
    try {
      let settings = await AppSettings.findOne();
      if (!settings) {
        settings = await AppSettings.create(req.body);
      } else {
        settings = await AppSettings.findByIdAndUpdate(settings._id, req.body, { new: true });
      }
      return successResponse(res, { settings }, 'Application settings updated.');
    } catch (error) {
      return errorResponse(res, error.message, 500);
    }
  }

  // Admin Users & Permissions (RBAC)
  static async getAllAdminUsers(req, res) {
    try {
      const users = await AdminUser.find().select('-password').populate('assignedBranch');
      return successResponse(res, { users });
    } catch (error) {
      return errorResponse(res, error.message, 500);
    }
  }

  static async createAdminUser(req, res) {
    try {
      const { name, email, password, role, assignedBranch } = req.body;
      const user = await AdminUser.create({
        name,
        email: email.toLowerCase(),
        password,
        role: role || 'support_agent',
        assignedBranch: assignedBranch || null
      });
      return successResponse(res, {
        user: { id: user._id, name: user.name, email: user.email, role: user.role }
      }, 'Admin user created successfully.', 201);
    } catch (error) {
      return errorResponse(res, error.message, 500);
    }
  }

  // Rewards Management
  static async getAllRewards(req, res) {
    try {
      const rewards = await Reward.find().sort({ pointsRequired: 1 });
      return successResponse(res, { rewards });
    } catch (error) {
      return errorResponse(res, error.message, 500);
    }
  }

  static async createReward(req, res) {
    try {
      const reward = await Reward.create(req.body);
      return successResponse(res, { reward }, 'Reward created.', 201);
    } catch (error) {
      return errorResponse(res, error.message, 500);
    }
  }

  // Games Configuration
  static async getAllGames(req, res) {
    try {
      const games = await Game.find();
      return successResponse(res, { games });
    } catch (error) {
      return errorResponse(res, error.message, 500);
    }
  }

  static async updateGameConfig(req, res) {
    try {
      const { id } = req.params;
      const game = await Game.findByIdAndUpdate(id, req.body, { new: true });
      return successResponse(res, { game }, 'Game configuration updated.');
    } catch (error) {
      return errorResponse(res, error.message, 500);
    }
  }
}

module.exports = AdminController;
