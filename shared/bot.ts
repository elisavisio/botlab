import { z } from 'zod';
import { A2UIPayloadSchema } from './a2ui.js';

/**
 * Les 4 API publiques sans clé proxifiées par BotLab.
 */
export const ApiProviderSchema = z.enum(['weather', 'tv', 'pokemon', 'nutrition']);
export type ApiProvider = z.infer<typeof ApiProviderSchema>;

export const API_PROVIDER_META: Record<
  ApiProvider,
  {
    label: string;
    shortLabel: string;
    serviceName: string;
    exampleQuery: string;
    defaultParam: string;
    description: string;
  }
> = {
  weather: {
    label: 'Météo (Open-Meteo)',
    shortLabel: 'Météo',
    serviceName: 'Open-Meteo',
    exampleQuery: 'Quel temps fait-il à Brest ?',
    defaultParam: 'Brest',
    description: 'Température, vent, météo en direct et risque de pluie.',
  },
  tv: {
    label: 'Séries TV (TVMaze)',
    shortLabel: 'Séries TV',
    serviceName: 'TVMaze',
    exampleQuery: 'Parle-moi de la série Stranger Things',
    defaultParam: 'Stranger Things',
    description: 'Affiche, note moyenne, genres et résumé des séries.',
  },
  pokemon: {
    label: 'Pokémon (PokéAPI)',
    shortLabel: 'Pokémon',
    serviceName: 'PokéAPI',
    exampleQuery: 'Donne-moi les stats de Pikachu',
    defaultParam: 'Pikachu',
    description: 'Image officielle, types, PV, attaque, défense et vitesse.',
  },
  nutrition: {
    label: 'Nutrition (Open Food Facts)',
    shortLabel: 'Nutrition',
    serviceName: 'Open Food Facts',
    exampleQuery: 'Quel est le Nutri-Score du Nutella ?',
    defaultParam: 'Nutella',
    description: 'Photo produit, Nutri-Score, calories et sucres pour 100g.',
  },
};

/**
 * Validation stricte d'URL média (HTTPS uniquement ou vide en cours d'édition).
 */
export function isSafeHttpsUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

const SafeMediaUrlSchema = z
  .string()
  .max(600)
  .default('')
  .refine((v) => isSafeHttpsUrl(v), {
    message: 'Seules les URL HTTPS sécurisées sont autorisées.',
  });

/**
 * Les types de blocs du Studio visuel BotLab (simplifiés et pédagogiques).
 */
export const BlockTypeSchema = z.enum([
  'input',
  'decision',
  'api',
  'llm',
  'text',
  'image',
  'video',
  'a2ui',
]);
export type BlockType = z.infer<typeof BlockTypeSchema>;

/**
 * Configuration d'un bloc simple (non-routeur) placé dans le flux principal ou dans une branche.
 */
export const ApiBlockSchema = z.object({
  id: z.string().min(1),
  type: z.literal('api'),
  provider: ApiProviderSchema,
  fallbackParam: z.string().max(80).default(''),
});

export const LlmBlockSchema = z.object({
  id: z.string().min(1),
  type: z.literal('llm'),
  persona: z.string().min(1).max(160),
  thinkingLevel: z.enum(['minimal', 'low']).default('minimal'),
});

export const TextBlockSchema = z.object({
  id: z.string().min(1),
  type: z.literal('text'),
  mode: z.enum(['static', 'generated']).default('static'),
  template: z.string().max(500).default(''),
  suggestions: z.array(z.string().trim().min(1).max(80)).max(4).default([]),
  /** Quand exécuter ce bloc s'il est placé avant un Routeur : auto (défaut) = 1er message uniquement si routeur présent */
  trigger: z.enum(['auto', 'first_turn', 'always']).optional(),
});

export const ImageBlockSchema = z.object({
  id: z.string().min(1),
  type: z.literal('image'),
  url: SafeMediaUrlSchema,
  caption: z.string().max(240).default(''),
  suggestions: z.array(z.string().trim().min(1).max(80)).max(4).default([]),
});

export const VideoBlockSchema = z.object({
  id: z.string().min(1),
  type: z.literal('video'),
  url: SafeMediaUrlSchema,
  caption: z.string().max(240).default(''),
  suggestions: z.array(z.string().trim().min(1).max(80)).max(4).default([]),
});

export const A2UIButtonDraftSchema = z.object({
  label: z.string().min(1).max(48),
  payload: z.string().min(1).max(140),
});

export const A2UIBlockSchema = z.object({
  id: z.string().min(1),
  type: z.literal('a2ui'),
  dataSource: z.enum(['auto', 'custom']).default('auto'),
  components: z.object({
    card: z.boolean().default(true),
    carousel: z.boolean().default(false),
    gauge: z.boolean().default(false),
    actionButtons: z.boolean().default(true),
  }),
  /** Champs visuels simples pour la personnalisation (ex: Mission 1 sans API) */
  customTitle: z.string().max(100).default('Bienvenue sur mon Bot !'),
  customSubtitle: z.string().max(140).default('Ton assistant intelligent créé à l’atelier BotLab'),
  customDescription: z.string().max(300).default('Choisis une action ci-dessous ou pose-moi directement une question.'),
  customBadge: z.string().max(40).default('Interactif'),
  customGaugeLabel: z.string().max(60).default('Niveau d’énergie du bot'),
  customGaugeValue: z.number().min(0).max(100).default(92),
  customButtons: z.array(A2UIButtonDraftSchema).max(4).default([
    { label: 'Météo à Brest', payload: 'Il pleut à Brest ?' },
    { label: 'Stats de Pikachu', payload: 'Montre-moi Pikachu' },
  ]),
});

export const LeafBlockSchema = z.discriminatedUnion('type', [
  ApiBlockSchema,
  LlmBlockSchema,
  TextBlockSchema,
  ImageBlockSchema,
  VideoBlockSchema,
  A2UIBlockSchema,
]);
export type LeafBlock = z.infer<typeof LeafBlockSchema>;

/**
 * Branche d'un bloc Aiguillage (Règles programmatiques ou Modèle de décision IA).
 */
export const DecisionBranchSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1).max(40),
  description: z.string().min(1).max(160),
  /** Mots-clés exacts utilisés en mode Branches programmatiques (règles) */
  keywords: z.array(z.string().trim().min(1).max(60)).max(8).optional(),
  blocks: z.array(LeafBlockSchema).max(6).default([]),
});
export type DecisionBranch = z.infer<typeof DecisionBranchSchema>;

/**
 * Bloc Aiguillage : basculable en 1 clic entre « Règles programmatiques » (mots-clés)
 * et « Modèle de décision IA » (gemini-decision-1 avec seuil de confiance).
 */
export const DecisionBlockSchema = z.object({
  id: z.string().min(1),
  type: z.literal('decision'),
  /** 'rules' = branches programmatiques (mots-clés exacts), 'ai' = modèle de décision gemini-decision-1 (défaut) */
  mode: z.enum(['rules', 'ai']).optional(),
  confidenceThreshold: z.number().min(0.5).max(0.95).default(0.75),
  branches: z.array(DecisionBranchSchema).min(2).max(4),
  uncertainMessage: z
    .string()
    .min(1)
    .max(240)
    .default(
      'Je ne suis pas assez sûr de ta demande. Peux-tu préciser ce que tu cherches ?',
    ),
});
export type DecisionBlock = z.infer<typeof DecisionBlockSchema>;

/**
 * Bloc point d'entrée Utilisateur.
 */
export const InputBlockSchema = z.object({
  id: z.string().min(1),
  type: z.literal('input'),
  welcomePrompt: z.string().max(160).default('Pose une question au bot pour le tester !'),
  sampleMessages: z.array(z.string().max(120)).max(4).default([
    'Bonjour !',
    'Il pleut à Brest ?',
  ]),
});
export type InputBlock = z.infer<typeof InputBlockSchema>;

/**
 * Définition complète d'un bot conçu dans le Studio BotLab.
 * Structure volontairement claire et arborescente :
 * Entrée -> blocs racine (linéaires) -> éventuel Aiguillage (Règles ou Modèle de décision) avec ses branches + « Pas sûr ».
 */
export const BotFlowSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1).max(60),
  author: z.string().max(40).default('Élève'),
  input: InputBlockSchema,
  /** Blocs simples exécutés directement si aucun routeur n'est présent (ou avant le routeur) */
  rootBlocks: z.array(LeafBlockSchema).max(6).default([]),
  /** Bloc aiguillage optionnel (règles programmatiques ou gemini-decision-1) avec 2 à 4 branches + voie incertaine */
  decision: DecisionBlockSchema.nullable().default(null),
});
export type BotFlow = z.infer<typeof BotFlowSchema>;

/**
 * Résultat d'une décision (règles programmatiques ou gemini-decision-1 / fallback local).
 */
export const DecisionProbabilitySchema = z.object({
  branchId: z.string(),
  branchName: z.string(),
  probability: z.number().min(0).max(1),
});

export const DecisionTraceSchema = z.object({
  model: z.string(),
  mode: z.enum(['live', 'demo_fallback', 'rules']),
  latencyMs: z.number(),
  inputTokens: z.number(),
  outputTokens: z.literal(0),
  threshold: z.number(),
  topBranchId: z.string(),
  topBranchName: z.string(),
  confidence: z.number(),
  isUncertain: z.boolean(),
  probabilities: z.array(DecisionProbabilitySchema),
});
export type DecisionTrace = z.infer<typeof DecisionTraceSchema>;

export const ApiTraceSchema = z.object({
  blockId: z.string(),
  provider: ApiProviderSchema,
  query: z.string(),
  source: z.enum(['live', 'cache', 'fallback']),
  latencyMs: z.number(),
  rawData: z.unknown(),
});
export type ApiTrace = z.infer<typeof ApiTraceSchema>;

export const LlmTraceSchema = z.object({
  blockId: z.string(),
  model: z.string(),
  mode: z.enum(['live', 'demo_fallback']),
  persona: z.string(),
  thinkingLevel: z.enum(['minimal', 'low']),
  latencyMs: z.number(),
  inputTokens: z.number(),
  outputTokens: z.number(),
  generatedText: z.string(),
});
export type LlmTrace = z.infer<typeof LlmTraceSchema>;

export const TraceStepSchema = z.object({
  blockId: z.string(),
  blockType: BlockTypeSchema,
  label: z.string(),
  status: z.enum(['ok', 'uncertain', 'fallback', 'skipped']),
  latencyMs: z.number(),
  detail: z.string().optional(),
});
export type TraceStep = z.infer<typeof TraceStepSchema>;

export const ArchitectureMetricsSchema = z.object({
  totalLatencyMs: z.number(),
  totalInputTokens: z.number(),
  totalOutputTokens: z.number(),
  decisionOutputTokens: z.number(),
  estimatedCostPer10kUsersEur: z.number(),
  llmOnlyCostPer10kUsersEur: z.number(),
  usedDemoFallback: z.boolean(),
});
export type ArchitectureMetrics = z.infer<typeof ArchitectureMetricsSchema>;

/**
 * Réponse complète retournée par POST /api/bot/execute.
 */
export const BotExecutionResultSchema = z.object({
  replyText: z.string().optional(),
  replySuggestions: z.array(z.string()).optional(),
  replyMessages: z
    .array(
      z.object({
        text: z.string(),
        imageUrl: z.string().optional(),
        videoUrl: z.string().optional(),
        suggestions: z.array(z.string()).optional(),
      }),
    )
    .optional(),
  conversationStage: z.enum(['welcome', 'active']).optional(),
  a2ui: A2UIPayloadSchema.nullable(),
  a2uiValidated: z.boolean(),
  traversedBlockIds: z.array(z.string()),
  selectedBranchId: z.string().nullable(),
  steps: z.array(TraceStepSchema),
  decisionTrace: DecisionTraceSchema.nullable(),
  apiTrace: ApiTraceSchema.nullable(),
  llmTrace: LlmTraceSchema.nullable(),
  metrics: ArchitectureMetricsSchema,
});
export type BotExecutionResult = z.infer<typeof BotExecutionResultSchema>;

/**
 * Score d'Architecte Solution (4 critères en étoiles 1..5).
 */
export interface ArchitectScore {
  ux: number;
  reliability: number;
  sobriety: number;
  creativity: number;
  totalStars: number;
  maxStars: number;
  badges: string[];
  tips: string[];
}

/**
 * Calcule le score d'Architecte Solution à partir de la structure du bot.
 */
export function computeArchitectScore(flow: BotFlow): ArchitectScore {
  const allBlocks: LeafBlock[] = [
    ...flow.rootBlocks,
    ...(flow.decision ? flow.decision.branches.flatMap((b) => b.blocks) : []),
  ];

  const hasDecision = flow.decision !== null;
  const isAiDecision = hasDecision && (flow.decision?.mode ?? 'ai') === 'ai';
  const branchCount = flow.decision?.branches.length ?? 0;
  const apiProviders = new Set(
    allBlocks.filter((b) => b.type === 'api').map((b) => b.provider),
  );
  const a2uiBlocks = allBlocks.filter((b) => b.type === 'a2ui');
  const llmBlocks = allBlocks.filter((b) => b.type === 'llm');
  const hasMedia = allBlocks.some((b) => b.type === 'image' || b.type === 'video');

  const hasA2UI = a2uiBlocks.length > 0;
  const hasRichA2UI = a2uiBlocks.some(
    (b) =>
      Number(b.components.card) +
        Number(b.components.carousel) +
        Number(b.components.gauge) +
        Number(b.components.actionButtons) >=
      2,
  );
  const hasActionButtons = a2uiBlocks.some((b) => b.components.actionButtons);

  // 1. UX (A2UI, média enrichi, boutons cliquables, variété)
  let ux = 1;
  if (hasA2UI) ux += 2;
  else if (hasMedia) ux += 1;
  if (hasRichA2UI) ux += 1;
  if (hasActionButtons) ux += 1;

  // 2. Fiabilité (Routeur calibré + gestion du doute + vraies API)
  let reliability = 1;
  if (hasDecision) reliability += 1;
  if (
    flow.decision &&
    isAiDecision &&
    flow.decision.confidenceThreshold >= 0.65 &&
    flow.decision.confidenceThreshold <= 0.9 &&
    flow.decision.uncertainMessage.trim().length > 10
  ) {
    reliability += 1;
  }
  if (apiProviders.size >= 1) reliability += 1;
  if (apiProviders.size >= 2) reliability += 1;

  // 3. Sobriété (utilise Règles ou Decision 1 au lieu de tout envoyer au LLM, thinking minimal)
  let sobriety = 2;
  if (hasDecision) sobriety += 2; // 0 token de sortie sur le routage !
  if (llmBlocks.length === 0 || llmBlocks.every((b) => b.thinkingLevel === 'minimal')) {
    sobriety += 1;
  }

  // 4. Créativité (plusieurs branches, API variées, média, ton LLM personnalisé)
  let creativity = 1;
  if (branchCount >= 2) creativity += 1;
  if (apiProviders.size >= 2 || hasMedia) creativity += 1;
  if (llmBlocks.some((b) => b.persona.trim().length >= 8)) creativity += 1;
  if (hasRichA2UI && branchCount >= 3) creativity += 1;

  ux = Math.min(5, ux);
  reliability = Math.min(5, reliability);
  sobriety = Math.min(5, sobriety);
  creativity = Math.min(5, creativity);

  const badges: string[] = [];
  if (isAiDecision) badges.push('Aiguillage IA sobre');
  else if (hasDecision) badges.push('Règles instantanées');
  if (hasMedia) badges.push('Média (Image/Vidéo)');
  if (apiProviders.size >= 2) badges.push('Multi-API connecté');
  if (hasRichA2UI) badges.push('Interface standardisée');
  if (llmBlocks.length > 0) badges.push('Voix personnalisée');

  const tips: string[] = [];
  if (!hasDecision) {
    tips.push('Ajoute un Modèle de décision pour orienter vite, économiser de l’énergie et gérer les demandes floues.');
  }
  if (apiProviders.size < 2) {
    tips.push('Connecte au moins 2 API réelles (ex. Météo + Pokémon ou Séries) pour un agent polyvalent.');
  }
  if (!hasRichA2UI) {
    tips.push('Assemble au moins 2 composants d’interface (ex. Carte + Jauge + Boutons) pour remplacer les murs de texte.');
  }
  if (tips.length === 0) {
    tips.push('Bravo ! Ton architecture combine sobriété, fiabilité et interface standardisée.');
  }

  return {
    ux,
    reliability,
    sobriety,
    creativity,
    totalStars: ux + reliability + sobriety + creativity,
    maxStars: 20,
    badges,
    tips,
  };
}

/**
 * Entrée du tableau partagé de la classe (« Partager au tableau »).
 */
export const SharedBoardEntrySchema = z.object({
  id: z.string(),
  author: z.string().min(1).max(40),
  botName: z.string().min(1).max(60),
  sharedAt: z.string(),
  flow: BotFlowSchema,
});
export type SharedBoardEntry = z.infer<typeof SharedBoardEntrySchema>;
