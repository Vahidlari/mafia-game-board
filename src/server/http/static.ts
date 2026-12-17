// Static files from DIST_DIR: `/` -> index.html, `/god` -> god.html, `/screen` -> screen.html; any other
// path only inside DIST_DIR. Everything else is a 404 with an empty body.
import { createReadStream, existsSync, statSync } from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import path from 'node:path';

const ENTRIES: Record<string, string> = { '/': 'index.html', '/god': 'god.html', '/screen': 'screen.html' };

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.mp4': 'video/mp4',
  '.ico': 'image/x-icon',
};

export type StaticHandler = (req: IncomingMessage, res: ServerResponse) => void;

export function createStaticHandler(opts: { distDir: string; onNoBuild: () => void }): StaticHandler {
  const root = path.resolve(opts.distDir);
  let warned = false;
  const hasBuild = () => existsSync(root) && statSync(root).isDirectory();
  if (!hasBuild()) {
    warned = true;
    opts.onNoBuild();
  }

  const notFound = (res: ServerResponse) => {
    res.writeHead(404, { 'Content-Length': '0' });
    res.end();
  };

  return (req, res) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') return notFound(res);
    if (!hasBuild()) {
      if (!warned) {
        warned = true;
        opts.onNoBuild();
      }
      return notFound(res);
    }
    const rawPath = (req.url ?? '/').split('?')[0].split('#')[0];
    let decoded: string;
    try {
      decoded = decodeURIComponent(rawPath);
    } catch {
      return notFound(res);
    }
    if (decoded.includes('\0')) return notFound(res);
    const relative = ENTRIES[decoded] ?? decoded;
    const file = path.resolve(root, `.${path.sep}${relative}`);
    if (!file.startsWith(root + path.sep)) return notFound(res);
    let size: number;
    try {
      const st = statSync(file);
      if (!st.isFile()) return notFound(res);
      size = st.size;
    } catch {
      return notFound(res);
    }
    res.writeHead(200, {
      'Content-Type': TYPES[path.extname(file).toLowerCase()] ?? 'application/octet-stream',
      'Content-Length': String(size),
      'Cache-Control': file.endsWith('.html') ? 'no-cache' : 'public, max-age=3600',
    });
    if (req.method === 'HEAD') return res.end();
    createReadStream(file).pipe(res);
  };
}
