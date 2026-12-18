import path from 'path';
import express from 'express';
import cors from 'cors';
import { isMongoConfigured } from './config/db.js';
import { isSmtpConfigured } from './utils/email.js';
import { isCloudinaryConfigured } from './utils/upload.js';
import authRoutes from './routes/authRoutes.js';
import categoryRoutes from './routes/categoryRoutes.js';
import productRoutes from './routes/productRoutes.js';
import orderRoutes from './routes/orderRoutes.js';
import adminRoutes from './routes/adminRoutes.js';

function stripNoSqlOperators(value) {
  if (Array.isArray(value)) {
    return value.map(stripNoSqlOperators);
  }
  if (value && typeof value === 'object') {
    const clean = {};
    for (const [k, v] of Object.entries(value)) {
      if (k.startsWith('$') || k.includes('.')) continue;
      clean[k] = stripNoSqlOperators(v);
    }
    return clean;
  }
  return value;
}

export function createApiApp() {
  const app = express();
  app.set('trust proxy', 1);

  const allowedOrigins = new Set(
    [
      process.env.CLIENT_URL,
      process.env.APP_URL,
      'http://localhost:3000',
      'http://127.0.0.1:3000',
    ]
      .filter(Boolean)
      .map((u) => {
        try {
          return new URL(u).origin;
        } catch {
          return u;
        }
      })
  );

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) return callback(null, true);
        if (allowedOrigins.has(origin)) return callback(null, true);
        try {
          const host = new URL(origin).hostname;
          if (host.endsWith('.vercel.app') || host.endsWith('.run.app')) {
            return callback(null, true);
          }
        } catch {
          // ignore
        }
        return callback(new Error('Origin not permitted by CORS'));
      },
      credentials: false,
    })
  );

  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true, limit: '2mb' }));

  app.use((req, _res, next) => {
    if (req.body && typeof req.body === 'object') {
      req.body = stripNoSqlOperators(req.body);
    }
    next();
  });

  // Serve locally uploaded product images (fallback when Cloudinary is unset)
  app.use('/uploads', express.static(path.resolve(process.cwd(), 'uploads')));

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      storageMode: isMongoConfigured() ? 'mongodb' : 'preview-local',
      smtpConfigured: isSmtpConfigured(),
      cloudinaryConfigured: isCloudinaryConfigured(),
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/categories', categoryRoutes);
  app.use('/api/products', productRoutes);
  app.use('/api/orders', orderRoutes);
  app.use('/api/admin', adminRoutes);

  app.use('/api', (_req, res) => {
    res.status(404).json({ message: 'API endpoint not found.' });
  });

  app.use((err, _req, res, _next) => {
    const statusCode = err.statusCode || (err.name === 'MulterError' ? 400 : 500);
    const message = err.message || 'Internal server error';
    if (statusCode >= 500) {
      console.error('Server error:', err);
    }
    res.status(statusCode).json({ message });
  });

  return app;
}

const apiApp = createApiApp();
export default apiApp;
