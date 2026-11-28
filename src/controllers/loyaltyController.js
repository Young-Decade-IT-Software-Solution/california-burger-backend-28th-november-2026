const { Reward, LoyaltyTransaction, User } = require('../models');
const LoyaltyService = require('../services/loyaltyService');
const { successResponse, errorResponse } = require('../utils/response');

class LoyaltyController {
  static async getLoyaltySummary(req, res) {
    try {
      const user = await User.findById(req.user._id);
      const [rewards, transactions] = await Promise.all([
        Reward.find({ isActive: true }).populate('freeProductId'),
        LoyaltyTransaction.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(30)
      ]);

      const sarValue = (user.loyaltyPoints / 20).toFixed(2); // 20 pts = 1 SAR

      return successResponse(res, {
        pointsBalance: user.loyaltyPoints,
        tier: user.tier,
        equivalentSar: sarValue,
        rewards,
        transactions
      });
    } catch (error) {
      return errorResponse(res, error.message, 500);
    }
  }

  static async redeemReward(req, res) {
    try {
      const { rewardId } = req.body;
      const reward = await Reward.findById(rewardId);
      if (!reward || !reward.isActive) {
        return errorResponse(res, 'Reward is not available.', 404);
      }

      const user = await User.findById(req.user._id);
      if (user.loyaltyPoints < reward.pointsRequired) {
        return errorResponse(res, `You need ${reward.pointsRequired} points to redeem this reward. Current balance: ${user.loyaltyPoints}`, 400);
      }

      await LoyaltyService.redeemPoints(user._id, {
        pointsToRedeem: reward.pointsRequired,
        descriptionEn: `Redeemed for ${reward.titleEn}`,
        descriptionAr: `استبدال مقابل ${reward.titleAr}`
      });

      return successResponse(res, {
        reward,
        remainingPoints: user.loyaltyPoints - reward.pointsRequired
      }, 'Reward redeemed successfully! Show voucher code in-store or at checkout.');
    } catch (error) {
      return errorResponse(res, error.message, 500);
    }
  }
}

module.exports = LoyaltyController;
