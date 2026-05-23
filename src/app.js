import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { securityMiddleware } from './middleware/security.js';
import { generalRateLimit } from './middleware/rateLimit.js';
import { errorHandler } from './middleware/errorHandler.js';
import compileRoutes from './routes/compile.js';
import fileRoutes from './routes/files.js';
import healthRoutes from './routes/health.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.resolve(__dirname, '..', 'public');

export function createApp() {
  const app = express();
  securityMiddleware(app);
  app.use(express.json({ limit: '100kb' }));
  app.use(generalRateLimit);
  app.use(express.static(publicDir));
  app.use('/api', healthRoutes);
  app.use('/api', compileRoutes);
  app.use('/api', fileRoutes);
  app.use(errorHandler);
  return app;
}
