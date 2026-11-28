const express = require('express');
const router = express.Router();
const ComplaintController = require('../controllers/complaintController');
const authMiddleware = require('../middleware/authMiddleware');
const { validate, complaintRules } = require('../validators');

router.post('/', authMiddleware, validate(complaintRules.submit), ComplaintController.submitComplaint);
router.get('/my', authMiddleware, ComplaintController.getMyComplaints);

module.exports = router;
