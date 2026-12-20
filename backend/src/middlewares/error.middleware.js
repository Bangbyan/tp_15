/**
 * Middleware error handler terpusat.
 * Tidak pernah membocorkan stack trace atau secret ke klien.
 */
function errorHandler(err, req, res, _next) {
  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({
      success: false,
      error: {
        code: 'INVALID_JSON',
        message: 'Format body JSON tidak valid.'
      }
    });
  }

  if (err && err.type === 'entity.too.large') {
    return res.status(413).json({
      success: false,
      error: {
        code: 'PAYLOAD_TOO_LARGE',
        message: 'Ukuran data request melebihi batas yang diizinkan.'
      }
    });
  }

  if (err && err.isAppError) {
    return res.status(err.statusCode || 500).json({
      success: false,
      error: {
        code: err.code || 'APP_ERROR',
        message: err.message
      }
    });
  }

  // CORS rejection
  if (err && typeof err.message === 'string' && err.message.startsWith('Origin tidak diizinkan')) {
    return res.status(403).json({
      success: false,
      error: {
        code: 'CORS_FORBIDDEN',
        message: 'Origin tidak diizinkan mengakses API ini.'
      }
    });
  }

  console.error('[server-error]', err && err.message ? err.message : err);
  return res.status(500).json({
    success: false,
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: 'Terjadi kesalahan internal pada server. Silakan coba lagi.'
    }
  });
}

function notFoundHandler(req, res) {
  return res.status(404).json({
    success: false,
    error: {
      code: 'NOT_FOUND',
      message: `Endpoint ${req.method} ${req.originalUrl} tidak ditemukan.`
    }
  });
}

module.exports = {
  errorHandler,
  notFoundHandler
};
