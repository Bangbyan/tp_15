const jwt = require('jsonwebtoken');
const { env } = require('../config/env');
const { loadStore, sanitizeUser } = require('../data/store');

/**
 * Middleware autentikasi berbasis Bearer JWT.
 * Melindungi endpoint privat termasuk POST /api/ai/parse-menu.
 */
function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      error: {
        code: 'AUTH_REQUIRED',
        message: 'Akses ditolak. Silakan login terlebih dahulu (token Bearer tidak ditemukan).'
      }
    });
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return res.status(401).json({
      success: false,
      error: {
        code: 'AUTH_REQUIRED',
        message: 'Token autentikasi kosong.'
      }
    });
  }

  try {
    const decoded = jwt.verify(token, env.jwtSecret);
    const store = loadStore();
    const user = store.users.find((u) => u.id === decoded.sub);

    if (!user) {
      return res.status(401).json({
        success: false,
        error: {
          code: 'AUTH_INVALID_USER',
          message: 'Sesi tidak valid atau akun sudah tidak terdaftar. Silakan login kembali.'
        }
      });
    }

    req.user = sanitizeUser(user);
    return next();
  } catch (err) {
    const isExpired = err.name === 'TokenExpiredError';
    return res.status(401).json({
      success: false,
      error: {
        code: isExpired ? 'AUTH_TOKEN_EXPIRED' : 'AUTH_INVALID_TOKEN',
        message: isExpired
          ? 'Sesi login Anda telah berakhir. Silakan login kembali.'
          : 'Token autentikasi tidak valid. Silakan login kembali.'
      }
    });
  }
}

module.exports = {
  requireAuth
};
