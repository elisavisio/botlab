import { Router } from 'express';
import { z } from 'zod';
import {
  config,
  hasGeminiKey,
  isPinRequired,
  isPresenterPinRequired,
  MODELS,
} from '../config.js';

export const configRouter = Router();

configRouter.get('/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'botlab',
    version: config.appVersion,
    buildSha: config.buildSha || undefined,
    demoMode: !hasGeminiKey(),
    uptimeSec: Math.round(process.uptime()),
  });
});

configRouter.get('/config', (_req, res) => {
  res.json({
    version: config.appVersion,
    buildSha: config.buildSha || undefined,
    pinRequired: isPinRequired(),
    presenterPinRequired: isPresenterPinRequired(),
    demoMode: !hasGeminiKey(),
    models: MODELS,
    rateLimitMax: config.rateLimitMax,
  });
});

const VerifyPinBody = z.object({
  pin: z.string().max(32),
});

configRouter.post('/auth/verify-pin', (req, res) => {
  const parsed = VerifyPinBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ valid: false, error: 'Format de PIN invalide.' });
    return;
  }
  if (!isPinRequired()) {
    res.json({ valid: true });
    return;
  }
  const valid = parsed.data.pin.trim() === config.workshopPin;
  if (!valid) {
    res.status(401).json({ valid: false, error: 'Code PIN atelier incorrect.' });
    return;
  }
  res.json({ valid: true });
});

configRouter.post('/auth/verify-presenter-pin', (req, res) => {
  const parsed = VerifyPinBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ valid: false, error: 'Format de PIN invalide.' });
    return;
  }
  if (!isPresenterPinRequired()) {
    res.json({ valid: true });
    return;
  }
  const valid = parsed.data.pin.trim() === config.presenterPin;
  if (!valid) {
    res.status(401).json({ valid: false, error: 'Code PIN animateur incorrect.' });
    return;
  }
  res.json({ valid: true });
});
