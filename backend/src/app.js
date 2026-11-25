const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { config } = require('./config');
const { notFound, errorHandler } = require('./middleware/errorHandler');

function createApp() {
  const app = express();
  app.use(helmet());
  app.use(cors({ origin: config.corsOrigin }));
  app.use(express.json({ limit: '10kb' }));

  app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
  app.use('/api/auth', require('./routes/auth'));
  app.use('/api/readings', require('./routes/readings'));
  app.use('/api/reports', require('./routes/reports'));

  app.use(notFound);
  app.use(errorHandler);
  return app;
}

module.exports = { createApp };
