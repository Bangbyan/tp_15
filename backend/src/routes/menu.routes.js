const express = require('express');
const menuController = require('../controllers/menu.controller');
const { requireAuth } = require('../middlewares/auth.middleware');
const { validateBody } = require('../middlewares/validate.middleware');
const { createMenuSchema, updateStockSchema } = require('../schemas/menu.schema');

const router = express.Router();

router.use(requireAuth);

router.get('/', menuController.listMenus);
router.post('/', validateBody(createMenuSchema), menuController.createMenu);
router.patch('/:id/stock', validateBody(updateStockSchema), menuController.updateMenuStock);
router.delete('/:id', menuController.deleteMenu);

module.exports = router;
