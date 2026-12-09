import { Router } from 'express';
import { ApiProviderSchema } from '../../../shared/bot.js';
import { callExternalApi } from '../services/externalApis.js';

export const apisRouter = Router();

/**
 * Proxy unifié des 4 API publiques sans clé (cache mémoire 5 min + anti-CORS).
 * GET /api/external/:provider?q=...
 */
apisRouter.get('/external/:provider', async (req, res) => {
  const parsedProvider = ApiProviderSchema.safeParse(req.params.provider);
  if (!parsedProvider.success) {
    res.status(400).json({
      error: 'Fournisseur API inconnu. Valeurs acceptées : weather, tv, pokemon, nutrition.',
    });
    return;
  }

  const q = String(req.query.q || '').trim();
  const output = await callExternalApi(parsedProvider.data, q);
  res.json(output);
});
