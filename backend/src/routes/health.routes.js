const express = require('express');
const router = express.Router();

router.get('/health', (req, res) => {
  return res.json({
    success: true,
    status: 'ok',
    service: 'warung-umkm-backend',
    timestamp: new Date().toISOString()
  });
});

module.exports = router;
