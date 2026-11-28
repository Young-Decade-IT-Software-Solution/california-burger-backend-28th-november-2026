const { Waitlist, Branch } = require('../models');
const { emitWaitlistUpdate } = require('./socketService');
const NotificationService = require('./notificationService');

class WaitlistService {
  /**
   * Recalculates positions and estimated times for all active waiting guests in a branch.
   */
  static async refreshBranchWaitlist(branchId) {
    const waitingGuests = await Waitlist.find({
      branch: branchId,
      status: 'waiting'
    }).sort({ createdAt: 1 });

    const updatedList = [];
    for (let index = 0; index < waitingGuests.length; index++) {
      const guest = waitingGuests[index];
      const newPos = index + 1;
      const newEstimate = Math.max(5, newPos * 10); // 10 min average turnaround per ticket

      const oldPos = guest.queuePosition;
      guest.queuePosition = newPos;
      guest.estimatedWaitMinutes = newEstimate;
      await guest.save();

      // Trigger notification if turn is approaching (e.g., position 1 or 2)
      if ((newPos === 1 || newPos === 2) && oldPos > newPos) {
        NotificationService.sendPushToUser(guest.user, {
          titleEn: 'Your table is almost ready!',
          titleAr: 'طاولتك أوشكت على الجهوزية!',
          messageEn: `You are #${newPos} in line at The California Burger. Please proceed to the host desk.`,
          messageAr: `دورك رقم #${newPos} في ذا كاليفورنيا برجر. يرجى التوجه لمكتب الاستقبال.`,
          type: 'waitlist_turn',
          referenceId: guest._id.toString()
        }).catch(err => console.error(err));
      }

      updatedList.push(guest);
    }

    // Broadcast updated queue state via Socket.IO
    emitWaitlistUpdate(branchId, {
      totalWaiting: updatedList.length,
      queue: updatedList
    });

    return updatedList;
  }
}

module.exports = WaitlistService;
