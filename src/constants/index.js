module.exports = {
  ROLES: {
    SUPER_ADMIN: 'super_admin',
    BRANCH_MANAGER: 'branch_manager',
    SUPPORT_AGENT: 'support_agent',
    KITCHEN_STAFF: 'kitchen_staff'
  },
  ORDER_STATUS: {
    PENDING: 'pending',
    CONFIRMED: 'confirmed',
    PREPARING: 'preparing',
    READY_FOR_PICKUP: 'ready_for_pickup',
    OUT_FOR_DELIVERY: 'out_for_delivery',
    DELIVERED: 'delivered',
    CANCELLED: 'cancelled'
  },
  PAYMENT_STATUS: {
    PENDING: 'pending',
    PAID: 'paid',
    FAILED: 'failed',
    REFUNDED: 'refunded'
  },
  PAYMENT_METHODS: {
    MADA: 'mada',
    APPLE_PAY: 'apple_pay',
    VISA: 'visa',
    MASTERCARD: 'mastercard',
    CASH_ON_DELIVERY: 'cash_on_delivery'
  },
  WAITLIST_STATUS: {
    WAITING: 'waiting',
    CALLED: 'called',
    SEATED: 'seated',
    CANCELLED: 'cancelled',
    NO_SHOW: 'no_show'
  },
  COMPLAINT_STATUS: {
    OPEN: 'open',
    IN_PROGRESS: 'in_progress',
    RESOLVED: 'resolved',
    REJECTED: 'rejected'
  },
  COMPLAINT_PRIORITY: {
    LOW: 'low',
    MEDIUM: 'medium',
    HIGH: 'high',
    URGENT: 'urgent'
  },
  MERCHANDISE_ORDER_STATUS: {
    PENDING: 'pending',
    PROCESSING: 'processing',
    SHIPPED: 'shipped',
    DELIVERED: 'delivered',
    CANCELLED: 'cancelled'
  },
  LOYALTY: {
    POINTS_PER_SAR: 1, // 1 point per 1 SAR spent
    POINTS_REDEMPTION_RATIO: 20, // 20 points = 1 SAR discount
    MAX_GAME_REWARD_POINTS_DAILY: 100
  },
  LANGUAGES: {
    EN: 'en',
    AR: 'ar'
  },
  SAUDI_CONFIG: {
    DEFAULT_CURRENCY: 'SAR',
    STANDARD_VAT_RATE: 0.15,
    PHONE_REGEX: /^(?:\+?966|0)?5[0-9]{8}$/,
    DEFAULT_TAX_NUMBER: '300000000000003'
  }
};
