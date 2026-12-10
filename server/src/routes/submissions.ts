import { Router } from 'express';
import crypto from 'node:crypto';
import { z } from 'zod';
import { BotFlowSchema, type SharedBoardEntry } from '../../../shared/bot.js';
import { presenterPinMiddleware } from '../middleware/pinAuth.js';
import { registerSubmittedBotPlayable } from '../services/sharedStore.js';

export const submissionsRouter = Router();

/**
 * Stockage en mémoire vive (Map en RAM) limité aux 30 derniers bots soumis.
 * Réinitialisé automatiquement au redémarrage du serveur (aucune base de données).
 * Clé : identifiant stable (sessionId ou auteur+nom) pour mettre à jour le bot d'un élève sans doublon.
 */
const submissionsMap = new Map<string, SharedBoardEntry>();
const MAX_SUBMISSIONS = 30;

const SubmitBotBodySchema = z.object({
  author: z.string().trim().min(1).max(40),
  botName: z.string().trim().min(1).max(60),
  flow: BotFlowSchema,
});

/**
 * POST /api/submissions
 * Permet à un élève de soumettre ou mettre à jour son bot au tableau via « Partager au tableau ».
 */
submissionsRouter.post('/submissions', (req, res) => {
  const parsed = SubmitBotBodySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: 'Bot invalide pour le partage au tableau.',
      details: parsed.error.flatten(),
    });
    return;
  }

  const sessionId = String(req.headers['x-student-session'] || '').trim();
  const normalizedAuthor = parsed.data.author.toLowerCase();
  const normalizedBotName = parsed.data.botName.toLowerCase();
  const mapKey = sessionId
    ? `${sessionId}::${normalizedBotName}`
    : `${normalizedAuthor}::${normalizedBotName}`;

  const existing = submissionsMap.get(mapKey);
  const entry: SharedBoardEntry = {
    id: existing?.id ?? crypto.randomUUID(),
    author: parsed.data.author,
    botName: parsed.data.botName,
    sharedAt: new Date().toISOString(),
    flow: parsed.data.flow,
  };

  // Supprime puis réinsère pour placer la mise à jour en fin de Map (ordre chronologique récent)
  if (existing) {
    submissionsMap.delete(mapKey);
  }
  submissionsMap.set(mapKey, entry);
  registerSubmittedBotPlayable(entry);

  // Limite stricte aux 30 derniers bots en RAM (éviction FIFO des plus anciens)
  while (submissionsMap.size > MAX_SUBMISSIONS) {
    const oldestKey = submissionsMap.keys().next().value;
    if (oldestKey !== undefined) {
      submissionsMap.delete(oldestKey);
    } else {
      break;
    }
  }

  res.status(existing ? 200 : 201).json({
    entry,
    urlPath: `/play/${entry.id}`,
    updated: Boolean(existing),
    total: submissionsMap.size,
  });
});

/**
 * GET /api/submissions (protégé par PRESENTER_PIN)
 * Liste les bots soumis du plus récent au plus ancien pour la galerie animateur (/presenter/gallery).
 */
submissionsRouter.get('/submissions', presenterPinMiddleware, (_req, res) => {
  const items = Array.from(submissionsMap.values()).reverse();
  res.json({
    items,
    total: items.length,
    maxItems: MAX_SUBMISSIONS,
  });
});
