import { useState } from 'react';
import {
  API_PROVIDER_META,
  type BotFlow,
  type DecisionBranch,
  type LeafBlock,
} from '@shared/bot';
import type { MissionCapabilities } from '@shared/missions';
import {
  AlertTriangle,
  Brain,
  Code2,
  Film,
  GitBranch,
  Globe,
  Image as ImageIcon,
  LayoutGrid,
  MessageSquare,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { IMAGE_PRESETS, VIDEO_PRESETS } from '../../lib/mediaPresets';
import { BlockInspector, type SelectedBlockRef } from './BlockInspector';

interface BlockCanvasProps {
  flow: BotFlow;
  traversedBlockIds: string[];
  selectedBranchId: string | null;
  completedTurns?: number;
  capabilities: MissionCapabilities;
  stageBanner?: string;
  resetStageLabel?: string;
  onResetStage?: () => void;
  onChangeFlow: (next: BotFlow) => void;
}

function createDefaultLeaf(
  type: LeafBlock['type'],
  capabilities: MissionCapabilities,
): LeafBlock {
  const id = `${type}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
  switch (type) {
    case 'api':
      return {
        id,
        type: 'api',
        provider: 'weather',
        fallbackParam: 'Brest',
      };
    case 'llm':
      return {
        id,
        type: 'llm',
        persona: 'Neutre et concis',
        thinkingLevel: 'minimal',
      };
    case 'text':
      return {
        id,
        type: 'text',
        mode: capabilities.allowedBlockTypes.includes('api') ? 'generated' : 'static',
        template: '',
        suggestions: [],
        trigger: 'auto',
      };
    case 'image':
      return {
        id,
        type: 'image',
        url: IMAGE_PRESETS[0].url,
        caption: IMAGE_PRESETS[0].caption,
        suggestions: [],
      };
    case 'video':
      return {
        id,
        type: 'video',
        url: VIDEO_PRESETS[0].url,
        caption: VIDEO_PRESETS[0].caption,
        suggestions: [],
      };
    case 'a2ui': {
      const isSimpleStage = !capabilities.allowA2UIDataSourceSwitch;
      return {
        id,
        type: 'a2ui',
        dataSource: isSimpleStage ? 'custom' : 'auto',
        components: {
          card: true,
          carousel: false,
          gauge: !isSimpleStage,
          actionButtons: true,
        },
        customTitle: 'Bienvenue sur mon assistant BotLab',
        customSubtitle: 'Composants d’interface standardisés',
        customDescription:
          'Choisis une action ci-dessous ou pose directement ta question.',
        customBadge: 'Interactif',
        customGaugeLabel: 'Score',
        customGaugeValue: 90,
        customButtons: [
          { label: 'Météo à Brest', payload: 'Il pleut à Brest ?' },
          { label: 'Stats de Pikachu', payload: 'Stats de Pikachu' },
        ],
      };
    }
  }
}

/** Connecteur vertical minimaliste façon diagramme de flux (port rond + ligne + flèche). */
function FlowConnector({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex flex-col items-center select-none pointer-events-none">
      <div className="w-2 h-2 rounded-full bg-white border-2 border-slate-400" />
      <div className={compact ? 'w-0.5 h-3.5 bg-slate-300' : 'w-0.5 h-5 bg-slate-300'} />
      <div className="w-0 h-0 border-l-[4px] border-l-transparent border-r-[4px] border-r-transparent border-t-[5px] border-t-slate-400" />
    </div>
  );
}

export function BlockCanvas({
  flow,
  traversedBlockIds,
  selectedBranchId,
  completedTurns = 0,
  capabilities,
  stageBanner,
  resetStageLabel,
  onResetStage,
  onChangeFlow,
}: BlockCanvasProps) {
  const [selected, setSelected] = useState<SelectedBlockRef | null>({ kind: 'input' });

  const isSameSelection = (a: SelectedBlockRef | null, b: SelectedBlockRef) => {
    if (!a || a.kind !== b.kind) return false;
    if (a.kind === 'rootLeaf' && b.kind === 'rootLeaf') return a.blockId === b.blockId;
    if (a.kind === 'branchHeader' && b.kind === 'branchHeader') {
      return a.branchId === b.branchId;
    }
    if (a.kind === 'branchLeaf' && b.kind === 'branchLeaf') {
      return a.branchId === b.branchId && a.blockId === b.blockId;
    }
    return true;
  };

  const toggleSelect = (target: SelectedBlockRef) => {
    setSelected((prev) => (isSameSelection(prev, target) ? null : target));
  };

  const addRootLeaf = (type: LeafBlock['type']) => {
    const leaf = createDefaultLeaf(type, capabilities);
    onChangeFlow({ ...flow, rootBlocks: [...flow.rootBlocks, leaf] });
    setSelected({ kind: 'rootLeaf', blockId: leaf.id });
  };

  const removeRootLeaf = (blockId: string) => {
    onChangeFlow({
      ...flow,
      rootBlocks: flow.rootBlocks.filter((b) => b.id !== blockId),
    });
    if (selected?.kind === 'rootLeaf' && selected.blockId === blockId) {
      setSelected(null);
    }
  };

  const addDecisionRouter = (mode: 'rules' | 'ai') => {
    if (flow.decision) {
      onChangeFlow({
        ...flow,
        decision: { ...flow.decision, mode },
      });
      setSelected({ kind: 'decision' });
      return;
    }
    const b1Id = `branch-${Date.now()}-1`;
    const b2Id = `branch-${Date.now()}-2`;

    const branches: DecisionBranch[] =
      mode === 'rules'
        ? [
            {
              id: b1Id,
              name: 'Vidéo',
              description:
                'Demandes pour voir une vidéo, un film, un clip ou une animation',
              keywords: ['video', 'vidéo', 'clip'],
              blocks: [],
            },
            {
              id: b2Id,
              name: 'Image',
              description:
                'Demandes pour voir une image, une photo ou une illustration',
              keywords: ['image', 'photo'],
              blocks: [],
            },
          ]
        : [
            {
              id: b1Id,
              name: 'Météo',
              description:
                'Questions sur le temps, la pluie, la température ou le vent dans une ville',
              keywords: ['meteo', 'météo', 'pluie', 'temps'],
              blocks: [],
            },
            {
              id: b2Id,
              name: 'Pokémon',
              description:
                'Questions sur un Pokémon, ses types ou ses stats de combat',
              keywords: ['pokemon', 'pokémon', 'pikachu'],
              blocks: [],
            },
          ];

    onChangeFlow({
      ...flow,
      decision: {
        id: `decision-${Date.now()}`,
        type: 'decision',
        mode,
        confidenceThreshold: 0.75,
        uncertainMessage:
          mode === 'rules'
            ? 'Je n’ai pas reconnu de mot-clé exact. Choisis un bouton ci-dessous ou passe au Modèle de décision (IA) !'
            : 'Ta demande n’est pas assez précise pour choisir une voie sans erreur. Peux-tu préciser ?',
        branches,
      },
    });
    setSelected({ kind: 'decision' });
  };

  const removeDecisionRouter = () => {
    onChangeFlow({ ...flow, decision: null });
    if (
      selected?.kind === 'decision' ||
      selected?.kind === 'branchHeader' ||
      selected?.kind === 'branchLeaf' ||
      selected?.kind === 'uncertain'
    ) {
      setSelected(null);
    }
  };

  const addBranch = () => {
    if (!flow.decision || flow.decision.branches.length >= 4) return;
    const num = flow.decision.branches.length + 1;
    const newId = `branch-${Date.now()}`;
    onChangeFlow({
      ...flow,
      decision: {
        ...flow.decision,
        branches: [
          ...flow.decision.branches,
          {
            id: newId,
            name: `Branche ${num}`,
            description: 'Décris quelles demandes doivent aller sur cette voie',
            keywords: [`branche ${num}`],
            blocks: [],
          },
        ],
      },
    });
    setSelected({ kind: 'branchHeader', branchId: newId });
  };

  const addBranchLeaf = (branchId: string, type: LeafBlock['type']) => {
    if (!flow.decision) return;
    const leaf = createDefaultLeaf(type, capabilities);
    onChangeFlow({
      ...flow,
      decision: {
        ...flow.decision,
        branches: flow.decision.branches.map((br) =>
          br.id === branchId ? { ...br, blocks: [...br.blocks, leaf] } : br,
        ),
      },
    });
    setSelected({ kind: 'branchLeaf', branchId, blockId: leaf.id });
  };

  const removeBranchLeaf = (branchId: string, blockId: string) => {
    if (!flow.decision) return;
    onChangeFlow({
      ...flow,
      decision: {
        ...flow.decision,
        branches: flow.decision.branches.map((br) =>
          br.id === branchId
            ? { ...br, blocks: br.blocks.filter((b) => b.id !== blockId) }
            : br,
        ),
      },
    });
    if (selected?.kind === 'branchLeaf' && selected.blockId === blockId) {
      setSelected(null);
    }
  };

  const isTraversed = (id: string) => traversedBlockIds.includes(id);

  /** Rendu visuel riche d'un nœud de réponse/outil (Texte+Boutons, Image, Vidéo, API, LLM, A2UI). */
  const renderLeafNode = (
    block: LeafBlock,
    isSelected: boolean,
    onSelect: () => void,
    onDelete: () => void,
    options?: { isRootWelcome?: boolean; welcomeDone?: boolean; compact?: boolean },
  ) => {
    const hit = isTraversed(block.id);

    const headerMeta = (() => {
      switch (block.type) {
        case 'text':
          return {
            label: options?.isRootWelcome ? 'TEXTE · ACCUEIL' : 'TEXTE',
            icon: MessageSquare,
            headerBg: 'bg-slate-800 text-white',
            ring: 'ring-blue-600 border-blue-500',
          };
        case 'image':
          return {
            label: 'IMAGE',
            icon: ImageIcon,
            headerBg: 'bg-teal-600 text-white',
            ring: 'ring-teal-500 border-teal-500',
          };
        case 'video':
          return {
            label: 'VIDÉO',
            icon: Film,
            headerBg: 'bg-purple-600 text-white',
            ring: 'ring-purple-500 border-purple-500',
          };
        case 'api':
          return {
            label: `API · ${API_PROVIDER_META[block.provider].shortLabel.toUpperCase()}`,
            icon: Globe,
            headerBg: 'bg-emerald-600 text-white',
            ring: 'ring-emerald-500 border-emerald-500',
          };
        case 'llm':
          return {
            label: 'RÉDACTEUR IA',
            icon: Brain,
            headerBg: 'bg-sky-600 text-white',
            ring: 'ring-sky-500 border-sky-500',
          };
        case 'a2ui':
          return {
            label: 'INTERFACE',
            icon: LayoutGrid,
            headerBg: 'bg-rose-600 text-white',
            ring: 'ring-rose-500 border-rose-500',
          };
      }
    })();

    const Icon = headerMeta.icon;

    return (
      <div
        onClick={onSelect}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onSelect();
          }
        }}
        className={`group rounded-xl border bg-white shadow-xs overflow-hidden transition-all cursor-pointer ${
          isSelected
            ? `ring-2 ${headerMeta.ring} shadow-md`
            : 'border-slate-200 hover:border-slate-300 hover:shadow-sm'
        } ${hit ? 'block-traversed ring-2 ring-emerald-500' : ''} ${
          options?.isRootWelcome && options.welcomeDone && !isSelected ? 'opacity-75' : ''
        }`}
      >
        {/* Bandeau titre du nœud (style Flow.ai compact) */}
        <div
          className={`px-3 py-1.5 flex items-center justify-between gap-2 ${headerMeta.headerBg}`}
        >
          <div className="flex items-center gap-1.5 min-w-0">
            <Icon className="w-3.5 h-3.5 shrink-0 opacity-90" />
            <span className="text-[10px] font-extrabold tracking-wider uppercase truncate">
              {headerMeta.label}
            </span>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            {options?.isRootWelcome && (
              <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-white/20 text-white">
                {options.welcomeDone ? 'Fait' : 'Tour 1'}
              </span>
            )}
            {hit && (
              <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-emerald-400 text-slate-950">
                Actif
              </span>
            )}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDelete();
              }}
              title="Supprimer ce bloc"
              className="p-0.5 rounded text-white/75 hover:text-white hover:bg-white/20 cursor-pointer"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Corps aperçu visuel du bloc */}
        <div className="p-2.5 space-y-2 text-left">
          {block.type === 'text' && (
            <>
              <p className="text-xs text-slate-800 leading-snug line-clamp-3">
                {block.mode === 'static' ? (
                  block.template.trim() || (
                    <span className="text-slate-400 italic">
                      Texte vide — clique pour écrire
                    </span>
                  )
                ) : (
                  <span className="text-slate-600 font-medium">
                    Affiche le résultat de l’API / LLM
                  </span>
                )}
              </p>
              {block.suggestions && block.suggestions.length > 0 && (
                <div className="flex flex-wrap gap-1 pt-1 border-t border-slate-100">
                  {block.suggestions.map((s, idx) => (
                    <span
                      key={`${s}-${idx}`}
                      className="px-2 py-0.5 rounded-md bg-indigo-50 border border-indigo-200 text-indigo-800 text-[10px] font-bold"
                    >
                      {s}
                    </span>
                  ))}
                </div>
              )}
            </>
          )}

          {block.type === 'image' && (
            <>
              {block.url.trim().startsWith('https://') ? (
                <img
                  src={block.url.trim()}
                  alt={block.caption || 'Aperçu image'}
                  loading="lazy"
                  className={`w-full ${
                    options?.compact ? 'h-24' : 'h-32'
                  } object-cover rounded-lg border border-slate-200 bg-slate-100`}
                />
              ) : (
                <div className="h-20 rounded-lg border border-dashed border-teal-200 bg-teal-50/40 flex items-center justify-center text-[11px] text-teal-700 font-semibold">
                  Clique pour choisir une image
                </div>
              )}
              {block.caption.trim() && (
                <p className="text-[11px] text-slate-700 line-clamp-2">
                  {block.caption}
                </p>
              )}
            </>
          )}

          {block.type === 'video' && (
            <>
              {block.url.trim().startsWith('https://') ? (
                <video
                  src={block.url.trim()}
                  controls
                  playsInline
                  preload="metadata"
                  onClick={(e) => e.stopPropagation()}
                  className={`w-full ${
                    options?.compact ? 'h-24' : 'h-32'
                  } rounded-lg border border-slate-200 bg-slate-900`}
                />
              ) : (
                <div className="h-20 rounded-lg border border-dashed border-purple-200 bg-purple-50/40 flex items-center justify-center text-[11px] text-purple-700 font-semibold">
                  Clique pour choisir une vidéo
                </div>
              )}
              {block.caption.trim() && (
                <p className="text-[11px] text-slate-700 line-clamp-2">
                  {block.caption}
                </p>
              )}
            </>
          )}

          {block.type === 'api' && (
            <div className="space-y-0.5">
              <div className="text-xs font-bold text-emerald-950">
                {API_PROVIDER_META[block.provider].serviceName}
              </div>
              <div className="text-[11px] text-slate-500">
                Défaut : {block.fallbackParam || API_PROVIDER_META[block.provider].defaultParam}
              </div>
            </div>
          )}

          {block.type === 'llm' && (
            <div className="space-y-0.5">
              <div className="text-xs font-bold text-sky-950 line-clamp-2">
                « {block.persona} »
              </div>
              <div className="text-[10px] font-semibold text-sky-700">
                Réflexion {block.thinkingLevel === 'minimal' ? 'rapide' : 'approfondie'}
              </div>
            </div>
          )}

          {block.type === 'a2ui' && (
            <div className="flex flex-wrap gap-1">
              {block.components.card && (
                <span className="px-1.5 py-0.5 rounded bg-rose-50 border border-rose-200 text-rose-800 text-[10px] font-bold">
                  Carte
                </span>
              )}
              {block.components.carousel && (
                <span className="px-1.5 py-0.5 rounded bg-rose-50 border border-rose-200 text-rose-800 text-[10px] font-bold">
                  Carrousel
                </span>
              )}
              {block.components.gauge && (
                <span className="px-1.5 py-0.5 rounded bg-rose-50 border border-rose-200 text-rose-800 text-[10px] font-bold">
                  Jauge
                </span>
              )}
              {block.components.actionButtons && (
                <span className="px-1.5 py-0.5 rounded bg-rose-50 border border-rose-200 text-rose-800 text-[10px] font-bold">
                  Boutons
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    );
  };

  /** Mini barre d'ajout compacte dans une branche (uniquement les réponses/outils débloqués). */
  const renderBranchAddMenu = (branchId: string) => {
    const allowed = capabilities.allowedBlockTypes;
    const allButtons: Array<{
      type: LeafBlock['type'];
      label: string;
      icon: typeof MessageSquare;
      cls: string;
    }> = [
      {
        type: 'text',
        label: 'Texte',
        icon: MessageSquare,
        cls: 'border-slate-300 text-slate-700 hover:bg-slate-100',
      },
      {
        type: 'image',
        label: 'Image',
        icon: ImageIcon,
        cls: 'border-teal-200 text-teal-800 hover:bg-teal-50',
      },
      {
        type: 'video',
        label: 'Vidéo',
        icon: Film,
        cls: 'border-purple-200 text-purple-800 hover:bg-purple-50',
      },
      {
        type: 'api',
        label: 'API',
        icon: Globe,
        cls: 'border-emerald-200 text-emerald-800 hover:bg-emerald-50',
      },
      {
        type: 'llm',
        label: 'Rédacteur IA',
        icon: Brain,
        cls: 'border-sky-200 text-sky-800 hover:bg-sky-50',
      },
      {
        type: 'a2ui',
        label: 'Interface',
        icon: LayoutGrid,
        cls: 'border-rose-200 text-rose-800 hover:bg-rose-50',
      },
    ];
    const buttons = allButtons.filter((b) => allowed.includes(b.type));

    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-white/85 p-2 space-y-1.5">
        <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 text-center">
          + Ajouter une réponse
        </div>
        <div className="flex flex-wrap justify-center gap-1">
          {buttons.map((btn) => {
            const Icon = btn.icon;
            return (
              <button
                key={btn.type}
                type="button"
                onClick={() => addBranchLeaf(branchId, btn.type)}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border bg-white text-[10px] font-bold cursor-pointer transition-colors ${btn.cls}`}
              >
                <Icon className="w-3 h-3" />
                <span>{btn.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  /** Palette simplifiée Triggers / Replies placée sous la chaîne principale (quand pas encore d'aiguillage). */
  const renderRootPalette = () => {
    const allowed = capabilities.allowedBlockTypes;
    const canBranch = allowed.includes('decision') && !flow.decision;

    const allReplyTiles: Array<{
      type: LeafBlock['type'];
      id: string;
      label: string;
      icon: typeof MessageSquare;
      cls: string;
    }> = [
      {
        type: 'text',
        id: 'btn-add-text',
        label: 'Texte',
        icon: MessageSquare,
        cls: 'border-slate-300 hover:border-slate-400 text-slate-800 bg-white',
      },
      {
        type: 'image',
        id: 'btn-add-image',
        label: 'Image',
        icon: ImageIcon,
        cls: 'border-teal-200 hover:border-teal-400 text-teal-800 bg-teal-50/40',
      },
      {
        type: 'video',
        id: 'btn-add-video',
        label: 'Vidéo',
        icon: Film,
        cls: 'border-purple-200 hover:border-purple-400 text-purple-800 bg-purple-50/40',
      },
      {
        type: 'api',
        id: 'btn-add-api',
        label: 'Appel API',
        icon: Globe,
        cls: 'border-emerald-200 hover:border-emerald-400 text-emerald-800 bg-emerald-50/40',
      },
      {
        type: 'llm',
        id: 'btn-add-llm',
        label: 'Rédacteur IA',
        icon: Brain,
        cls: 'border-sky-200 hover:border-sky-400 text-sky-800 bg-sky-50/40',
      },
      {
        type: 'a2ui',
        id: 'btn-add-a2ui',
        label: 'Interface',
        icon: LayoutGrid,
        cls: 'border-rose-200 hover:border-rose-400 text-rose-800 bg-rose-50/40',
      },
    ];
    const replyTiles = allReplyTiles.filter((t) => allowed.includes(t.type));

    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white/90 p-3.5 shadow-xs space-y-3">
        {canBranch && (
          <div className="space-y-1.5">
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 text-center">
              Aiguillage (Branches)
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                id="btn-add-router-rules"
                type="button"
                onClick={() => addDecisionRouter('rules')}
                className="flex flex-col items-center gap-1 p-2.5 rounded-xl border border-indigo-200 bg-indigo-50/60 hover:bg-indigo-100/80 text-indigo-900 cursor-pointer transition-colors"
              >
                <Code2 className="w-4 h-4 text-indigo-600" />
                <span className="text-xs font-extrabold">Branches (Règles)</span>
                <span className="text-[10px] text-indigo-700/80">
                  Mots-clés exacts · 1 ms
                </span>
              </button>
              <button
                id="btn-add-router"
                type="button"
                onClick={() => addDecisionRouter('ai')}
                className="flex flex-col items-center gap-1 p-2.5 rounded-xl border border-amber-300 bg-amber-50/70 hover:bg-amber-100/80 text-amber-950 cursor-pointer transition-colors"
              >
                <Sparkles className="w-4 h-4 text-amber-600" />
                <span className="text-xs font-extrabold">Modèle de décision (IA)</span>
                <span className="text-[10px] text-amber-800/80">
                  Comprend le sens · seuil
                </span>
              </button>
            </div>
          </div>
        )}

        <div className="space-y-1.5">
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 text-center">
            Réponses &amp; Outils
          </div>
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            {replyTiles.map((tile) => {
              const Icon = tile.icon;
              return (
                <button
                  key={tile.type}
                  id={tile.id}
                  type="button"
                  onClick={() => addRootLeaf(tile.type)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold cursor-pointer transition-colors ${tile.cls}`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tile.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  };

  const renderInlineInspector = () => (
    <div className="pl-3 ml-2 border-l-2 border-indigo-300">
      <BlockInspector
        flow={flow}
        selected={selected}
        capabilities={capabilities}
        onChangeFlow={onChangeFlow}
      />
    </div>
  );

  const isBranchSelection =
    selected?.kind === 'branchHeader' ||
    selected?.kind === 'branchLeaf' ||
    selected?.kind === 'uncertain';

  const isRulesMode = (flow.decision?.mode ?? 'ai') === 'rules';

  return (
    <section className="flex-1 min-w-0 bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] [background-size:20px_20px] bg-slate-50 flex flex-col overflow-hidden">
      <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">
        {/* Bandeau d'étape + Recommencer */}
        {stageBanner && (
          <div className="max-w-3xl mx-auto rounded-xl bg-white/95 backdrop-blur-xs border border-slate-200 px-3.5 py-2 flex items-center justify-between gap-2 text-xs shadow-xs">
            <span className="font-bold text-slate-800 truncate">{stageBanner}</span>
            {onResetStage && (
              <button
                id="btn-canvas-reset-stage"
                type="button"
                onClick={() => {
                  onResetStage();
                  setSelected({ kind: 'input' });
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-[11px] font-bold cursor-pointer transition-colors shrink-0"
              >
                <RotateCcw className="w-3 h-3" />
                <span>{resetStageLabel || 'Recommencer l’étape'}</span>
              </button>
            )}
          </div>
        )}

        {/* Tronc principal centré (Entrée -> Blocs racine -> Aiguillage) */}
        <div className="max-w-xl mx-auto space-y-1">
          {/* 1. Nœud Entrée Utilisateur */}
          <div className="space-y-2">
            <div
              onClick={() => toggleSelect({ kind: 'input' })}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  toggleSelect({ kind: 'input' });
                }
              }}
              className={`rounded-xl border overflow-hidden bg-white shadow-xs cursor-pointer transition-all ${
                selected?.kind === 'input'
                  ? 'ring-2 ring-indigo-600 border-indigo-500 shadow-md'
                  : 'border-indigo-200 hover:border-indigo-300'
              } ${isTraversed(flow.input.id) ? 'block-traversed' : ''}`}
            >
              <div className="px-3.5 py-2 bg-indigo-600 text-white flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <UserCheck className="w-4 h-4 shrink-0" />
                  <span className="text-[11px] font-extrabold uppercase tracking-wider truncate">
                    Entrée Utilisateur · {flow.name}
                  </span>
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-white/20 shrink-0">
                  Départ
                </span>
              </div>
              <div className="px-3.5 py-2.5 text-xs text-slate-600 truncate">
                {flow.input.welcomePrompt}
              </div>
            </div>

            {selected?.kind === 'input' && renderInlineInspector()}
          </div>

          {/* 2. Blocs racine empilés verticalement */}
          {flow.rootBlocks.map((block) => {
            const isSelected =
              selected?.kind === 'rootLeaf' && selected.blockId === block.id;
            const isRootWelcome =
              block.type === 'text' &&
              flow.decision !== null &&
              (block.trigger ?? 'auto') !== 'always';
            return (
              <div key={block.id} className="space-y-2">
                <FlowConnector />
                {renderLeafNode(
                  block,
                  isSelected,
                  () => toggleSelect({ kind: 'rootLeaf', blockId: block.id }),
                  () => removeRootLeaf(block.id),
                  { isRootWelcome, welcomeDone: completedTurns >= 1 },
                )}
                {isSelected && renderInlineInspector()}
              </div>
            );
          })}

          {/* 3. Palette simplifiée si aucun aiguillage posé */}
          {!flow.decision && (
            <div className="space-y-1">
              <FlowConnector />
              {renderRootPalette()}
            </div>
          )}

          {/* 4. Nœud Aiguillage (Règles programmatiques <-> Modèle de décision IA) */}
          {flow.decision && (
            <div className="space-y-2">
              <FlowConnector />
              <div
                onClick={() => toggleSelect({ kind: 'decision' })}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    toggleSelect({ kind: 'decision' });
                  }
                }}
                className={`rounded-2xl border-2 bg-white shadow-sm overflow-hidden cursor-pointer transition-all ${
                  isRulesMode
                    ? selected?.kind === 'decision'
                      ? 'border-indigo-500 ring-2 ring-indigo-500/40'
                      : 'border-indigo-300 hover:border-indigo-400'
                    : selected?.kind === 'decision'
                      ? 'border-amber-500 ring-2 ring-amber-500/40'
                      : 'border-amber-300 hover:border-amber-400'
                } ${isTraversed(flow.decision.id) ? 'block-traversed' : ''}`}
              >
                <div
                  className={`px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 ${
                    isRulesMode
                      ? 'bg-indigo-50 border-b border-indigo-200/80'
                      : 'bg-amber-50 border-b border-amber-200/80'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <div
                      className={`w-7 h-7 rounded-lg text-white flex items-center justify-center shrink-0 ${
                        isRulesMode ? 'bg-indigo-600' : 'bg-amber-500'
                      }`}
                    >
                      <GitBranch className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-extrabold text-xs text-slate-900 truncate">
                        {isRulesMode
                          ? 'Branches programmatiques (Règles)'
                          : 'Modèle de décision (IA)'}
                      </div>
                      <div className="text-[11px] text-slate-600">
                        {isRulesMode
                          ? `${flow.decision.branches.length} règles exactes · 0 texte généré · 1 ms`
                          : `${flow.decision.branches.length} intentions · Seuil ${Math.round(
                              flow.decision.confidenceThreshold * 100,
                            )} % · 0 texte généré`}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {flow.decision.branches.length < 4 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          addBranch();
                        }}
                        title="Ajouter une branche"
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-[11px] font-bold cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                        <span>Branche</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleSelect({ kind: 'decision' });
                      }}
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-bold cursor-pointer ${
                        selected?.kind === 'decision'
                          ? 'bg-slate-900 text-white'
                          : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <SlidersHorizontal className="w-3 h-3" />
                      <span>Réglages</span>
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        removeDecisionRouter();
                      }}
                      title="Retirer l’aiguillage"
                      className="p-1 rounded-md text-slate-400 hover:text-rose-600 hover:bg-white cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Basculeur direct Règles programmatiques <-> Modèle de décision IA */}
                <div
                  className="px-3.5 py-2 bg-white flex flex-wrap items-center justify-between gap-2"
                  onClick={(e) => e.stopPropagation()}
                >
                  <span className="text-[11px] font-semibold text-slate-500">
                    Mode de routage :
                  </span>
                  <div className="inline-flex rounded-lg bg-slate-100 p-0.5 border border-slate-200">
                    <button
                      type="button"
                      onClick={() => {
                        if (!flow.decision) return;
                        const defaultAiMsg =
                          'Ta demande n’est pas assez précise pour choisir une voie sans erreur. Peux-tu préciser ?';
                        const defaultRulesMsg =
                          'Je n’ai pas reconnu de mot-clé exact. Choisis un bouton ci-dessous ou passe au Modèle de décision (IA) !';
                        onChangeFlow({
                          ...flow,
                          decision: {
                            ...flow.decision,
                            mode: 'rules',
                            uncertainMessage:
                              flow.decision.uncertainMessage === defaultAiMsg
                                ? defaultRulesMsg
                                : flow.decision.uncertainMessage,
                          },
                        });
                      }}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer transition-colors ${
                        isRulesMode
                          ? 'bg-indigo-600 text-white shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Code2 className="w-3 h-3" />
                      <span>Règles (Mots-clés)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (!flow.decision) return;
                        const defaultAiMsg =
                          'Ta demande n’est pas assez précise pour choisir une voie sans erreur. Peux-tu préciser ?';
                        const defaultRulesMsg =
                          'Je n’ai pas reconnu de mot-clé exact. Choisis un bouton ci-dessous ou passe au Modèle de décision (IA) !';
                        onChangeFlow({
                          ...flow,
                          decision: {
                            ...flow.decision,
                            mode: 'ai',
                            uncertainMessage:
                              flow.decision.uncertainMessage === defaultRulesMsg
                                ? defaultAiMsg
                                : flow.decision.uncertainMessage,
                          },
                        });
                      }}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer transition-colors ${
                        !isRulesMode
                          ? 'bg-amber-500 text-white shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Sparkles className="w-3 h-3" />
                      <span>Modèle de décision (IA)</span>
                    </button>
                  </div>
                </div>
              </div>

              {selected?.kind === 'decision' && renderInlineInspector()}
            </div>
          )}
        </div>

        {/* 5. Arbre des branches CÔTE À CÔTE (style Flow.ai simplifié) */}
        {flow.decision && (
          <div className="space-y-4">
            {/* Tige centrale descendant vers la barre de fourche */}
            <div className="flex flex-col items-center -mt-3">
              <div className="w-2 h-2 rounded-full bg-white border-2 border-slate-400" />
              <div className="w-0.5 h-5 bg-slate-300" />
            </div>

            <div className="overflow-x-auto pb-2 -mt-4">
              <div className="inline-flex min-w-full justify-center items-start gap-3 px-2">
                {flow.decision.branches.map((br) => {
                  const wasPicked = selectedBranchId === br.id;
                  const isHeaderSelected =
                    selected?.kind === 'branchHeader' &&
                    selected.branchId === br.id;
                  const keywords =
                    br.keywords && br.keywords.length > 0
                      ? br.keywords
                      : [br.name.toLowerCase()];

                  return (
                    <div
                      key={br.id}
                      className="w-[235px] shrink-0 flex flex-col items-stretch"
                    >
                      {/* Branchement supérieur */}
                      <div className="flex flex-col items-center">
                        <div className="w-full h-0.5 bg-slate-300" />
                        <div className="w-0.5 h-3.5 bg-slate-300" />
                        <div className="w-0 h-0 border-l-[4px] border-l-transparent border-r-[4px] border-r-transparent border-t-[5px] border-t-slate-400" />
                      </div>

                      {/* En-tête Déclencheur de la branche (style EVENT / INTENT) */}
                      <div
                        onClick={() =>
                          toggleSelect({ kind: 'branchHeader', branchId: br.id })
                        }
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            toggleSelect({ kind: 'branchHeader', branchId: br.id });
                          }
                        }}
                        className={`rounded-xl overflow-hidden shadow-xs cursor-pointer transition-all border-2 ${
                          isRulesMode
                            ? 'bg-indigo-600 text-white border-indigo-600'
                            : 'bg-indigo-600 text-white border-indigo-600'
                        } ${
                          isHeaderSelected
                            ? 'ring-2 ring-offset-2 ring-indigo-500 shadow-md'
                            : 'hover:brightness-105'
                        } ${wasPicked ? 'ring-2 ring-offset-2 ring-emerald-500' : ''}`}
                      >
                        <div className="px-3 py-1.5 bg-black/15 flex items-center justify-between gap-1.5">
                          <span className="text-[10px] font-extrabold uppercase tracking-wider inline-flex items-center gap-1">
                            {isRulesMode ? (
                              <>
                                <Code2 className="w-3 h-3" />
                                <span>RÈGLE</span>
                              </>
                            ) : (
                              <>
                                <Sparkles className="w-3 h-3" />
                                <span>INTENTION IA</span>
                              </>
                            )}
                          </span>
                          {wasPicked && (
                            <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-emerald-400 text-slate-950">
                              Choisi
                            </span>
                          )}
                        </div>
                        <div className="px-3 py-2.5 space-y-1.5">
                          <div className="font-extrabold text-sm leading-tight truncate">
                            {br.name}
                          </div>
                          {isRulesMode ? (
                            <div className="flex flex-wrap gap-1">
                              {keywords.slice(0, 4).map((kw, i) => (
                                <span
                                  key={`${kw}-${i}`}
                                  className="px-1.5 py-0.5 rounded bg-white/20 text-[10px] font-mono font-bold"
                                >
                                  {kw}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <p className="text-[11px] text-indigo-100 leading-snug line-clamp-2">
                              {br.description}
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Blocs empilés dans cette branche */}
                      {br.blocks.map((block) => {
                        const isBlockSelected =
                          selected?.kind === 'branchLeaf' &&
                          selected.branchId === br.id &&
                          selected.blockId === block.id;
                        return (
                          <div key={block.id}>
                            <FlowConnector compact />
                            {renderLeafNode(
                              block,
                              isBlockSelected,
                              () =>
                                toggleSelect({
                                  kind: 'branchLeaf',
                                  branchId: br.id,
                                  blockId: block.id,
                                }),
                              () => removeBranchLeaf(br.id, block.id),
                              { compact: true },
                            )}
                          </div>
                        );
                      })}

                      {/* Bouton d'ajout au pied de la branche */}
                      <FlowConnector compact />
                      {renderBranchAddMenu(br.id)}
                    </div>
                  );
                })}

                {/* Colonne Voie de sécurité « Pas sûr / Inconnu » */}
                <div className="w-[215px] shrink-0 flex flex-col items-stretch">
                  <div className="flex flex-col items-center">
                    <div className="w-full h-0.5 bg-amber-300" />
                    <div className="w-0.5 h-3.5 bg-amber-300" />
                    <div className="w-0 h-0 border-l-[4px] border-l-transparent border-r-[4px] border-r-transparent border-t-[5px] border-t-amber-500" />
                  </div>

                  <div
                    onClick={() => toggleSelect({ kind: 'uncertain' })}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        toggleSelect({ kind: 'uncertain' });
                      }
                    }}
                    className={`rounded-xl overflow-hidden border-2 border-amber-400 bg-white shadow-xs cursor-pointer transition-all ${
                      selected?.kind === 'uncertain'
                        ? 'ring-2 ring-offset-2 ring-amber-500 shadow-md'
                        : 'hover:border-amber-500'
                    } ${
                      selectedBranchId === '__uncertain__'
                        ? 'ring-2 ring-offset-2 ring-amber-500'
                        : ''
                    }`}
                  >
                    <div className="px-3 py-1.5 bg-amber-500 text-white flex items-center justify-between gap-1.5">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider inline-flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3" />
                        <span>{isRulesMode ? 'INCONNU' : 'PAS SÛR'}</span>
                      </span>
                      <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-white/20">
                        {isRulesMode
                          ? 'Aucun mot-clé'
                          : `< ${Math.round(flow.decision.confidenceThreshold * 100)} %`}
                      </span>
                    </div>
                    <div className="p-2.5 space-y-1.5">
                      <p className="text-[11px] text-slate-700 leading-snug line-clamp-4">
                        «&nbsp;{flow.decision.uncertainMessage}&nbsp;»
                      </p>
                      <div className="text-[10px] font-semibold text-amber-700">
                        Clique pour modifier le message
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Panneau Configuration pleine largeur sous l'arbre pour le nœud de branche sélectionné */}
            {isBranchSelection && (
              <div className="max-w-2xl mx-auto">
                <BlockInspector
                  flow={flow}
                  selected={selected}
                  capabilities={capabilities}
                  onChangeFlow={onChangeFlow}
                />
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
