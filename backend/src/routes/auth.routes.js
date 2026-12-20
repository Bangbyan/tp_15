const express = require('express');
const authController = require('../controllers/auth.controller');
const { requireAuth } = require('../middlewares/auth.middleware');
const { validateBody } = require('../middlewares/validate.middleware');
const { authRateLimiter } = require('../middlewares/rateLimit.middleware');
const {
  loginSchema,
  registerSchema,
  forgotPasswordSchema
} = require('../schemas/auth.schema');

const router = express.Router();

router.post('/login', authRateLimiter, validateBody(loginSchema), authController.login);
router.post('/register', authRateLimiter, validateBody(registerSchema), authController.register);
router.get('/check-email', authController.checkEmail);
router.post('/forgot-password', authRateLimiter, validateBody(forgotPasswordSchema), authController.forgotPassword);
router.get('/me', requireAuth, authController.getMe);

module.exports = router;
