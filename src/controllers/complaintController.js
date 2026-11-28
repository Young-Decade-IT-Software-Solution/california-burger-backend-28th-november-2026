const { Complaint, Branch } = require('../models');
const { successResponse, errorResponse } = require('../utils/response');

class ComplaintController {
  static async submitComplaint(req, res) {
    try {
      const { branchId, type, subject, description, contactPhone, orderReference } = req.body;
      const userId = req.user._id;

      if (!branchId || !subject || !description) {
        return errorResponse(res, 'Branch, subject, and description are required.', 400);
      }

      const branch = await Branch.findById(branchId);
      if (!branch) {
        return errorResponse(res, 'Selected branch not found.', 404);
      }

      const complaintNumber = `CMP-${Date.now().toString().slice(-6)}`;

      const complaint = await Complaint.create({
        complaintNumber,
        user: userId,
        branch: branchId,
        type: type || 'food_quality',
        subject,
        description,
        contactPhone: contactPhone || req.user.phone,
        orderReference: orderReference || '',
        status: 'open',
        priority: 'medium'
      });

      return successResponse(res, { complaint }, 'Your complaint/inquiry has been received and assigned to our customer care team.', 201);
    } catch (error) {
      return errorResponse(res, error.message, 500);
    }
  }

  static async getMyComplaints(req, res) {
    try {
      const complaints = await Complaint.find({ user: req.user._id })
        .populate('branch')
        .sort({ createdAt: -1 });

      return successResponse(res, { complaints });
    } catch (error) {
      return errorResponse(res, error.message, 500);
    }
  }
}

module.exports = ComplaintController;
