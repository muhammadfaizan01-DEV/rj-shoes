import path from 'node:path';
import express from 'express';
import { attachErrorHandler, createApp } from './app.js';
import { db, ensureDatabaseReady } from './db.js';

async function startServer() {
  await ensureDatabaseReady();

  const app = createApp({ attachErrorHandler: false });
  const port = Number(process.env.PORT || 3000);
  const isProd = process.argv.includes('--prod') || process.env.NODE_ENV === 'production';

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

  attachErrorHandler(app);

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
