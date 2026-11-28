const express = require('express');
const router = express.Router();
const WaitlistController = require('../controllers/waitlistController');
const authMiddleware = require('../middleware/authMiddleware');
const { validate, waitlistRules } = require('../validators');

router.post('/join', authMiddleware, validate(waitlistRules.join), WaitlistController.joinWaitlist);
router.get('/my-active', authMiddleware, WaitlistController.getMyActiveTicket);
router.put('/:id/cancel', authMiddleware, WaitlistController.cancelTicket);
router.get('/branch/:branchId/status', WaitlistController.getBranchWaitlistStatus);

module.exports = router;
