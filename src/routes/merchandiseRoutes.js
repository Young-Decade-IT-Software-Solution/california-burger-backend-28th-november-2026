const express = require('express');
const router = express.Router();
const MerchandiseController = require('../controllers/merchandiseController');
const authMiddleware = require('../middleware/authMiddleware');

router.get('/', MerchandiseController.getCatalogue);
router.get('/orders/my', authMiddleware, MerchandiseController.getMyMerchandiseOrders);
router.post('/orders/checkout', authMiddleware, MerchandiseController.placeMerchandiseOrder);
router.get('/:id', MerchandiseController.getItemDetails);

module.exports = router;
