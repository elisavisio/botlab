import type { Request, Response, NextFunction } from 'express';
import { config } from '../config.js';

interface Bucket {
  timestamps: number[];
}

const WINDOW_MS = 60_000; // 1 minute
const buckets = new Map<string, Bucket>();

/**
 * Rate limiter mémoire simple par IP + session élève (défaut : 30 req/min).
 * Protège le budget Gemini pendant un atelier en classe sans dépendance externe.
 */
export function rateLimitMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  // Ne limite pas le healthcheck ni la config
  if (req.path === '/health' || req.path === '/config') {
    next();
    return;
  }

  const ip =
    (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
    req.socket.remoteAddress ||
    'local';
  const session = String(req.headers['x-student-session'] || '').trim();
  const key = session ? `${ip}:${session}` : ip;

  const now = Date.now();
  const bucket = buckets.get(key) ?? { timestamps: [] };
  bucket.timestamps = bucket.timestamps.filter((ts) => now - ts < WINDOW_MS);

  if (bucket.timestamps.length >= config.rateLimitMax) {
    res.status(429).json({
      error: `Trop de requêtes ! Limite atelier fixée à ${config.rateLimitMax} requêtes par minute. Patiente quelques secondes.`,
      code: 'RATE_LIMITED',
    });
    return;
  }

  bucket.timestamps.push(now);
  buckets.set(key, bucket);

  // Nettoyage périodique léger
  if (buckets.size > 1000) {
    for (const [k, b] of buckets.entries()) {
      if (b.timestamps.every((ts) => now - ts >= WINDOW_MS)) {
        buckets.delete(k);
      }
    }
  }

  next();
}
