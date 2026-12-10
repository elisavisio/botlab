import { Router } from 'express';
import { z } from 'zod';
import { BotFlowSchema } from '../../../shared/bot.js';
import { executeBotFlow } from '../services/flowEngine.js';

export const executeRouter = Router();

const ExecuteBodySchema = z.object({
  flow: BotFlowSchema,
  message: z.string().trim().min(1).max(300),
  studentName: z.string().trim().max(40).default('Élève'),
  conversationTurn: z.number().int().min(1).max(200).default(1),
});

/**
 * Exécute le bot assemblé par l'élève dans le Studio visuel.
 * POST /api/bot/execute
 */
executeRouter.post('/bot/execute', async (req, res) => {
  const parsed = ExecuteBodySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: 'Configuration de bot invalide.',
      details: parsed.error.flatten(),
    });
    return;
  }

  try {
    const result = await executeBotFlow(parsed.data);
    res.json(result);
  } catch (err) {
    console.error('[BotLab] Erreur exécution bot :', err);
    res.status(500).json({
      error: 'Une erreur est survenue pendant l’exécution du bot.',
    });
  }
});
