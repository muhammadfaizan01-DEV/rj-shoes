import fs from 'node:fs';
import path from 'node:path';

const isServerless = Boolean(process.env.VERCEL);

export const DATA_DIR = path.resolve(
  process.env.DATA_DIR?.trim() ||
    (isServerless ? path.join('/tmp', 'rj-shoes-data') : path.join(process.cwd(), 'data'))
);

export const UPLOADS_DIR = path.resolve(
  process.env.UPLOADS_DIR?.trim() ||
    (process.env.DATA_DIR?.trim()
      ? path.join(DATA_DIR, 'uploads')
      : isServerless
        ? path.join('/tmp', 'rj-shoes-uploads')
        : path.join(process.cwd(), 'public', 'uploads'))
);

export const IMAGES_DIR = path.join(process.cwd(), 'public', 'images');

export function ensureStorageDirs(): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  if (!isServerless) {
    fs.mkdirSync(IMAGES_DIR, { recursive: true });
  }
}
