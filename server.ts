import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { createServer as createViteServer } from 'vite';
import { initializeApp, getApps, getApp } from 'firebase-admin/app';
import { getAuth, type DecodedIdToken } from 'firebase-admin/auth';
import firebaseConfig from './firebase-applet-config.json' with { type: 'json' };

const adminApp = getApps().length
  ? getApp()
  : initializeApp({ projectId: firebaseConfig.projectId });
const adminAuth = getAuth(adminApp);

const UPLOADS_DIR = path.resolve(process.cwd(), 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

interface AuthRequest extends Request {
  user?: DecodedIdToken;
}

interface RateBucket {
  count: number;
  resetAt: number;
}

const apiRateMap = new Map<string, RateBucket>();
const uploadRateMap = new Map<string, RateBucket>();

function pruneExpiredBuckets(map: Map<string, RateBucket>, now: number): void {
  if (map.size < 500) return;
  for (const [k, v] of map.entries()) {
    if (v.resetAt < now) {
      map.delete(k);
    }
  }
}

function createRateLimiter(
  map: Map<string, RateBucket>,
  maxRequests: number,
  windowMs: number,
  message: string,
) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const key = req.ip || 'unknown';
    const now = Date.now();
    pruneExpiredBuckets(map, now);
    const entry = map.get(key);
    if (!entry || entry.resetAt < now) {
      map.set(key, { count: 1, resetAt: now + windowMs });
      next();
      return;
    }
    if (entry.count >= maxRequests) {
      res.status(429).json({ error: message });
      return;
    }
    entry.count += 1;
    next();
  };
}

const rateLimitApi = createRateLimiter(
  apiRateMap,
  120,
  60_000,
  'Too many requests. Please slow down and try again shortly.',
);

const rateLimitUploads = createRateLimiter(
  uploadRateMap,
  30,
  60_000,
  'Too many uploads. Please wait a minute.',
);

function getConfiguredAppOrigin(): string | null {
  const raw = process.env.APP_URL?.trim();
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.origin;
    }
  } catch {
    // ignore invalid APP_URL
  }
  return null;
}

function isAllowedOrigin(originHeader: string, req: Request): boolean {
  let parsed: URL;
  try {
    parsed = new URL(originHeader);
  } catch {
    return false;
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return false;
  }

  const configuredOrigin = getConfiguredAppOrigin();
  if (configuredOrigin && parsed.origin === configuredOrigin) {
    return true;
  }

  const forwardedHost = req.get('x-forwarded-host')?.split(',')[0]?.trim();
  const requestHost = forwardedHost || req.get('host');
  if (requestHost && parsed.host.toLowerCase() === requestHost.toLowerCase()) {
    return true;
  }

  if (
    parsed.protocol === 'http:' &&
    (parsed.host === 'localhost:3000' || parsed.host === '127.0.0.1:3000')
  ) {
    return true;
  }

  return false;
}

function applySecurityHeaders(req: Request, res: Response, next: NextFunction): void {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Download-Options', 'noopen');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(self), payment=()');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
  // Keep frame-ancestors permissive so AI Studio preview iframe works while hardening base-uri and object-src
  res.setHeader('Content-Security-Policy', "base-uri 'self'; object-src 'none'");
  if (req.secure || req.get('x-forwarded-proto') === 'https') {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }

  // Block malicious probe scanners (e.g. searching for .env, .git, config backups, php admin)
  const lowerUrl = req.url.toLowerCase();
  if (
    lowerUrl.includes('.env') ||
    lowerUrl.includes('.git') ||
    lowerUrl.includes('wp-admin') ||
    lowerUrl.includes('phpmyadmin') ||
    lowerUrl.includes('.php') ||
    lowerUrl.includes('.bak')
  ) {
    res.status(404).end();
    return;
  }

  next();
}

function apiCorsAndCsrfGuard(req: Request, res: Response, next: NextFunction): void {
  res.setHeader('Vary', 'Origin');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.setHeader('Pragma', 'no-cache');
  const origin = req.headers.origin;
  const isMutation = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method);

  if (typeof origin === 'string' && origin.length > 0) {
    if (!isAllowedOrigin(origin, req)) {
      res.status(403).json({ error: 'Cross-origin request blocked.' });
      return;
    }
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
    res.setHeader('Access-Control-Max-Age', '600');
  } else if (isMutation && req.headers['sec-fetch-site'] === 'cross-site') {
    res.status(403).json({ error: 'Cross-site mutation rejected.' });
    return;
  }

  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }
  next();
}

async function requireFirebaseAuth(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required for file upload.' });
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Invalid authorization header.' });
    return;
  }
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    if (decoded.email_verified !== true) {
      res.status(403).json({ error: 'Verified email required for file upload.' });
      return;
    }
    req.user = decoded;
    next();
  } catch (err) {
    console.error('Token verification failed:', err);
    res.status(401).json({ error: 'Session expired or invalid token.' });
  }
}

const ALLOWED_MIME_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'application/pdf': '.pdf',
  'model/gltf-binary': '.glb',
};

const MAX_UPLOAD_BYTES = 6 * 1024 * 1024; // 6 MB

function verifyMagicBytes(mimeType: string, buf: Buffer): boolean {
  if (mimeType === 'image/jpeg') {
    return buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (mimeType === 'image/png') {
    return (
      buf.length >= 8 &&
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47 &&
      buf[4] === 0x0d &&
      buf[5] === 0x0a &&
      buf[6] === 0x1a &&
      buf[7] === 0x0a
    );
  }
  if (mimeType === 'image/webp') {
    return (
      buf.length >= 12 &&
      buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buf.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  if (mimeType === 'application/pdf') {
    return buf.length >= 5 && buf.subarray(0, 5).toString('ascii') === '%PDF-';
  }
  if (mimeType === 'model/gltf-binary') {
    return buf.length >= 4 && buf.subarray(0, 4).toString('ascii') === 'glTF';
  }
  return false;
}

function getSafePublicOrigin(req: Request): string {
  const configured = getConfiguredAppOrigin();
  if (configured) return configured;

  const rawHost = (req.get('x-forwarded-host')?.split(',')[0] || req.get('host') || '').trim();
  const safeHost = /^[a-zA-Z0-9.-]+(:\d{1,5})?$/.test(rawHost) ? rawHost : 'localhost:3000';
  const proto = req.get('x-forwarded-proto') === 'https' || req.protocol === 'https' ? 'https' : 'http';
  return `${proto}://${safeHost}`;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', true);
  app.use(applySecurityHeaders);
  app.use('/api', rateLimitApi, apiCorsAndCsrfGuard);
  app.use(express.json({ limit: '10mb' }));

  // Clean 400 response for malformed JSON payloads
  app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (err instanceof SyntaxError && 'body' in err) {
      res.status(400).json({ error: 'Invalid JSON request payload.' });
      return;
    }
    next(err);
  });

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', timezone: 'Asia/Dhaka' });
  });

  // Serve uploaded media safely with strict sandbox CSP so uploaded content never executes scripts
  app.use(
    '/uploads',
    (_req, res, next) => {
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");
      res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
      next();
    },
    express.static(UPLOADS_DIR, { maxAge: '7d', index: false, dotfiles: 'deny' }),
  );

  // Authenticated file upload endpoint (validates MIME, magic bytes, size, and confined path)
  app.post('/api/upload', rateLimitUploads, requireFirebaseAuth, (req: AuthRequest, res: Response) => {
    try {
      const body = req.body as Record<string, unknown> | undefined;
      const filename = typeof body?.filename === 'string' ? body.filename : '';
      const mimeType = typeof body?.mimeType === 'string' ? body.mimeType.toLowerCase().trim() : '';
      const base64Data = typeof body?.base64Data === 'string' ? body.base64Data : '';

      if (!filename || !mimeType || !base64Data) {
        res.status(400).json({ error: 'Missing required upload fields.' });
        return;
      }

      const ext = ALLOWED_MIME_EXT[mimeType];
      if (!ext) {
        res.status(400).json({ error: 'Unsupported file type. Allowed: JPG, PNG, WebP, PDF, GLB.' });
        return;
      }

      const cleanBase64 = base64Data.includes(',') ? base64Data.split(',')[1] : base64Data;
      if (!cleanBase64 || cleanBase64.length > 9 * 1024 * 1024) {
        res.status(400).json({ error: 'File must be between 1 byte and 6 MB.' });
        return;
      }

      const buffer = Buffer.from(cleanBase64, 'base64');
      if (buffer.length === 0 || buffer.length > MAX_UPLOAD_BYTES) {
        res.status(400).json({ error: 'File must be between 1 byte and 6 MB.' });
        return;
      }

      if (!verifyMagicBytes(mimeType, buffer)) {
        res.status(400).json({ error: 'File contents do not match the declared file type.' });
        return;
      }

      const safeBase =
        path
          .basename(filename, path.extname(filename))
          .replace(/[^a-zA-Z0-9_-]/g, '_')
          .slice(0, 48) || 'asset';
      const uniqueName = `${Date.now()}_${crypto.randomBytes(4).toString('hex')}_${safeBase}${ext}`;
      const targetPath = path.resolve(UPLOADS_DIR, uniqueName);

      if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
        res.status(400).json({ error: 'Invalid upload target path.' });
        return;
      }

      fs.writeFileSync(targetPath, buffer);
      res.status(201).json({ url: `/uploads/${uniqueName}`, filename: uniqueName, size: buffer.length });
    } catch (error) {
      console.error('Upload error:', error);
      res.status(500).json({ error: 'Upload failed. Please try again.' });
    }
  });

  // SEO endpoints
  app.get('/robots.txt', (req, res) => {
    const origin = getSafePublicOrigin(req);
    res.type('text/plain').send(
      `User-agent: *\nAllow: /\nDisallow: /admin\nSitemap: ${origin}/sitemap.xml\n`,
    );
  });

  app.get('/sitemap.xml', (req, res) => {
    const origin = getSafePublicOrigin(req);
    const routes = [
      '/',
      '/properties',
      '/advertise',
      '/about',
      '/contact',
      '/privacy',
      '/terms',
      '/properties/the-gulshan-lakeview-penthouse',
      '/properties/banani-atelier-residences',
      '/properties/baridhara-diplomatic-duplex',
      '/properties/gulshan-avenue-corporate-tower',
      '/properties/bashundhara-sky-residences',
      '/properties/dhanmondi-heritage-manor',
      '/properties/uttara-sector-4-garden-suite',
      '/properties/niketon-block-b-executive-flat',
      '/properties/bashundhara-block-m-corner-plot',
      '/properties/uttara-sector-15-lakefront-plot',
    ];
    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${routes
      .map(
        (r) =>
          `  <url>\n    <loc>${escapeXml(`${origin}${r}`)}</loc>\n    <changefreq>daily</changefreq>\n    <priority>${r === '/' ? '1.0' : '0.8'}</priority>\n  </url>`,
      )
      .join('\n')}\n</urlset>`;
    res.type('application/xml').send(xml);
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Taqwa Realtor Ltd. platform running on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
