const express = require('express');
const orderController = require('../controllers/order.controller');
const { requireAuth } = require('../middlewares/auth.middleware');
const { validateBody } = require('../middlewares/validate.middleware');
const {
  createOrderSchema,
  updateOrderStatusSchema,
  updateStoreStatusSchema
} = require('../schemas/order.schema');

const router = express.Router();

router.use(requireAuth);

router.get('/dashboard', orderController.getDashboardState);
router.patch('/store-status', validateBody(updateStoreStatusSchema), orderController.updateStoreStatus);
router.post('/', validateBody(createOrderSchema), orderController.createOrder);
router.post('/simulate', orderController.simulateOrder);
router.patch('/:id/status', validateBody(updateOrderStatusSchema), orderController.updateOrderStatus);
router.delete('/:id', orderController.cancelOrder);

module.exports = router;
