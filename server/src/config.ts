import dotenv from 'dotenv';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Charge .env à la racine du projet (utile en local)
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../../../.env') });
dotenv.config();

function resolveAppVersion(): string {
  const fromEnv = (process.env.APP_VERSION || '').trim();
  if (fromEnv) return fromEnv;

  const pkgCandidates = [
    path.resolve(__dirname, '../../package.json'), // server/package.json (dev)
    path.resolve(__dirname, '../../../package.json'), // root package.json (dev)
    path.resolve(__dirname, '../../../../package.json'), // root package.json (prod dist)
  ];
  for (const p of pkgCandidates) {
    try {
      if (fs.existsSync(p)) {
        const parsed = JSON.parse(fs.readFileSync(p, 'utf8')) as { version?: string };
        if (parsed.version) return parsed.version;
      }
    } catch {
      // ignore
    }
  }
  return '1.4.1';
}

/**
 * Configuration centralisée du serveur BotLab.
 * GEMINI_API_KEY, WORKSHOP_PIN et PRESENTER_PIN restent strictement côté serveur.
 */
export const config = {
  appVersion: resolveAppVersion(),
  buildSha: (process.env.GIT_SHA || '').trim(),
  port: Number(process.env.PORT) || 3000,
  nodeEnv: process.env.NODE_ENV || 'development',
  geminiApiKey: (process.env.GEMINI_API_KEY || '').trim(),
  workshopPin: (process.env.WORKSHOP_PIN || '').trim(),
  presenterPin: (process.env.PRESENTER_PIN || '').trim(),
  rateLimitMax: Math.max(5, Number(process.env.RATE_LIMIT_MAX) || 30),
  apiCacheTtlMs: Math.max(10, Number(process.env.API_CACHE_TTL_SECONDS) || 300) * 1000,
};

/**
 * Modèles Gemini officiels utilisés par BotLab.
 */
export const MODELS = {
  decision: 'gemini-decision-1',
  llm: 'gemini-3.5-flash-lite',
} as const;

/**
 * Tarifs publics de référence (USD par million de tokens) + conversion EUR approximative
 * pour les calculs pédagogiques de sobriété / coût à grande échelle.
 */
export const PRICING_USD_PER_1M = {
  decisionInput: 0.10,
  decisionOutput: 0.0, // 0 token de sortie !
  flashLiteInput: 0.30,
  flashLiteOutput: 2.50,
  classicLlmInput: 2.00,
  classicLlmOutput: 12.00,
} as const;

export const USD_TO_EUR = 0.92;

export function hasGeminiKey(): boolean {
  return config.geminiApiKey.length > 0;
}

export function isPinRequired(): boolean {
  return config.workshopPin.length > 0;
}

export function isPresenterPinRequired(): boolean {
  return config.presenterPin.length > 0;
}
