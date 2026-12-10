import { Router } from 'express';
import { z } from 'zod';
import { BotFlowSchema } from '../../../shared/bot.js';
import { executeBotFlow } from '../services/flowEngine.js';
import {
  getPlayableBotById,
  upsertSharedPlayableBot,
} from '../services/sharedStore.js';

export const playRouter = Router();

const ShareBotBodySchema = z.object({
  author: z.string().trim().min(1).max(40),
  botName: z.string().trim().min(1).max(60),
  flow: BotFlowSchema,
});

const PlayChatBodySchema = z.object({
  message: z.string().trim().min(1).max(300),
  visitorName: z.string().trim().max(40).default('Invité'),
  conversationTurn: z.number().int().min(1).max(200).default(1),
});

/**
 * POST /api/shared
 * Génère (ou met à jour) un lien court partageable par QR Code (/play/:id) pour tester son bot sur mobile.
 * Protégé par WORKSHOP_PIN (si activé) via pinAuthMiddleware.
 */
playRouter.post('/shared', (req, res) => {
  const parsed = ShareBotBodySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: 'Configuration de bot invalide pour le partage.',
      details: parsed.error.flatten(),
    });
    return;
  }

  const sessionId = String(req.headers['x-student-session'] || '').trim();
  const { entry, updated } = upsertSharedPlayableBot({
    sessionId: sessionId || undefined,
    author: parsed.data.author,
    botName: parsed.data.botName,
    flow: parsed.data.flow,
  });

  res.status(updated ? 200 : 201).json({
    shareId: entry.id,
    urlPath: `/play/${entry.id}`,
    updated,
    entry,
  });
});

/**
 * GET /api/play/:id
 * Endpoint public (sans PIN) utilisé par la page mobile /play/:id pour charger les infos publiques du bot.
 */
playRouter.get('/play/:id', (req, res) => {
  const id = String(req.params.id || '').trim();
  const entry = getPlayableBotById(id);
  if (!entry) {
    res.status(404).json({
      error:
        'Ce bot partagé n’est plus disponible (lien expiré ou redémarrage du serveur).',
      code: 'BOT_NOT_FOUND',
    });
    return;
  }

  const hasWelcomeBeforeRouter =
    entry.flow.decision !== null &&
    entry.flow.rootBlocks.some(
      (b) => b.type === 'text' && (b.trigger ?? 'auto') !== 'always',
    );

  res.json({
    id: entry.id,
    botName: entry.botName,
    author: entry.author,
    sharedAt: entry.sharedAt,
    welcomePrompt: entry.flow.input.welcomePrompt,
    sampleMessages: entry.flow.input.sampleMessages,
    hasWelcomeBeforeRouter,
  });
});

/**
 * POST /api/play/:id/chat
 * Endpoint public (sans PIN, soumis au rate-limiting) pour discuter avec un bot partagé sur mobile.
 */
playRouter.post('/play/:id/chat', async (req, res) => {
  const id = String(req.params.id || '').trim();
  const entry = getPlayableBotById(id);
  if (!entry) {
    res.status(404).json({
      error:
        'Ce bot partagé n’est plus disponible (lien expiré ou redémarrage du serveur).',
      code: 'BOT_NOT_FOUND',
    });
    return;
  }

  const parsed = PlayChatBodySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: 'Message invalide.',
      details: parsed.error.flatten(),
    });
    return;
  }

  try {
    const result = await executeBotFlow({
      flow: entry.flow,
      message: parsed.data.message,
      studentName: parsed.data.visitorName || 'Invité',
      conversationTurn: parsed.data.conversationTurn,
    });

    res.json({
      replyText: result.replyText,
      replySuggestions: result.replySuggestions,
      replyMessages: result.replyMessages,
      conversationStage: result.conversationStage,
      a2ui: result.a2ui,
      a2uiValidated: result.a2uiValidated,
      latencyMs: result.metrics.totalLatencyMs,
      usedDemoFallback: result.metrics.usedDemoFallback,
    });
  } catch (err) {
    console.error('[BotLab] Erreur exécution bot mobile (/play) :', err);
    res.status(500).json({
      error: 'Une erreur est survenue pendant la réponse du bot.',
    });
  }
});
