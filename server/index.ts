import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import cookieParser from 'cookie-parser';
import { asyncHandler } from './asyncHandler.js';
import { db, initDatabase } from './db.js';
import { IMAGES_DIR, UPLOADS_DIR } from './paths.js';
import authRoutes from './routes/auth.js';
import storefrontRoutes from './routes/storefront.js';
import adminRoutes from './routes/admin.js';

async function startServer() {
  await initDatabase();

  const app = express();
  const port = Number(process.env.PORT || 3000);
  const isProd = process.argv.includes('--prod') || process.env.NODE_ENV === 'production';

  app.set('trust proxy', 1);
  app.use(express.json({ limit: '2mb' }));
  app.use(cookieParser());

  app.get(
    '/uploads/:filename',
    asyncHandler(async (req, res, next) => {
      const filename = String(req.params.filename || '');
      const row = await db.get<{ mime_type: string; data_base64: string }>(
        'SELECT mime_type, data_base64 FROM media_files WHERE filename = ?',
        [filename]
      );
      if (row) {
        res.setHeader('Content-Type', row.mime_type);
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        res.send(Buffer.from(row.data_base64, 'base64'));
        return;
      }
      next();
    })
  );

  app.use('/uploads', express.static(UPLOADS_DIR));
  app.use('/images', express.static(IMAGES_DIR));

  app.get(
    '/api/health',
    asyncHandler(async (_req, res) => {
      try {
        await db.get('SELECT 1 AS ok');
        res.status(200).json({
          status: 'ok',
          db: db.mode,
          uptime: Math.round(process.uptime()),
        });
      } catch {
        res.status(503).json({
          status: 'error',
          db: 'disconnected',
        });
      }
    })
  );

  app.use('/api/auth', authRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api', storefrontRoutes);
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  if (isProd) {
    const distDir = path.join(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (res.headersSent) {
      next(err);
      return;
    }
    const isUploadError =
      err instanceof Error &&
      (err.name === 'MulterError' || err.message.includes('images are allowed'));
    const status = isUploadError ? 400 : 500;
    const message = err instanceof Error ? err.message : 'Internal server error.';
    res.status(status).json({ error: message });
  });

  const server = app.listen(port, '0.0.0.0', () => {
    console.log(
      `RJ Shoes server running at http://0.0.0.0:${port} (${isProd ? 'production' : 'dev'}, db=${db.mode})`
    );
  });

  const shutdown = (signal: string) => {
    console.log(`Received ${signal}, closing RJ Shoes server...`);
    server.close(() => {
      try {
        db.close();
      } catch {
        // Ignore if database is already closed
      }
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 5000).unref();
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

startServer().catch((err) => {
  console.error('Failed to start RJ Shoes server:', err);
  process.exit(1);
});
