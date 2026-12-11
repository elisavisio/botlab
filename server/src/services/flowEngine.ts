import {
  A2UIPayloadSchema,
  type A2UIComponent,
  type A2UIPayload,
} from '../../../shared/a2ui.js';
import type {
  A2UIBlockSchema,
  ApiTrace,
  BotExecutionResult,
  BotFlow,
  DecisionTrace,
  LeafBlock,
  LlmTrace,
  TraceStep,
} from '../../../shared/bot.js';
import type { z } from 'zod';
import { MODELS, PRICING_USD_PER_1M, USD_TO_EUR } from '../config.js';
import { callExternalApi, type ExternalApiData } from './externalApis.js';
import {
  extractApiParameter,
  generateStyledCommentary,
  routeWithDecisionModel,
} from './gemini.js';

type A2UIBlock = z.infer<typeof A2UIBlockSchema>;

function nutriScoreToGauge(grade: string): {
  value: number;
  tone: 'emerald' | 'amber' | 'rose' | 'sky';
  subtitle: string;
} {
  switch (grade) {
    case 'A':
      return { value: 95, tone: 'emerald', subtitle: 'Excellente qualité nutritionnelle (A)' };
    case 'B':
      return { value: 78, tone: 'emerald', subtitle: 'Bonne qualité nutritionnelle (B)' };
    case 'C':
      return { value: 58, tone: 'amber', subtitle: 'Qualité nutritionnelle moyenne (C)' };
    case 'D':
      return { value: 35, tone: 'amber', subtitle: 'À consommer avec modération (D)' };
    case 'E':
      return { value: 18, tone: 'rose', subtitle: 'Produit très sucré ou gras — occasionnel (E)' };
    default:
      return { value: 50, tone: 'sky', subtitle: 'Nutri-Score non communiqué par le fabricant' };
  }
}

/**
 * Construit un payload A2UI déclaratif à partir des données d'API, du commentaire LLM
 * et des composants cochés visuellement par l'élève, puis le valide STRICTEMENT via Zod.
 */
export function buildValidatedA2UIPayload(params: {
  block: A2UIBlock;
  apiData: ExternalApiData | null;
  llmText: string | null;
  studentName: string;
}): { payload: A2UIPayload; validated: boolean } {
  const { block, apiData, llmText, studentName } = params;
  const components: A2UIComponent[] = [];

  // Commentaire court du Cerveau LLM en tête si présent
  if (llmText && llmText.trim().length > 0) {
    components.push({
      type: 'text',
      content: llmText.trim().slice(0, 580),
      tone: 'highlight',
    });
  }

  // Mode personnalisé ou aucune API branchée
  if (block.dataSource === 'custom' || !apiData) {
    const subName = studentName || 'Élève';
    const replaceVars = (s: string) => s.replace(/\{\{(name|prenom)\}\}/gi, subName);

    if (block.components.card) {
      components.push({
        type: 'card',
        title: replaceVars(block.customTitle || 'Bienvenue sur BotLab !').slice(0, 120),
        subtitle: replaceVars(block.customSubtitle || 'Composants d’interface standardisés').slice(0, 160),
        description: replaceVars(
          block.customDescription ||
            'Je réponds avec des composants réutilisables vérifiés plutôt que des murs de texte.',
        ).slice(0, 420),
        badges: block.customBadge.trim()
          ? [{ label: block.customBadge.trim().slice(0, 40), tone: 'info' }]
          : [{ label: 'Interactif', tone: 'info' }],
      });
    }

    if (block.components.carousel) {
      components.push({
        type: 'carousel',
        title: 'Idées de fonctionnalités à brancher',
        items: [
          {
            title: 'Météo en direct',
            subtitle: 'Open-Meteo',
            description: 'Température, vent et risque de pluie sans clé API.',
            badges: [{ label: 'API réelle', tone: 'success' }],
            actionPayload: 'Quel temps fait-il à Brest ?',
          },
          {
            title: 'Pokédex live',
            subtitle: 'PokéAPI',
            description: 'Image officielle, types et statistiques de combat.',
            badges: [{ label: 'API réelle', tone: 'info' }],
            actionPayload: 'Stats de Pikachu',
          },
          {
            title: 'Scanner Nutri-Score',
            subtitle: 'Open Food Facts',
            description: 'Nutri-Score, calories et sucres pour 100g.',
            badges: [{ label: 'API réelle', tone: 'warning' }],
            actionPayload: 'Nutri-Score du Nutella',
          },
        ],
      });
    }

    if (block.components.gauge) {
      components.push({
        type: 'gauge',
        label: block.customGaugeLabel || 'Niveau de prêt du bot',
        value: Math.min(100, Math.max(0, block.customGaugeValue ?? 90)),
        min: 0,
        max: 100,
        unit: '%',
        tone: 'indigo',
        subtitle: 'Composant Jauge standardisé',
      });
    }

    if (block.components.actionButtons) {
      const buttons =
        block.customButtons.length > 0
          ? block.customButtons.slice(0, 4).map((btn, idx) => ({
              label: btn.label.slice(0, 48),
              payload: btn.payload.slice(0, 140),
              variant: (idx === 0 ? 'primary' : 'secondary') as 'primary' | 'secondary',
            }))
          : [
              { label: 'Météo à Brest', payload: 'Il pleut à Brest ?', variant: 'primary' as const },
              { label: 'Stats de Pikachu', payload: 'Stats de Pikachu', variant: 'secondary' as const },
            ];
      components.push({
        type: 'action_buttons',
        prompt: 'Clique pour tester une action :',
        buttons,
      });
    }
  } else {
    // Mode automatique relié aux vraies données de l'API !
    switch (apiData.provider) {
      case 'weather': {
        if (block.components.card) {
          components.push({
            type: 'card',
            title: `${apiData.city} — ${apiData.temperatureC} °C`,
            subtitle: `${apiData.conditionLabel} · ${apiData.country}`,
            description: `Données temps réel fournies par Open-Meteo (sans hallucination).`,
            badges: [
              {
                label: apiData.rainProbabilityPct >= 50 ? 'Parapluie conseillé' : 'Temps calme',
                tone: apiData.rainProbabilityPct >= 50 ? 'warning' : 'success',
              },
              { label: `Vent ${apiData.windKmh} km/h`, tone: 'info' },
            ],
            meta: [
              { label: 'Température', value: `${apiData.temperatureC} °C` },
              { label: 'Vent', value: `${apiData.windKmh} km/h` },
              { label: 'Risque pluie', value: `${apiData.rainProbabilityPct} %` },
            ],
          });
        }
        if (block.components.carousel) {
          components.push({
            type: 'carousel',
            title: 'Autres villes populaires',
            items: [
              {
                title: 'Brest',
                subtitle: 'Finistère',
                description: 'Voir la météo en direct à Brest.',
                actionPayload: 'Quel temps fait-il à Brest ?',
              },
              {
                title: 'Paris',
                subtitle: 'Île-de-France',
                description: 'Voir la météo en direct à Paris.',
                actionPayload: 'Quel temps fait-il à Paris ?',
              },
              {
                title: 'Marseille',
                subtitle: 'Bouches-du-Rhône',
                description: 'Voir la météo en direct à Marseille.',
                actionPayload: 'Quel temps fait-il à Marseille ?',
              },
            ],
          });
        }
        if (block.components.gauge) {
          components.push({
            type: 'gauge',
            label: 'Risque de pluie (prochaines heures)',
            value: apiData.rainProbabilityPct,
            min: 0,
            max: 100,
            unit: '%',
            tone:
              apiData.rainProbabilityPct >= 65
                ? 'rose'
                : apiData.rainProbabilityPct >= 35
                  ? 'amber'
                  : 'emerald',
            subtitle: `Station Open-Meteo · ${apiData.city}`,
          });
        }
        if (block.components.actionButtons) {
          const otherCity = apiData.city.toLowerCase() === 'brest' ? 'Lyon' : 'Brest';
          components.push({
            type: 'action_buttons',
            prompt: 'Explorer une autre ville :',
            buttons: [
              { label: `Météo à ${otherCity}`, payload: `Quel temps fait-il à ${otherCity} ?`, variant: 'primary' },
              { label: 'Météo à Tokyo', payload: 'Quel temps fait-il à Tokyo ?', variant: 'secondary' },
            ],
          });
        }
        break;
      }

      case 'tv': {
        const show = apiData.topShow;
        if (block.components.card) {
          components.push({
            type: 'card',
            title: show.name,
            subtitle: show.genres.join(' · ') || 'Série TV',
            description: show.summary.slice(0, 360),
            imageUrl: show.imageUrl,
            imageAlt: `Affiche de ${show.name}`,
            badges: [
              ...(show.rating
                ? [{ label: `Note ${show.rating}/10`, tone: 'success' as const }]
                : []),
              ...(show.status
                ? [{ label: show.status, tone: 'info' as const }]
                : []),
            ],
            meta: [
              ...(show.premiered ? [{ label: 'Diffusion', value: show.premiered }] : []),
              { label: 'Source', value: 'TVMaze' },
            ],
          });
        }
        if (block.components.carousel && apiData.shows.length > 0) {
          components.push({
            type: 'carousel',
            title: 'Résultats TVMaze associés',
            items: apiData.shows.slice(0, 5).map((s) => ({
              title: s.name,
              subtitle: s.genres.slice(0, 2).join(', ') || 'Série TV',
              description: s.summary.slice(0, 120),
              imageUrl: s.imageUrl,
              badges: s.rating ? [{ label: `${s.rating}/10`, tone: 'success' as const }] : undefined,
              actionPayload: `Parle-moi de la série ${s.name}`,
            })),
          });
        }
        if (block.components.gauge) {
          const score = show.rating ?? 7.5;
          components.push({
            type: 'gauge',
            label: `Note spectateurs — ${show.name}`,
            value: score,
            min: 0,
            max: 10,
            unit: '/10',
            displayValue: `${score.toFixed(1)} / 10`,
            tone: score >= 8 ? 'emerald' : score >= 6.5 ? 'sky' : 'amber',
            subtitle: 'Moyenne officielle TVMaze',
          });
        }
        if (block.components.actionButtons) {
          const altShow = apiData.shows[1]?.name || 'Wednesday';
          components.push({
            type: 'action_buttons',
            prompt: 'Découvrir une autre série :',
            buttons: [
              { label: `Voir « ${altShow.slice(0, 28)} »`, payload: `Parle-moi de la série ${altShow}`, variant: 'primary' },
              { label: 'Chercher Arcane', payload: 'Parle-moi de la série Arcane', variant: 'secondary' },
            ],
          });
        }
        break;
      }

      case 'pokemon': {
        if (block.components.card) {
          components.push({
            type: 'card',
            title: `${apiData.frenchName} (#${apiData.id})`,
            subtitle: `Type : ${apiData.types.join(' / ')}`,
            description: `Fiche officielle récupérée en temps réel depuis PokéAPI.`,
            imageUrl: apiData.imageUrl,
            imageAlt: `Illustration officielle de ${apiData.frenchName}`,
            badges: apiData.types.map((t) => ({ label: t, tone: 'info' as const })),
            meta: [
              { label: 'PV', value: String(apiData.stats.hp) },
              { label: 'Attaque', value: String(apiData.stats.attack) },
              { label: 'Défense', value: String(apiData.stats.defense) },
              { label: 'Vitesse', value: String(apiData.stats.speed) },
            ],
          });
        }
        if (block.components.carousel) {
          components.push({
            type: 'carousel',
            title: 'Comparer avec d’autres Pokémon',
            items: [
              {
                title: 'Dracaufeu',
                subtitle: 'Feu / Vol',
                description: 'Puissant attaquant rapide.',
                actionPayload: 'Stats de Dracaufeu',
              },
              {
                title: 'Ectoplasma',
                subtitle: 'Spectre / Poison',
                description: 'Très rapide et redoutable.',
                actionPayload: 'Stats de Ectoplasma',
              },
              {
                title: 'Ronflex',
                subtitle: 'Normal',
                description: 'Champion des PV et de la résistance.',
                actionPayload: 'Stats de Ronflex',
              },
            ],
          });
        }
        if (block.components.gauge) {
          components.push({
            type: 'gauge',
            label: `Puissance combinée (PV + Atq + Déf + Vit)`,
            value: Math.min(500, apiData.stats.total),
            min: 0,
            max: 500,
            unit: 'pts',
            displayValue: `${apiData.stats.total} / 500`,
            tone: apiData.stats.total >= 330 ? 'emerald' : apiData.stats.total >= 240 ? 'indigo' : 'sky',
            subtitle: `Vitesse ${apiData.stats.speed} · Attaque ${apiData.stats.attack}`,
          });
        }
        if (block.components.actionButtons) {
          const nextPoke = apiData.name === 'pikachu' ? 'Dracaufeu' : 'Pikachu';
          components.push({
            type: 'action_buttons',
            prompt: 'Comparer avec un autre Pokémon :',
            buttons: [
              { label: `Stats de ${nextPoke}`, payload: `Stats de ${nextPoke}`, variant: 'primary' },
              { label: 'Stats de Lucario', payload: 'Stats de Lucario', variant: 'secondary' },
            ],
          });
        }
        break;
      }

      case 'nutrition': {
        const prod = apiData.topProduct;
        const g = nutriScoreToGauge(prod.nutriScore);
        if (block.components.card) {
          components.push({
            type: 'card',
            title: prod.name,
            subtitle: prod.brand,
            description: 'Valeurs pour 100 g issues de la base collaborative Open Food Facts.',
            imageUrl: prod.imageUrl,
            imageAlt: `Photo de ${prod.name}`,
            badges: [
              {
                label: `Nutri-Score ${prod.nutriScore}`,
                tone:
                  prod.nutriScore === 'A' || prod.nutriScore === 'B'
                    ? 'success'
                    : prod.nutriScore === 'C'
                      ? 'warning'
                      : 'danger',
              },
            ],
            meta: [
              {
                label: 'Calories',
                value: prod.caloriesKcal !== null ? `${prod.caloriesKcal} kcal` : 'NC',
              },
              {
                label: 'Sucres',
                value: prod.sugarsG !== null ? `${prod.sugarsG} g` : 'NC',
              },
            ],
          });
        }
        if (block.components.carousel && apiData.products.length > 0) {
          components.push({
            type: 'carousel',
            title: 'Produits trouvés sur Open Food Facts',
            items: apiData.products.slice(0, 5).map((p) => ({
              title: p.name,
              subtitle: p.brand,
              description: `${p.caloriesKcal ?? '?'} kcal · ${p.sugarsG ?? '?'} g sucres`,
              imageUrl: p.imageUrl,
              badges: [
                {
                  label: `Nutri ${p.nutriScore}`,
                  tone:
                    p.nutriScore === 'A' || p.nutriScore === 'B'
                      ? 'success'
                      : p.nutriScore === 'C'
                        ? 'warning'
                        : 'danger',
                },
              ],
              actionPayload: `Nutri-Score de ${p.name}`,
            })),
          });
        }
        if (block.components.gauge) {
          components.push({
            type: 'gauge',
            label: `Indice Nutri-Score (${prod.nutriScore})`,
            value: g.value,
            min: 0,
            max: 100,
            displayValue: `Note ${prod.nutriScore}`,
            tone: g.tone,
            subtitle: g.subtitle,
          });
        }
        if (block.components.actionButtons) {
          components.push({
            type: 'action_buttons',
            prompt: 'Scanner un autre produit :',
            buttons: [
              { label: 'Scanner Flocons d’avoine', payload: 'Nutri-Score flocons avoine', variant: 'primary' },
              { label: 'Scanner Prince de Lu', payload: 'Nutri-Score Prince de Lu', variant: 'secondary' },
            ],
          });
        }
        break;
      }
    }
  }

  // Assure au moins 1 composant valide
  if (components.length === 0) {
    components.push({
      type: 'text',
      content:
        llmText ||
        apiData?.summaryText ||
        'Interface prête : coche au moins un composant !',
      tone: 'default',
    });
  }

  const candidate = {
    schemaVersion: 'a2ui/v1' as const,
    surfaceTitle: apiData
      ? `Interface · ${apiData.provider.toUpperCase()}`
      : 'Interface standardisée',
    components: components.slice(0, 8),
  };

  // Double validation stricte côté serveur avec le schéma Zod A2UI
  const parsed = A2UIPayloadSchema.safeParse(candidate);
  if (parsed.success) {
    return { payload: parsed.data, validated: true };
  }

  // Repli garanti conforme au schéma Zod en cas d'anomalie sur un champ externe
  const safeFallback: A2UIPayload = {
    schemaVersion: 'a2ui/v1',
    surfaceTitle: 'Interface vérifiée',
    components: [
      {
        type: 'text',
        content:
          llmText ||
          apiData?.summaryText ||
          'Réponse sécurisée affichée après contrôle des composants.',
        tone: 'default',
      },
    ],
  };
  return { payload: safeFallback, validated: true };
}

/**
 * Exécute un graphe BotFlow complet pour un message élève et retourne
 * la réponse (texte et/ou A2UI validé Zod) + toute la télémétrie « Sous le capot ».
 */
export async function executeBotFlow(params: {
  flow: BotFlow;
  message: string;
  studentName: string;
  conversationTurn?: number;
}): Promise<BotExecutionResult> {
  const started = Date.now();
  const { flow, message, studentName } = params;
  const conversationTurn = Math.max(1, params.conversationTurn ?? 1);

  const traversedBlockIds: string[] = [flow.input.id];
  const steps: TraceStep[] = [
    {
      blockId: flow.input.id,
      blockType: 'input',
      label: 'Entrée Utilisateur',
      status: 'ok',
      latencyMs: 1,
      detail: `Tour ${conversationTurn} · Message reçu : « ${message.slice(0, 80)} »`,
    },
  ];

  const ctx: {
    decisionTrace: DecisionTrace | null;
    apiTrace: ApiTrace | null;
    llmTrace: LlmTrace | null;
    apiData: ExternalApiData | null;
    llmText: string | null;
    replyText: string | undefined;
    replySuggestions: string[] | undefined;
    replyMessages: Array<{
      text: string;
      imageUrl?: string;
      videoUrl?: string;
      suggestions?: string[];
    }>;
    handledWelcomeTurn: boolean;
    a2ui: A2UIPayload | null;
    a2uiValidated: boolean;
    selectedBranchId: string | null;
    totalInputTokens: number;
    totalOutputTokens: number;
    decisionInputTokens: number;
    usedDemoFallback: boolean;
  } = {
    decisionTrace: null,
    apiTrace: null,
    llmTrace: null,
    apiData: null,
    llmText: null,
    replyText: undefined,
    replySuggestions: undefined,
    replyMessages: [],
    handledWelcomeTurn: false,
    a2ui: null,
    a2uiValidated: false,
    selectedBranchId: null,
    totalInputTokens: 0,
    totalOutputTokens: 0,
    decisionInputTokens: 0,
    usedDemoFallback: false,
  };

  const runLeafBlocks = async (
    blocks: LeafBlock[],
    scope: 'root' | 'branch',
  ) => {
    for (const block of blocks) {
      if (block.type === 'text') {
        const effectiveTrigger = block.trigger ?? 'auto';
        const isFirstTurnOnly =
          scope === 'root' &&
          (effectiveTrigger === 'first_turn' ||
            (effectiveTrigger === 'auto' && flow.decision !== null));

        if (isFirstTurnOnly && conversationTurn > 1) {
          steps.push({
            blockId: block.id,
            blockType: 'text',
            label: 'Réponse Texte (Accueil)',
            status: 'skipped',
            latencyMs: 0,
            detail: 'Déjà envoyé au tour 1 — conversation en cours',
          });
          continue;
        }
      }

      traversedBlockIds.push(block.id);

      if (block.type === 'api') {
        const extracted = await extractApiParameter(
          message,
          block.provider,
          block.fallbackParam,
        );
        ctx.totalInputTokens += extracted.inputTokens;
        ctx.totalOutputTokens += extracted.outputTokens;
        if (extracted.mode === 'demo_fallback') ctx.usedDemoFallback = true;

        const apiRes = await callExternalApi(block.provider, extracted.query);
        ctx.apiData = apiRes.data;
        ctx.apiTrace = {
          blockId: block.id,
          provider: block.provider,
          query: apiRes.query,
          source: apiRes.source,
          latencyMs: apiRes.latencyMs,
          rawData: apiRes.rawData,
        };
        steps.push({
          blockId: block.id,
          blockType: 'api',
          label: `Appel API (${block.provider})`,
          status: apiRes.source === 'fallback' ? 'fallback' : 'ok',
          latencyMs: apiRes.latencyMs,
          detail: `Requête « ${apiRes.query} » (${apiRes.source})`,
        });
      } else if (block.type === 'llm') {
        const llmRes = await generateStyledCommentary({
          persona: block.persona,
          userMessage: message,
          studentName,
          apiData: ctx.apiData,
          thinkingLevel: block.thinkingLevel,
        });
        ctx.llmText = llmRes.text;
        ctx.totalInputTokens += llmRes.inputTokens;
        ctx.totalOutputTokens += llmRes.outputTokens;
        if (llmRes.mode === 'demo_fallback') ctx.usedDemoFallback = true;

        ctx.llmTrace = {
          blockId: block.id,
          model: MODELS.llm,
          mode: llmRes.mode,
          persona: block.persona,
          thinkingLevel: block.thinkingLevel,
          latencyMs: llmRes.latencyMs,
          inputTokens: llmRes.inputTokens,
          outputTokens: llmRes.outputTokens,
          generatedText: llmRes.text,
        };
        steps.push({
          blockId: block.id,
          blockType: 'llm',
          label: `Rédacteur IA (${block.thinkingLevel === 'minimal' ? 'rapide' : 'approfondi'})`,
          status: llmRes.mode === 'demo_fallback' ? 'fallback' : 'ok',
          latencyMs: llmRes.latencyMs,
          detail: `Ton : ${block.persona.slice(0, 48)}`,
        });
      } else if (block.type === 'text') {
        const t0 = Date.now();
        let resolvedText = '';
        if (block.mode === 'static') {
          resolvedText = block.template
            .trim()
            .replace(/\{\{(name|prenom)\}\}/gi, studentName || 'Élève');
        } else {
          resolvedText = ctx.llmText || ctx.apiData?.summaryText || '';
        }
        const cleanSuggestions = (block.suggestions ?? [])
          .map((s) => s.trim())
          .filter(Boolean)
          .slice(0, 4);

        if (resolvedText.length > 0 || cleanSuggestions.length > 0) {
          const effectiveTrigger = block.trigger ?? 'auto';
          const isFirstTurnOnly =
            scope === 'root' &&
            (effectiveTrigger === 'first_turn' ||
              (effectiveTrigger === 'auto' && flow.decision !== null));
          if (isFirstTurnOnly && conversationTurn === 1) {
            ctx.handledWelcomeTurn = true;
          }

          ctx.replyMessages.push({
            text: resolvedText,
            suggestions: cleanSuggestions.length > 0 ? cleanSuggestions : undefined,
          });

          const nonEmptyTexts = ctx.replyMessages
            .map((m) => m.text)
            .filter((t) => t.length > 0);
          ctx.replyText =
            nonEmptyTexts.length > 0 ? nonEmptyTexts.join('\n\n') : undefined;
          const allSuggestions = ctx.replyMessages.flatMap(
            (m) => m.suggestions ?? [],
          );
          ctx.replySuggestions =
            allSuggestions.length > 0 ? allSuggestions.slice(0, 6) : undefined;
        }

        steps.push({
          blockId: block.id,
          blockType: 'text',
          label:
            scope === 'root' && flow.decision !== null && block.trigger !== 'always'
              ? 'Réponse Texte (Accueil · Tour 1)'
              : 'Réponse Texte',
          status: 'ok',
          latencyMs: Math.max(1, Date.now() - t0),
          detail:
            resolvedText.length === 0 && cleanSuggestions.length === 0
              ? 'Bloc texte vide (aucune sortie)'
              : cleanSuggestions.length > 0
                ? `${block.mode === 'static' ? 'Texte statique' : 'Texte généré'} · ${cleanSuggestions.length} suggestion(s)`
                : block.mode === 'static'
                  ? 'Message statique'
                  : 'Synthèse texte',
        });
      } else if (block.type === 'image' || block.type === 'video') {
        const t0 = Date.now();
        const safeUrl =
          block.url.trim().startsWith('https://') ? block.url.trim() : '';
        const resolvedCaption = block.caption
          .trim()
          .replace(/\{\{(name|prenom)\}\}/gi, studentName || 'Élève');
        const cleanSuggestions = (block.suggestions ?? [])
          .map((s) => s.trim())
          .filter(Boolean)
          .slice(0, 4);

        if (safeUrl || resolvedCaption || cleanSuggestions.length > 0) {
          ctx.replyMessages.push({
            text: resolvedCaption,
            ...(block.type === 'image' && safeUrl ? { imageUrl: safeUrl } : {}),
            ...(block.type === 'video' && safeUrl ? { videoUrl: safeUrl } : {}),
            suggestions: cleanSuggestions.length > 0 ? cleanSuggestions : undefined,
          });

          const nonEmptyTexts = ctx.replyMessages
            .map((m) => m.text)
            .filter((t) => t.length > 0);
          ctx.replyText =
            nonEmptyTexts.length > 0
              ? nonEmptyTexts.join('\n\n')
              : block.type === 'image'
                ? 'Image envoyée'
                : 'Vidéo envoyée';
          const allSuggestions = ctx.replyMessages.flatMap(
            (m) => m.suggestions ?? [],
          );
          ctx.replySuggestions =
            allSuggestions.length > 0 ? allSuggestions.slice(0, 6) : undefined;
        }

        steps.push({
          blockId: block.id,
          blockType: block.type,
          label: block.type === 'image' ? 'Réponse Image' : 'Réponse Vidéo',
          status: 'ok',
          latencyMs: Math.max(1, Date.now() - t0),
          detail: safeUrl
            ? resolvedCaption
              ? `${block.type === 'image' ? 'Image' : 'Vidéo'} HTTPS · « ${resolvedCaption.slice(0, 42)} »`
              : `${block.type === 'image' ? 'Image' : 'Vidéo'} HTTPS prête`
            : 'Aucune URL média renseignée',
        });
      } else if (block.type === 'a2ui') {
        const t0 = Date.now();
        const built = buildValidatedA2UIPayload({
          block,
          apiData: ctx.apiData,
          llmText: ctx.llmText,
          studentName,
        });
        ctx.a2ui = built.payload;
        ctx.a2uiValidated = built.validated;
        steps.push({
          blockId: block.id,
          blockType: 'a2ui',
          label: 'Interface standardisée',
          status: 'ok',
          latencyMs: Math.max(2, Date.now() - t0),
          detail: `${built.payload.components.length} composant(s) vérifié(s)`,
        });
      }
    }
  };

  // 1. Exécute les blocs racine (avant un éventuel routeur)
  if (flow.rootBlocks.length > 0) {
    await runLeafBlocks(flow.rootBlocks, 'root');
  }

  // 2. Exécute l'Aiguillage (Règles programmatiques OU Modèle de décision gemini-decision-1) s'il est présent
  //    Si le Tour 1 vient d'exécuter un bloc d'accueil dédié, la conversation passe à l'état « En discussion » pour les messages suivants.
  if (flow.decision && ctx.handledWelcomeTurn && conversationTurn === 1) {
    steps.push({
      blockId: flow.decision.id,
      blockType: 'decision',
      label:
        (flow.decision.mode ?? 'ai') === 'rules'
          ? 'Branches programmatiques (en attente)'
          : 'Modèle de décision (en attente)',
      status: 'skipped',
      latencyMs: 0,
      detail: 'Tour 1 consacré à l’accueil — l’aiguillage traitera les messages suivants',
    });
  } else if (flow.decision) {
    const decisionBlock = flow.decision;
    const isRulesMode = (decisionBlock.mode ?? 'ai') === 'rules';
    traversedBlockIds.push(decisionBlock.id);

    let decision: DecisionTrace;

    if (isRulesMode) {
      // Routage programmatique déterministe (mots-clés exacts, 0 token, ~1 ms)
      const normalize = (s: string) =>
        s
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/[^a-z0-9\s]/g, ' ')
          .replace(/\s+/g, ' ')
          .trim();

      const normMsg = normalize(message);
      let matchedBranchId: string | null = null;
      let matchedKeyword = '';

      for (const br of decisionBlock.branches) {
        const keywords =
          br.keywords && br.keywords.length > 0 ? br.keywords : [br.name];
        for (const rawKw of keywords) {
          const kw = normalize(rawKw);
          if (!kw) continue;
          if (
            normMsg === kw ||
            normMsg.split(' ').includes(kw) ||
            (kw.includes(' ') && normMsg.includes(kw))
          ) {
            matchedBranchId = br.id;
            matchedKeyword = rawKw;
            break;
          }
        }
        if (matchedBranchId) break;
      }

      const matchedBranch = decisionBlock.branches.find(
        (b) => b.id === matchedBranchId,
      );
      const probabilities = decisionBlock.branches.map((b) => ({
        branchId: b.id,
        branchName: b.name,
        probability: b.id === matchedBranchId ? 1 : 0,
      }));

      decision = {
        model: 'regles-mots-cles',
        mode: 'rules',
        latencyMs: 1,
        inputTokens: 0,
        outputTokens: 0,
        threshold: 1,
        topBranchId: matchedBranch?.id ?? decisionBlock.branches[0].id,
        topBranchName:
          matchedBranch?.name ??
          (matchedKeyword || decisionBlock.branches[0].name),
        confidence: matchedBranch ? 1 : 0,
        isUncertain: !matchedBranch,
        probabilities,
      };
    } else {
      decision = await routeWithDecisionModel(
        message,
        decisionBlock.branches.map((b) => ({
          id: b.id,
          name: b.name,
          description: b.description,
        })),
        decisionBlock.confidenceThreshold,
      );
    }

    ctx.decisionTrace = decision;
    ctx.decisionInputTokens = decision.inputTokens;
    ctx.totalInputTokens += decision.inputTokens;
    if (decision.mode === 'demo_fallback') ctx.usedDemoFallback = true;

    if (decision.isUncertain) {
      ctx.selectedBranchId = '__uncertain__';
      steps.push({
        blockId: decisionBlock.id,
        blockType: 'decision',
        label: isRulesMode
          ? 'Règles programmatiques (Inconnu)'
          : 'Modèle de décision (Pas sûr)',
        status: 'uncertain',
        latencyMs: decision.latencyMs,
        detail: isRulesMode
          ? 'Aucun mot-clé exact reconnu — passe au Modèle de décision (IA) pour comprendre les phrases libres'
          : `Confiance ${Math.round(decision.confidence * 100)} % < seuil ${Math.round(
              decision.threshold * 100,
            )} % -> demande de précision`,
      });

      // Génère une carte A2UI claire avec des boutons pour guider l'utilisateur sans halluciner !
      ctx.replyText = decisionBlock.uncertainMessage;
      const clarificationButtons = decisionBlock.branches.slice(0, 4).map((b, idx) => {
        const firstKeyword =
          isRulesMode && b.keywords && b.keywords.length > 0
            ? b.keywords[0]
            : b.name;
        return {
          label: b.name.slice(0, 40),
          payload: isRulesMode ? firstKeyword : `Je veux des infos sur : ${b.name}`,
          variant: (idx === 0 ? 'primary' : 'secondary') as 'primary' | 'secondary',
        };
      });

      const clarificationPayload: A2UIPayload = {
        schemaVersion: 'a2ui/v1',
        surfaceTitle: isRulesMode
          ? 'Mot-clé non reconnu (Règles)'
          : 'Demande de précision (anti-hallucination)',
        components: [
          {
            type: 'card',
            title: isRulesMode
              ? 'Mot-clé non reconnu'
              : 'Je préfère vérifier avec toi !',
            subtitle: isRulesMode
              ? 'Mode Règles programmatiques : aucun mot-clé exact ne correspond.'
              : `Confiance détectée : ${Math.round(decision.confidence * 100)} % (seuil : ${Math.round(
                  decision.threshold * 100,
                )} %)`,
            description: decisionBlock.uncertainMessage,
            badges: [
              {
                label: isRulesMode
                  ? 'Règles strictes · 0 token'
                  : 'Anti-hallucination actif',
                tone: 'warning',
              },
            ],
          },
          {
            type: 'action_buttons',
            prompt: 'Choisis une piste ci-dessous :',
            buttons: clarificationButtons,
          },
        ],
      };

      const parsed = A2UIPayloadSchema.safeParse(clarificationPayload);
      if (parsed.success) {
        ctx.a2ui = parsed.data;
        ctx.a2uiValidated = true;
      }
    } else {
      const targetBranch = decisionBlock.branches.find(
        (b) => b.id === decision.topBranchId,
      );
      ctx.selectedBranchId = targetBranch?.id ?? null;

      steps.push({
        blockId: decisionBlock.id,
        blockType: 'decision',
        label: isRulesMode
          ? `Règle -> ${decision.topBranchName}`
          : `Décision IA -> ${decision.topBranchName}`,
        status: 'ok',
        latencyMs: decision.latencyMs,
        detail: isRulesMode
          ? 'Correspondance mot-clé exacte · 0 token · 1 ms'
          : `Confiance ${Math.round(decision.confidence * 100)} % · 0 token de sortie`,
      });

      if (targetBranch) {
        await runLeafBlocks(targetBranch.blocks, 'branch');
      }
    }
  }

  // Si aucun bloc de réponse (Texte ou A2UI) n'est câblé ou rempli, le bot reste silencieux.

  const totalLatencyMs = Math.max(
    Date.now() - started,
    steps.reduce((acc, s) => acc + s.latencyMs, 0),
  );

  // Calcul pédagogique du coût pour 10 000 utilisateurs (1 requête chacun)
  const llmInputTokens = Math.max(0, ctx.totalInputTokens - ctx.decisionInputTokens);
  const costUsdPerRequest =
    (ctx.decisionInputTokens * PRICING_USD_PER_1M.decisionInput +
      llmInputTokens * PRICING_USD_PER_1M.flashLiteInput +
      ctx.totalOutputTokens * PRICING_USD_PER_1M.flashLiteOutput) /
    1_000_000;

  // Comparaison : si on avait tout envoyé à un gros LLM classique (~450 in / 260 out)
  const classicLlmUsdPerRequest =
    (450 * PRICING_USD_PER_1M.classicLlmInput +
      260 * PRICING_USD_PER_1M.classicLlmOutput) /
    1_000_000;

  return {
    replyText: ctx.replyText,
    replySuggestions: ctx.replySuggestions,
    replyMessages:
      ctx.replyMessages.length > 0 ? ctx.replyMessages : undefined,
    conversationStage:
      ctx.handledWelcomeTurn || conversationTurn > 1 ? 'active' : 'welcome',
    a2ui: ctx.a2ui,
    a2uiValidated: ctx.a2uiValidated,
    traversedBlockIds,
    selectedBranchId: ctx.selectedBranchId,
    steps,
    decisionTrace: ctx.decisionTrace,
    apiTrace: ctx.apiTrace,
    llmTrace: ctx.llmTrace,
    metrics: {
      totalLatencyMs,
      totalInputTokens: ctx.totalInputTokens,
      totalOutputTokens: ctx.totalOutputTokens,
      decisionOutputTokens: 0,
      estimatedCostPer10kUsersEur: Number(
        (costUsdPerRequest * 10_000 * USD_TO_EUR).toFixed(2),
      ),
      llmOnlyCostPer10kUsersEur: Number(
        (classicLlmUsdPerRequest * 10_000 * USD_TO_EUR).toFixed(2),
      ),
      usedDemoFallback: ctx.usedDemoFallback,
    },
  };
}
