const express = require('express');
const router = express.Router();
const MenuController = require('../controllers/menuController');

router.get('/', MenuController.getMenu);
router.get('/categories', MenuController.getCategories);
router.get('/brands', MenuController.getBrands);
router.get('/:id', MenuController.getProductDetails);

module.exports = router;
