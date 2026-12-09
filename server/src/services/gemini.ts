import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import type { ApiProvider, DecisionTrace } from '../../../shared/bot.js';
import { config, hasGeminiKey, MODELS } from '../config.js';
import type { ExternalApiData } from './externalApis.js';

let cachedClient: GoogleGenAI | null = null;

function getGenAIClient(): GoogleGenAI | null {
  if (!hasGeminiKey()) return null;
  if (!cachedClient) {
    cachedClient = new GoogleGenAI({ apiKey: config.geminiApiKey });
  }
  return cachedClient;
}

export interface RouteBranchInput {
  id: string;
  name: string;
  description: string;
}

/**
 * Normalise un texte français (sans accents, minuscules, ponctuation nettoyée)
 * pour le moteur de fallback local calibré.
 */
function normalizeFr(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s'-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function estimateTokens(text: string): number {
  return Math.max(8, Math.ceil(text.trim().length / 3.8));
}

/**
 * Mots-clés sémantiques de référence par grand domaine (pour le fallback local).
 */
const DOMAIN_LEXICONS: Array<{ triggers: string[]; keywords: string[] }> = [
  {
    triggers: ['meteo', 'temps', 'climat', 'pluie', 'ville'],
    keywords: [
      'meteo', 'pluie', 'pleut', 'soleil', 'vent', 'temperature', 'degre', 'degres',
      'chaud', 'froid', 'orage', 'neige', 'nuage', 'temps', 'parapluie', 'brest',
      'paris', 'lyon', 'marseille', 'lille', 'toulouse', 'nantes', 'bordeaux', 'nice',
      'rennes', 'strasbourg', 'londres', 'tokyo', 'new york',
    ],
  },
  {
    triggers: ['serie', 'series', 'tv', 'film', 'cine', 'netflix', 'cinema'],
    keywords: [
      'serie', 'series', 'film', 'films', 'episode', 'saison', 'netflix', 'tv',
      'acteur', 'actrice', 'stranger', 'things', 'wednesday', 'mercredi', 'squid',
      'one piece', 'breaking bad', 'mandalorian', 'arcane', 'lupin', 'regarder',
      'note', 'affiche', 'resume', 'streaming', 'cinema',
    ],
  },
  {
    triggers: ['pokemon', 'poke', 'pokedex', 'combat', 'dresseur'],
    keywords: [
      'pokemon', 'pokedex', 'pikachu', 'dracaufeu', 'charizard', 'salameche',
      'bulbizarre', 'carapuce', 'evoli', 'ronflex', 'ectoplasma', 'mewtwo', 'mew',
      'lucario', 'amphinobi', 'rayquaza', 'gardevoir', 'tortank', 'florizarre',
      'rondoudou', 'miaouss', 'psykokwak', 'leviator', 'dracolosse', 'stats',
      'attaque', 'defense', 'vitesse', 'pv', 'type', 'dresseur',
    ],
  },
  {
    triggers: ['nutrition', 'aliment', 'produit', 'bouffe', 'manger', 'nutri', 'sante'],
    keywords: [
      'nutriscore', 'nutri-score', 'nutri', 'score', 'calorie', 'calories', 'sucre',
      'sucres', 'nutrition', 'aliment', 'produit', 'manger', 'nutella', 'coca',
      'chips', 'chocolat', 'biscuit', 'prince', 'oreo', 'yaourt', 'cereales',
      'pates', 'pizza', 'burger', 'banane', 'pomme', 'kinder', 'haribo', 'sante',
    ],
  },
  {
    triggers: ['bonjour', 'salut', 'accueil', 'aide', 'info'],
    keywords: ['bonjour', 'salut', 'hello', 'coucou', 'bonsoir', 'aide', 'presentation', 'qui es-tu'],
  },
  {
    triggers: ['hors-sujet', 'hors sujet', 'autre', 'inconnu', 'divers'],
    keywords: ['blague', 'licorne', 'devoir', 'maths', 'football', 'foot', 'musique', 'rien'],
  },
];

/**
 * Moteur local calibré simulant fidèlement gemini-decision-1
 * lorsque GEMINI_API_KEY est absente ou indisponible.
 */
function simulateDecisionModel(
  userMessage: string,
  branches: RouteBranchInput[],
  threshold: number,
): DecisionTrace {
  const started = Date.now();
  const normMsg = normalizeFr(userMessage);
  const msgWords = new Set(normMsg.split(' ').filter((w) => w.length >= 2));

  // Calcule un score brut (logit) pour chaque branche
  const rawScores = branches.map((branch) => {
    const branchText = normalizeFr(`${branch.name} ${branch.description}`);
    const branchWords = branchText.split(' ').filter((w) => w.length >= 3);

    let score = 0;

    // 1. Recouvrement lexical direct avec le nom/description de la branche
    for (const bw of branchWords) {
      if (msgWords.has(bw)) {
        score += 2.2;
      } else if (bw.length >= 4 && normMsg.includes(bw)) {
        score += 1.6;
      }
    }

    // 2. Recouvrement sémantique avec le lexique de domaine correspondant à la branche
    for (const domain of DOMAIN_LEXICONS) {
      const branchMatchesDomain = domain.triggers.some((t) => branchText.includes(t));
      if (!branchMatchesDomain) continue;

      for (const kw of domain.keywords) {
        if (kw.includes(' ')) {
          if (normMsg.includes(kw)) score += 3.2;
        } else if (msgWords.has(kw)) {
          score += 2.6;
        } else if (kw.length >= 5 && normMsg.includes(kw)) {
          score += 1.8;
        }
      }
    }

    return { branch, score };
  });

  const maxRaw = Math.max(...rawScores.map((r) => r.score));

  // Si aucun signal clair n'a été détecté (phrase ambiguë type "Ça va ?" ou hors-sujet)
  let probabilities: Array<{ branchId: string; branchName: string; probability: number }>;
  if (maxRaw < 1.2) {
    // Vérifie si une branche explicite "Hors-sujet" existe et si le message n'est pas ultra-flou
    const horsSujetIdx = branches.findIndex((b) => {
      const t = normalizeFr(`${b.name} ${b.description}`);
      return t.includes('hors-sujet') || t.includes('hors sujet') || t.includes('autre');
    });

    const isSuperAmbiguous =
      normMsg.length <= 16 ||
      ['ca va', 'salut', 'bonjour', 'coucou', 'hello', 'quoi', 'test', 'blabla', 'hein', 'ok'].some(
        (v) => normMsg === v || normMsg.startsWith(`${v} `),
      );

    if (horsSujetIdx >= 0 && !isSuperAmbiguous) {
      const hsProb = 0.84;
      const rem = (1 - hsProb) / Math.max(1, branches.length - 1);
      probabilities = branches.map((b, i) => ({
        branchId: b.id,
        branchName: b.name,
        probability: Number((i === horsSujetIdx ? hsProb : rem).toFixed(4)),
      }));
    } else {
      // Distribution volontairement étalée (confiance faible -> déclenche la branche "Pas sûr")
      const base = 1 / branches.length;
      const jitter = Math.min(0.08, base * 0.22);
      probabilities = branches.map((b, idx) => ({
        branchId: b.id,
        branchName: b.name,
        probability: Number((idx === 0 ? base + jitter : base - jitter / Math.max(1, branches.length - 1)).toFixed(4)),
      }));
    }
  } else {
    // Softmax calibré avec température pour des probabilités réalistes
    const temp = 1.05;
    const exps = rawScores.map((r) => Math.exp((r.score - maxRaw) / temp));
    const sumExp = exps.reduce((a, b) => a + b, 0);
    probabilities = rawScores.map((r, i) => ({
      branchId: r.branch.id,
      branchName: r.branch.name,
      probability: Number((exps[i] / sumExp).toFixed(4)),
    }));
  }

  // Normalise la somme exactement à 1
  const totalP = probabilities.reduce((acc, p) => acc + p.probability, 0);
  if (totalP > 0) {
    probabilities = probabilities.map((p) => ({
      ...p,
      probability: Number((p.probability / totalP).toFixed(4)),
    }));
  }

  const sorted = [...probabilities].sort((a, b) => b.probability - a.probability);
  const top = sorted[0];
  const promptText = `${userMessage} ${branches.map((b) => `${b.name}: ${b.description}`).join(' ')}`;

  return {
    model: MODELS.decision,
    mode: 'demo_fallback',
    latencyMs: Math.max(42, Date.now() - started + 55),
    inputTokens: estimateTokens(promptText),
    outputTokens: 0,
    threshold,
    topBranchId: top.branchId,
    topBranchName: top.branchName,
    confidence: top.probability,
    isUncertain: top.probability < threshold,
    probabilities,
  };
}

/**
 * Appelle la Gemini Decisions API (`gemini-decision-1`) avec une question `choice`
 * pour obtenir des probabilités calibrées en 0 token de sortie.
 * Bascule automatiquement en mode démo locale si aucune clé API ou erreur/quota.
 */
export async function routeWithDecisionModel(
  userMessage: string,
  branches: RouteBranchInput[],
  threshold: number,
): Promise<DecisionTrace> {
  const client = getGenAIClient();
  if (!client || branches.length < 2) {
    return simulateDecisionModel(userMessage, branches, threshold);
  }

  const started = Date.now();
  try {
    const criteria: Record<string, string> = {};
    for (const branch of branches) {
      criteria[branch.id] = `${branch.name} — ${branch.description}`;
    }

    const response = await client.decisions.create({
      model: MODELS.decision,
      api_version: 'v1beta',
      input: userMessage,
      questions: {
        route: {
          type: 'choice',
          instructions:
            'Choisis la branche qui correspond le mieux au message de l’utilisateur. Si le message est ambigu ou ne correspond clairement à aucune branche, répartis les probabilités pour refléter ton incertitude.',
          criteria,
        },
      },
    });

    const answer = response.answers?.route;
    if (!answer || answer.type !== 'choice') {
      throw new Error('Réponse Decisions API inattendue (answer.type !== choice).');
    }

    const probabilities = branches.map((b) => ({
      branchId: b.id,
      branchName: b.name,
      probability: Number((answer.probabilities?.[b.id] ?? 0).toFixed(4)),
    }));

    const topBranch =
      branches.find((b) => b.id === answer.choice) ?? branches[0];
    const confidence = Number(
      (answer.confidence ?? answer.probabilities?.[topBranch.id] ?? 0).toFixed(4),
    );
    const usage = response.usage as {
      total_input_tokens?: number;
      initial_input_tokens?: number;
    } | undefined;
    const inputTokens =
      usage?.total_input_tokens ??
      usage?.initial_input_tokens ??
      estimateTokens(userMessage + JSON.stringify(criteria));

    return {
      model: MODELS.decision,
      mode: 'live',
      latencyMs: Date.now() - started,
      inputTokens,
      outputTokens: 0, // Toujours 0 avec Gemini Decision 1 !
      threshold,
      topBranchId: topBranch.id,
      topBranchName: topBranch.name,
      confidence,
      isUncertain: confidence < threshold,
      probabilities,
    };
  } catch (err) {
    console.warn('[BotLab] Fallback local sur gemini-decision-1 :', err instanceof Error ? err.message : err);
    return simulateDecisionModel(userMessage, branches, threshold);
  }
}

/**
 * Extraction heuristique française fiable du paramètre d'API (ville, série, Pokémon, aliment).
 */
function extractQueryLocally(
  message: string,
  provider: ApiProvider,
  fallbackParam: string,
): string {
  const trimmed = message.trim();

  if (provider === 'weather') {
    const cityPatterns = [
      /(?:a|à|pour|sur|dans|de|d')\s+([A-Za-zÀ-ÖØ-öø-ÿ][A-Za-zÀ-ÖØ-öø-ÿ\s'-]{1,28}?)(?:\?|$|\.|!|,|\s+(?:aujourd|demain|maintenant|ce\s+soir))/i,
      /meteo\s+(?:de\s+|a\s+|à\s+)?([A-Za-zÀ-ÖØ-öø-ÿ][A-Za-zÀ-ÖØ-öø-ÿ\s'-]{1,28}?)(?:\?|$|\.|!|,)/i,
    ];
    for (const rx of cityPatterns) {
      const m = trimmed.match(rx);
      if (m?.[1]) {
        const candidate = m[1].trim().replace(/^(la|le|les)\s+/i, '');
        if (candidate.length >= 2) return candidate;
      }
    }
    const knownCities = [
      'Brest', 'Paris', 'Lyon', 'Marseille', 'Lille', 'Toulouse', 'Nantes',
      'Bordeaux', 'Nice', 'Rennes', 'Strasbourg', 'Montpellier', 'Londres', 'Tokyo', 'New York',
    ];
    const norm = normalizeFr(trimmed);
    for (const c of knownCities) {
      if (norm.includes(normalizeFr(c))) return c;
    }
    return fallbackParam || 'Brest';
  }

  if (provider === 'pokemon') {
    const knownPokemon = [
      'Pikachu', 'Dracaufeu', 'Charizard', 'Salamèche', 'Bulbizarre', 'Carapuce',
      'Évoli', 'Ronflex', 'Ectoplasma', 'Mewtwo', 'Mew', 'Lucario', 'Amphinobi',
      'Rayquaza', 'Gardevoir', 'Carchacrok', 'Tortank', 'Florizarre', 'Rondoudou',
      'Miaouss', 'Psykokwak', 'Léviator', 'Dracolosse', 'Noctali', 'Mentali',
    ];
    const norm = normalizeFr(trimmed);
    for (const p of knownPokemon) {
      if (norm.includes(normalizeFr(p))) return p;
    }
    const rx = /(?:pokemon|stats?\s+de|fiche\s+de|sur|montre-moi|montre\s+moi|parle-moi\s+de)\s+([A-Za-zÀ-ÖØ-öø-ÿ0-9-]{3,24})/i;
    const m = trimmed.match(rx);
    if (m?.[1] && !['un', 'une', 'le', 'la', 'des', 'mon', 'ton'].includes(normalizeFr(m[1]))) {
      return m[1].trim();
    }
    return fallbackParam || 'Pikachu';
  }

  if (provider === 'tv') {
    const rx = /(?:serie|série|film|sur|de|voir|note\s+de|parle-moi\s+de|infos?\s+sur|cherche)\s+(?:la\s+s[eé]rie\s+)?[«"']?([A-Za-zÀ-ÖØ-öø-ÿ0-9\s:'-]{2,40})[»"']?(?:\?|$|\.|!)/i;
    const m = trimmed.match(rx);
    if (m?.[1]) {
      const cleaned = m[1]
        .replace(/^(la\s+s[eé]rie|le\s+film|de\s+la\s+s[eé]rie)\s+/i, '')
        .trim();
      if (cleaned.length >= 2) return cleaned;
    }
    return fallbackParam || 'Stranger Things';
  }

  // nutrition
  const rx = /(?:nutri[- ]?score|calories?|sucres?|nutrition|scanner?|analyse[r]?|infos?\s+sur|produit)\s+(?:du|de\s+la|de\s+l'|des|d'|de|sur|le|la|les)?\s*([A-Za-zÀ-ÖØ-öø-ÿ0-9\s'-]{2,36}?)(?:\?|$|\.|!)/i;
  const m = trimmed.match(rx);
  if (m?.[1]) {
    const cleaned = m[1].trim();
    if (cleaned.length >= 2) return cleaned;
  }
  return fallbackParam || 'Nutella';
}

/**
 * Extrait le paramètre cible pour une API (ville, série, Pokémon ou produit alimentaire).
 * Utilise gemini-3.5-flash-lite (thinking minimal) si disponible, sinon extracteur local.
 */
export async function extractApiParameter(
  userMessage: string,
  provider: ApiProvider,
  fallbackParam: string,
): Promise<{ query: string; inputTokens: number; outputTokens: number; mode: 'live' | 'demo_fallback' }> {
  const client = getGenAIClient();
  if (!client) {
    return {
      query: extractQueryLocally(userMessage, provider, fallbackParam),
      inputTokens: 0,
      outputTokens: 0,
      mode: 'demo_fallback',
    };
  }

  const labelByProvider: Record<ApiProvider, string> = {
    weather: 'le nom de la ville',
    tv: 'le titre de la série TV',
    pokemon: 'le nom du Pokémon',
    nutrition: 'le nom du produit alimentaire ou de la marque',
  };

  try {
    const prompt = `Extrais uniquement ${labelByProvider[provider]} depuis ce message d'élève : "${userMessage}". Réponds par un objet JSON strict {"query": "..."} sans autre texte. Si absent, utilise "${fallbackParam || 'Brest'}".`;
    const resp = await client.models.generateContent({
      model: MODELS.llm,
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
      },
    });
    const text = resp.text?.trim() || '';
    const parsed = JSON.parse(text) as { query?: string };
    const extracted = parsed.query?.trim();
    return {
      query: extracted && extracted.length >= 2 ? extracted : extractQueryLocally(userMessage, provider, fallbackParam),
      inputTokens: resp.usageMetadata?.promptTokenCount ?? estimateTokens(prompt),
      outputTokens: resp.usageMetadata?.candidatesTokenCount ?? estimateTokens(text),
      mode: 'live',
    };
  } catch {
    return {
      query: extractQueryLocally(userMessage, provider, fallbackParam),
      inputTokens: 0,
      outputTokens: 0,
      mode: 'demo_fallback',
    };
  }
}

/**
 * Génère un commentaire court stylisé selon le rôle/ton choisi par l'élève.
 * Utilise gemini-3.5-flash-lite (thinking minimal ou low) ou un fallback local amusant.
 */
export async function generateStyledCommentary(params: {
  persona: string;
  userMessage: string;
  studentName: string;
  apiData: ExternalApiData | null;
  thinkingLevel: 'minimal' | 'low';
}): Promise<{
  text: string;
  latencyMs: number;
  inputTokens: number;
  outputTokens: number;
  mode: 'live' | 'demo_fallback';
}> {
  const started = Date.now();
  const client = getGenAIClient();

  const factSummary = params.apiData
    ? params.apiData.summaryText
    : 'Aucune API externe n’a été appelée avant ce bloc.';

  const prompt = [
    `Tu es un assistant IA pour un atelier de collégiens de 3ème en français.`,
    `Ton rôle / ton : "${params.persona}".`,
    `Prénom de l'élève : ${params.studentName || 'Élève'}.`,
    `Message utilisateur : "${params.userMessage}".`,
    `Faits vérifiés provenant de l'API : ${factSummary}`,
    `Consigne : rédige une réponse courte et vivante (2 phrases maximum, 240 caractères max), fidèle aux faits ci-dessus, sans inventer de chiffres et sans HTML/Markdown complexe.`,
  ].join('\n');

  if (client) {
    try {
      const resp = await client.models.generateContent({
        model: MODELS.llm,
        contents: prompt,
        config: {
          thinkingConfig: {
            thinkingLevel:
              params.thinkingLevel === 'low' ? ThinkingLevel.LOW : ThinkingLevel.MINIMAL,
          },
        },
      });
      const text = (resp.text || '').trim().slice(0, 420);
      if (text.length > 0) {
        return {
          text,
          latencyMs: Date.now() - started,
          inputTokens: resp.usageMetadata?.promptTokenCount ?? estimateTokens(prompt),
          outputTokens: resp.usageMetadata?.candidatesTokenCount ?? estimateTokens(text),
          mode: 'live',
        };
      }
    } catch (err) {
      console.warn('[BotLab] Fallback local sur gemini-3.5-flash-lite :', err instanceof Error ? err.message : err);
    }
  }

  // Fallback local stylisé selon le ton choisi par l'élève
  const p = normalizeFr(params.persona);
  let text = '';
  if (params.apiData) {
    switch (params.apiData.provider) {
      case 'weather': {
        const w = params.apiData;
        if (p.includes('coach') || p.includes('sport')) {
          text =
            w.rainProbabilityPct >= 50
              ? `Allez ${params.studentName}, ${w.temperatureC} °C à ${w.city} avec ${w.rainProbabilityPct} % de pluie : on enfile le coupe-vent et on ne lâche rien !`
              : `Conditions au top à ${w.city} (${w.temperatureC} °C, vent ${w.windKmh} km/h) : parfait pour aller courir dehors !`;
        } else if (p.includes('sarcast') || p.includes('taquin')) {
          text = `${w.temperatureC} °C et ${w.rainProbabilityPct} % de risque de pluie à ${w.city}… bref, garde ton parapluie à portée de main au lieu de compter sur la chance.`;
        } else {
          text = `Bulletin direct de ${w.city} : ${w.temperatureC} °C (${w.conditionLabel.toLowerCase()}) et ${w.rainProbabilityPct} % de risque de pluie.`;
        }
        break;
      }
      case 'tv': {
        const s = params.apiData.topShow;
        const note = s.rating ? `${s.rating}/10` : 'très suivie';
        if (p.includes('sarcast') || p.includes('critique') || p.includes('taquin')) {
          text = `« ${s.name} » affiche ${note} sur TVMaze. Pas mal pour une série que tu risques de binge-watcher au lieu de réviser ton brevet !`;
        } else {
          text = `Voici la fiche vérifiée de « ${s.name} » (${note}) : un mélange de ${s.genres.join(' et ') || 'fiction'} à découvrir ci-dessous.`;
        }
        break;
      }
      case 'pokemon': {
        const pk = params.apiData;
        if (p.includes('prof') || p.includes('dresseur') || p.includes('coach')) {
          text = `Super choix ! ${pk.frenchName} (${pk.types.join('/')}) brille surtout avec ${pk.stats.speed} en Vitesse et ${pk.stats.attack} en Attaque — un vrai atout dans ton équipe !`;
        } else {
          text = `${pk.frenchName} (#${pk.id}) est un Pokémon de type ${pk.types.join('/')} totalisant ${pk.stats.total} points sur ses 4 stats clés.`;
        }
        break;
      }
      case 'nutrition': {
        const pr = params.apiData.topProduct;
        if (p.includes('coach') || p.includes('sport')) {
          text =
            pr.nutriScore === 'A' || pr.nutriScore === 'B'
              ? `Feu vert pour ${pr.name} (Nutri-Score ${pr.nutriScore}) ! Un bon carburant équilibré pour tenir toute la journée.`
              : `${pr.name} décroche un Nutri-Score ${pr.nutriScore} (${pr.sugarsG ?? '?'} g de sucres/100g) : à savourer en petite dose pour le plaisir !`;
        } else {
          text = `Scan Open Food Facts terminé pour ${pr.name} : Nutri-Score ${pr.nutriScore} et ${pr.caloriesKcal ?? '?'} kcal pour 100 g.`;
        }
        break;
      }
    }
  } else {
    text = `Salut ${params.studentName} ! (${params.persona}) J’ai bien reçu « ${params.userMessage} ». Connecte une API pour que je puisse vérifier de vraies données en direct !`;
  }

  return {
    text,
    latencyMs: Math.max(95, Date.now() - started + 110),
    inputTokens: estimateTokens(prompt),
    outputTokens: estimateTokens(text),
    mode: 'demo_fallback',
  };
}
