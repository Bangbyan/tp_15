const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { env } = require('./config/env');
const healthRoutes = require('./routes/health.routes');
const statsRoutes = require('./routes/stats.routes');
const authRoutes = require('./routes/auth.routes');
const menuRoutes = require('./routes/menu.routes');
const orderRoutes = require('./routes/order.routes');
const transactionRoutes = require('./routes/transaction.routes');
const aiRoutes = require('./routes/ai.routes');
const { errorHandler, notFoundHandler } = require('./middlewares/error.middleware');

function createApp() {
  const app = express();

  app.use(helmet());

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || env.corsOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(new Error(`Origin tidak diizinkan oleh CORS: ${origin}`));
      },
      credentials: false,
      methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization']
    })
  );

  app.use(express.json({ limit: '50kb' }));

  app.get('/', (req, res) => {
    res.json({
      success: true,
      message: 'Warung UMKM Backend API berjalan.',
      docs: {
        health: '/api/health',
        aiParseMenu: 'POST /api/ai/parse-menu (memerlukan Bearer JWT)'
      }
    });
  });

  app.use('/api', healthRoutes);
  app.use('/api/stats', statsRoutes);
  app.use('/api/auth', authRoutes);
  app.use('/api/menus', menuRoutes);
  app.use('/api/orders', orderRoutes);
  app.use('/api/transactions', transactionRoutes);
  app.use('/api/ai', aiRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
