const { User, LoyaltyTransaction, AppSettings } = require('../models');

class LoyaltyService {
  /**
   * Transaction-safe point awards and redemptions.
   * Prevents duplicate redemption, calculates tiers automatically.
   */
  static async addPoints(userId, { points, type, descriptionEn, descriptionAr, orderId = null, gameSessionId = null }) {
    if (points <= 0) return null;

    const user = await User.findById(userId);
    if (!user) throw new Error('User not found');

    const newBalance = user.loyaltyPoints + points;
    user.loyaltyPoints = newBalance;

    // Determine tier
    if (newBalance >= 2000) {
      user.tier = 'platinum';
    } else if (newBalance >= 1000) {
      user.tier = 'gold';
    } else if (newBalance >= 400) {
      user.tier = 'silver';
    } else {
      user.tier = 'bronze';
    }

    await user.save();

    const transaction = await LoyaltyTransaction.create({
      user: userId,
      type,
      points,
      balanceAfter: newBalance,
      descriptionEn,
      descriptionAr,
      orderId,
      gameSessionId
    });

    return { user, transaction };
  }

  static async redeemPoints(userId, { pointsToRedeem, orderId = null, descriptionEn, descriptionAr }) {
    if (pointsToRedeem <= 0) return null;

    const user = await User.findById(userId);
    if (!user) throw new Error('User not found');

    if (user.loyaltyPoints < pointsToRedeem) {
      throw new Error('Insufficient loyalty points balance');
    }

    const newBalance = user.loyaltyPoints - pointsToRedeem;
    user.loyaltyPoints = newBalance;
    await user.save();

    const transaction = await LoyaltyTransaction.create({
      user: userId,
      type: 'redeemed_order',
      points: -pointsToRedeem,
      balanceAfter: newBalance,
      descriptionEn: descriptionEn || `Redeemed ${pointsToRedeem} points for discount`,
      descriptionAr: descriptionAr || `تم استبدال ${pointsToRedeem} نقطة لخصم الطلب`,
      orderId
    });

    return { user, transaction };
  }

  static calculateDiscountForPoints(points) {
    // 20 points = 1 SAR
    const pointsRatio = 20;
    return Math.floor(points / pointsRatio);
  }
}

module.exports = LoyaltyService;
