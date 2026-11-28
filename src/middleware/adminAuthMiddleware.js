const jwt = require('jsonwebtoken');
const { AdminUser } = require('../models');
const { errorResponse } = require('../utils/response');

function adminAuthMiddleware(allowedRoles = []) {
  return async (req, res, next) => {
    try {
      const authHeader = req.headers.authorization;
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return errorResponse(res, 'Admin authentication required.', 401);
      }

      const token = authHeader.split(' ')[1];
      const secret = process.env.ADMIN_JWT_SECRET || 'super_secret_california_burger_admin_jwt_key_2026_saudi';
      const decoded = jwt.verify(token, secret);

      const admin = await AdminUser.findById(decoded.id);
      if (!admin || !admin.isActive) {
        return errorResponse(res, 'Unauthorized admin access.', 401);
      }

      if (allowedRoles.length > 0 && !allowedRoles.includes(admin.role)) {
        return errorResponse(res, 'You do not have permission to perform this action.', 403);
      }

      req.admin = admin;
      next();
    } catch (error) {
      return errorResponse(res, 'Invalid or expired admin session token.', 401);
    }
  };
}

module.exports = adminAuthMiddleware;
