import { Router } from 'express';
import { z } from 'zod';
import { ApiProviderSchema } from '../../../shared/bot.js';
import { PRICING_USD_PER_1M, USD_TO_EUR } from '../config.js';
import { callExternalApi } from '../services/externalApis.js';
import { buildValidatedA2UIPayload } from '../services/flowEngine.js';
import { routeWithDecisionModel } from '../services/gemini.js';

export const demoRouter = Router();

const DEFAULT_DEMO_BRANCHES = [
  {
    id: 'meteo',
    name: 'Météo',
    description: 'Questions sur le temps, la pluie, le vent ou la température dans une ville',
  },
  {
    id: 'series',
    name: 'Séries TV',
    description: 'Questions sur une série TV, un film, un épisode ou une note TVMaze',
  },
  {
    id: 'pokemon',
    name: 'Pokémon',
    description: 'Questions sur un Pokémon, ses types ou ses statistiques de combat',
  },
  {
    id: 'nutrition',
    name: 'Nutrition',
    description: 'Questions sur le Nutri-Score, les calories ou les sucres d’un aliment',
  },
];

const DemoRouteBodySchema = z.object({
  message: z.string().trim().min(1).max(240),
  threshold: z.number().min(0.5).max(0.95).default(0.75),
  branches: z
    .array(
      z.object({
        id: z.string().min(1),
        name: z.string().min(1).max(40),
        description: z.string().min(1).max(160),
      }),
    )
    .min(2)
    .max(5)
    .optional(),
});

/**
 * DÉMO LIVE #1 (Slide 5) — Routage temps réel par gemini-decision-1 +
 * comparaison de coût sur 100 000 requêtes face à un LLM génératif.
 */
demoRouter.post('/demo/route', async (req, res) => {
  const parsed = DemoRouteBodySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Requête de démo invalide.', details: parsed.error.flatten() });
    return;
  }

  const { message, threshold, branches } = parsed.data;
  const activeBranches = branches ?? DEFAULT_DEMO_BRANCHES;

  const decision = await routeWithDecisionModel(message, activeBranches, threshold);

  // Calcul comparatif pédagogique pour 100 000 requêtes de routage
  const inputTokens = Math.max(85, decision.inputTokens);
  const decisionCost100kEur = Number(
    (((inputTokens * PRICING_USD_PER_1M.decisionInput) / 1_000_000) * 100_000 * USD_TO_EUR).toFixed(2),
  );
  // Un LLM génératif consomme un prompt plus long + génère ~65 tokens JSON en sortie
  const flashLiteCost100kEur = Number(
    (
      ((inputTokens * 1.4 * PRICING_USD_PER_1M.flashLiteInput +
        65 * PRICING_USD_PER_1M.flashLiteOutput) /
        1_000_000) *
      100_000 *
      USD_TO_EUR
    ).toFixed(2),
  );
  const classicLlmCost100kEur = Number(
    (
      ((inputTokens * 1.8 * PRICING_USD_PER_1M.classicLlmInput +
        110 * PRICING_USD_PER_1M.classicLlmOutput) /
        1_000_000) *
      100_000 *
      USD_TO_EUR
    ).toFixed(2),
  );

  res.json({
    decision,
    comparison100k: {
      decisionEur: decisionCost100kEur,
      flashLiteEur: flashLiteCost100kEur,
      classicLlmEur: classicLlmCost100kEur,
      decisionLatencyMs: decision.latencyMs,
      classicLlmEstimatedLatencyMs: Math.max(950, decision.latencyMs * 6),
      savingsFactorVsClassic:
        decisionCost100kEur > 0
          ? Math.max(5, Math.round(classicLlmCost100kEur / decisionCost100kEur))
          : 50,
    },
  });
});

const DemoA2UIBodySchema = z.object({
  provider: ApiProviderSchema.default('tv'),
  query: z.string().trim().min(1).max(80).default('Stranger Things'),
});

/**
 * DÉMO LIVE #2 (Slide 7) — Compare une réponse « mur de texte brut »
 * et une réponse « A2UI » structurée et validée par Zod sur la même requête API.
 */
demoRouter.post('/demo/a2ui', async (req, res) => {
  const parsed = DemoA2UIBodySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Paramètres de démo A2UI invalides.' });
    return;
  }

  const { provider, query } = parsed.data;
  const apiRes = await callExternalApi(provider, query);

  let rawTextWall = '';
  switch (apiRes.data.provider) {
    case 'weather': {
      const w = apiRes.data;
      rawTextWall = `Bonjour ! D'après les données météorologiques actuelles relevées pour la ville de ${w.city} (${w.country}), la température extérieure est actuellement de ${w.temperatureC} degrés Celsius. Le ciel présente les conditions suivantes : ${w.conditionLabel.toLowerCase()}. La vitesse du vent mesurée à 10 mètres du sol atteint environ ${w.windKmh} kilomètres par heure, et le risque maximal de précipitations dans les prochaines heures est estimé à ${w.rainProbabilityPct} pour cent. Pense donc à vérifier ta tenue avant de sortir, et n'hésite pas à me redemander la météo d'une autre ville si besoin !`;
      break;
    }
    case 'tv': {
      const s = apiRes.data.topShow;
      rawTextWall = `Voici les informations disponibles sur la série télévisée « ${s.name} ». Elle appartient aux genres suivants : ${s.genres.join(', ') || 'non précisés'}. Sa note moyenne attribuée par les spectateurs sur la base TVMaze est de ${s.rating ? `${s.rating} sur 10` : 'non renseignée'}. Statut actuel de diffusion : ${s.status || 'inconnu'}. Résumé complet : ${s.summary} Si tu souhaites découvrir d'autres séries similaires ou consulter d'autres résultats de recherche, écris-moi simplement le titre d'une autre série dans la zone de texte ci-dessous.`;
      break;
    }
    case 'pokemon': {
      const pk = apiRes.data;
      rawTextWall = `Le Pokémon numéro ${pk.id} s'appelle ${pk.frenchName} (nom international : ${pk.name}). Il possède le type ${pk.types.join(' et ')}. Voici le détail complet de ses statistiques de base issues du Pokédex : Points de Vie (PV) égaux à ${pk.stats.hp}, statistique d'Attaque égale à ${pk.stats.attack}, statistique de Défense égale à ${pk.stats.defense}, et statistique de Vitesse égale à ${pk.stats.speed}, ce qui représente un total cumulé de ${pk.stats.total} points sur ces quatre caractéristiques principales. Tu peux taper le nom d'un autre Pokémon si tu veux comparer leurs performances.`;
      break;
    }
    case 'nutrition': {
      const pr = apiRes.data.topProduct;
      rawTextWall = `D'après la base de données alimentaire Open Food Facts, le produit « ${pr.name} » commercialisé par la marque ${pr.brand} obtient un Nutri-Score de niveau ${pr.nutriScore}. Pour une portion de référence de 100 grammes, son apport énergétique est estimé à ${pr.caloriesKcal ?? 'inconnu'} kilocalories, dont ${pr.sugarsG ?? 'inconnu'} grammes de sucres. Pour comparer ce produit avec une alternative mieux notée ou scanner un autre aliment de ton quotidien, tape son nom dans le champ de message.`;
      break;
    }
  }

  const built = buildValidatedA2UIPayload({
    block: {
      id: 'demo-a2ui',
      type: 'a2ui',
      dataSource: 'auto',
      components: {
        card: true,
        carousel: provider === 'tv' || provider === 'nutrition',
        gauge: true,
        actionButtons: true,
      },
      customTitle: '',
      customSubtitle: '',
      customDescription: '',
      customBadge: '',
      customGaugeLabel: '',
      customGaugeValue: 80,
      customButtons: [],
    },
    apiData: apiRes.data,
    llmText: null,
    studentName: 'Classe de 3ème',
  });

  res.json({
    provider,
    query: apiRes.query,
    source: apiRes.source,
    latencyMs: apiRes.latencyMs,
    rawTextWall,
    a2ui: built.payload,
    a2uiValidated: built.validated,
  });
});
