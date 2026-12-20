const express = require('express');
const aiController = require('../controllers/ai.controller');
const { requireAuth } = require('../middlewares/auth.middleware');
const { aiRateLimiter } = require('../middlewares/rateLimit.middleware');
const { validateBody } = require('../middlewares/validate.middleware');
const { parseMenuInputSchema } = require('../schemas/ai.schema');

const router = express.Router();

/**
 * Semua endpoint AI wajib melewati guard autentikasi, rate limiter, dan validasi input.
 */
router.post(
  '/parse-menu',
  requireAuth,
  aiRateLimiter,
  validateBody(parseMenuInputSchema),
  aiController.parseMenu
);

module.exports = router;
