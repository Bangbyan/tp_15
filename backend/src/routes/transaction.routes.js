const express = require('express');
const orderController = require('../controllers/order.controller');
const { requireAuth } = require('../middlewares/auth.middleware');

const router = express.Router();

router.use(requireAuth);

router.get('/', orderController.listTransactions);
router.delete('/', orderController.clearTransactions);

module.exports = router;
