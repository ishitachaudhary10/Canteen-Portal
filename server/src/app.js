import express from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env.js';
import { errorHandler } from './middleware/errorHandler.js';
import { notFound } from './middleware/notFound.js';
import authRoutes from './routes/authRoutes.js';
import canteenRoutes from './routes/canteenRoutes.js';
import healthRoutes from './routes/healthRoutes.js';
import orderRoutes from './routes/orderRoutes.js';
import publicVendorRoutes from './routes/publicVendorRoutes.js';
import vendorRoutes from './routes/vendorRoutes.js';

export function createApp() {
  const app = express();

  // Trust the first reverse proxy (Nginx in Docker / GitHub Codespaces) so rate limiting
  // and secure-cookie handling see the real client IP and protocol.
  app.set('trust proxy', 1);

  app.use(helmet());
  app.use(
    cors({
      origin: env.CLIENT_ORIGIN,
      credentials: true,
    })
  );
  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());

  app.use('/api/health', healthRoutes);
  app.use('/api/auth', authRoutes);
  app.use('/api/canteens', canteenRoutes);
  app.use('/api/vendors', publicVendorRoutes);
  app.use('/api/vendor', vendorRoutes);
  app.use('/api/orders', orderRoutes);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}

export const app = createApp();
