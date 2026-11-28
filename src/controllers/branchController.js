const { Branch } = require('../models');
const { successResponse, errorResponse } = require('../utils/response');

class BranchController {
  static async getBranches(req, res) {
    try {
      const { city } = req.query;
      const query = { isOpen: true };
      if (city) query.city = { $regex: city, $options: 'i' };

      const branches = await Branch.find(query).populate('brand');
      return successResponse(res, { branches });
    } catch (error) {
      return errorResponse(res, error.message, 500);
    }
  }

  static async getBranchDetails(req, res) {
    try {
      const { id } = req.params;
      const branch = await Branch.findById(id).populate('brand');
      if (!branch) {
        return errorResponse(res, 'Branch not found.', 404);
      }
      return successResponse(res, { branch });
    } catch (error) {
      return errorResponse(res, error.message, 500);
    }
  }

  static async getGoogleReviews(req, res) {
    try {
      const { id } = req.params;
      const branch = await Branch.findById(id);
      if (!branch) {
        return errorResponse(res, 'Branch not found.', 404);
      }

      return successResponse(res, {
        branchId: branch._id,
        branchNameEn: branch.nameEn,
        branchNameAr: branch.nameAr,
        googleReviewUrl: branch.googleReviewUrl,
        averageRating: branch.averageRating,
        reviewCount: branch.reviewCount
      });
    } catch (error) {
      return errorResponse(res, error.message, 500);
    }
  }
}

module.exports = BranchController;
