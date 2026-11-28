const { Game, GameSession, Voucher } = require('../models');
const LoyaltyService = require('../services/loyaltyService');
const { successResponse, errorResponse } = require('../utils/response');

class GameController {
  static async getGames(req, res) {
    try {
      const games = await Game.find({ isActive: true });
      return successResponse(res, { games });
    } catch (error) {
      return errorResponse(res, error.message, 500);
    }
  }

  static async submitScore(req, res) {
    try {
      const { gameId, score } = req.body;
      const userId = req.user._id;

      if (!gameId || typeof score !== 'number') {
        return errorResponse(res, 'Game ID and valid score are required.', 400);
      }

      const game = await Game.findOne({ gameId, isActive: true });
      if (!game) {
        return errorResponse(res, 'Game not found or inactive.', 404);
      }

      // Check daily play count to prevent exploits
      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);

      const playsToday = await GameSession.countDocuments({
        user: userId,
        game: game._id,
        createdAt: { $gte: todayStart }
      });

      if (playsToday >= game.maxPlaysPerDayPerUser) {
        return errorResponse(res, `Daily play limit reached (${game.maxPlaysPerDayPerUser} plays/day). Come back tomorrow!`, 429);
      }

      let rewardType = 'none';
      let pointsAwarded = 0;
      let voucherCode = '';

      if (score >= game.minScoreForReward) {
        // Award loyalty points
        pointsAwarded = game.rewardPoints;
        rewardType = 'loyalty_points';

        await LoyaltyService.addPoints(userId, {
          points: pointsAwarded,
          type: 'game_reward',
          descriptionEn: `Won playing ${game.titleEn} (Score: ${score})`,
          descriptionAr: `مكافأة الفوز في لعبة ${game.titleAr} (النتيجة: ${score})`
        });

        // If score is exceptional (e.g. >= 100), also award special voucher
        if (score >= 100) {
          rewardType = 'voucher';
          voucherCode = `GAMEWIN${Math.floor(1000 + Math.random() * 9000)}`;
          const validUntil = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

          await Voucher.create({
            code: voucherCode,
            titleEn: `${game.rewardVoucherPercent}% Game Champion Voucher`,
            titleAr: `قسيمة بطل اللعبة خصم ${game.rewardVoucherPercent}%`,
            discountType: 'percentage',
            discountValue: game.rewardVoucherPercent,
            minimumOrderAmount: 40,
            validUntil,
            assignedUser: userId
          });
        }
      }

      const session = await GameSession.create({
        user: userId,
        game: game._id,
        score,
        rewardAwarded: {
          type: rewardType,
          points: pointsAwarded,
          voucherCode
        }
      });

      return successResponse(res, {
        session,
        reward: {
          rewardType,
          pointsAwarded,
          voucherCode,
          messageEn: pointsAwarded > 0 ? `Congratulations! You scored ${score} and earned ${pointsAwarded} loyalty points!` : `Good game! Score: ${score}. Try again to beat ${game.minScoreForReward} points!`,
          messageAr: pointsAwarded > 0 ? `تهانينا! حققت ${score} نقطة وحصلت على ${pointsAwarded} نقطة ولاء!` : `لعبة جيدة! النتيجة: ${score}. حاول مرة أخرى لتجاوز ${game.minScoreForReward} نقطة!`
        }
      });
    } catch (error) {
      return errorResponse(res, error.message, 500);
    }
  }
}

module.exports = GameController;
