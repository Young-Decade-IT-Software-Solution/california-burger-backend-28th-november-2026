const express = require('express');
const router = express.Router();
const GameController = require('../controllers/gameController');
const authMiddleware = require('../middleware/authMiddleware');

router.get('/', GameController.getGames);
router.post('/score', authMiddleware, GameController.submitScore);

module.exports = router;
