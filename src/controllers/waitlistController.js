const { Waitlist, Branch } = require('../models');
const WaitlistService = require('../services/waitlistService');
const { successResponse, errorResponse } = require('../utils/response');

class WaitlistController {
  static async joinWaitlist(req, res) {
    try {
      const { branchId, partySize, guestName, guestPhone, notes } = req.body;
      const userId = req.user._id;

      if (!branchId || !partySize) {
        return errorResponse(res, 'Branch ID and party size are required.', 400);
      }

      const branch = await Branch.findById(branchId);
      if (!branch || !branch.isWaitlistEnabled) {
        return errorResponse(res, 'Digital waitlist is currently not available for this branch.', 400);
      }

      // Check if user already has an active waiting ticket
      const existingActive = await Waitlist.findOne({
        user: userId,
        branch: branchId,
        status: { $in: ['waiting', 'called'] }
      });

      if (existingActive) {
        return errorResponse(res, 'You already have an active waitlist ticket at this branch.', 400);
      }

      const countWaiting = await Waitlist.countDocuments({
        branch: branchId,
        status: 'waiting'
      });

      const position = countWaiting + 1;
      const estimatedMinutes = Math.max(5, position * 10);
      const ticketNumber = `CB-${Date.now().toString().slice(-4)}`;

      const newTicket = await Waitlist.create({
        ticketNumber,
        user: userId,
        branch: branchId,
        partySize: Number(partySize),
        guestName: guestName || req.user.name || 'Valued Guest',
        guestPhone: guestPhone || req.user.phone,
        status: 'waiting',
        queuePosition: position,
        estimatedWaitMinutes: estimatedMinutes,
        notes: notes || ''
      });

      // Refresh positions & emit real-time updates
      await WaitlistService.refreshBranchWaitlist(branchId);

      return successResponse(res, { ticket: newTicket }, 'Joined waitlist successfully.', 201);
    } catch (error) {
      return errorResponse(res, error.message, 500);
    }
  }

  static async getMyActiveTicket(req, res) {
    try {
      const ticket = await Waitlist.findOne({
        user: req.user._id,
        status: { $in: ['waiting', 'called'] }
      }).populate('branch');

      if (!ticket) {
        return successResponse(res, { ticket: null }, 'No active waitlist ticket.');
      }

      // Calculate how many guests ahead
      const guestsAhead = Math.max(0, ticket.queuePosition - 1);

      return successResponse(res, {
        ticket,
        guestsAhead,
        estimatedMinutes: ticket.estimatedWaitMinutes
      });
    } catch (error) {
      return errorResponse(res, error.message, 500);
    }
  }

  static async cancelTicket(req, res) {
    try {
      const { id } = req.params;
      const ticket = await Waitlist.findOne({ _id: id, user: req.user._id });
      if (!ticket) {
        return errorResponse(res, 'Ticket not found.', 404);
      }

      ticket.status = 'cancelled';
      await ticket.save();

      // Recalculate remaining queue
      await WaitlistService.refreshBranchWaitlist(ticket.branch);

      return successResponse(res, { ticket }, 'Waitlist ticket cancelled successfully.');
    } catch (error) {
      return errorResponse(res, error.message, 500);
    }
  }

  static async getBranchWaitlistStatus(req, res) {
    try {
      const { branchId } = req.params;
      const countWaiting = await Waitlist.countDocuments({
        branch: branchId,
        status: 'waiting'
      });

      const estimatedAverageTime = countWaiting === 0 ? 0 : Math.max(5, countWaiting * 10);

      return successResponse(res, {
        branchId,
        activeWaitingGuests: countWaiting,
        estimatedWaitMinutes: estimatedAverageTime
      });
    } catch (error) {
      return errorResponse(res, error.message, 500);
    }
  }
}

module.exports = WaitlistController;
