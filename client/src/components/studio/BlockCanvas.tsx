import { useEffect, useState } from 'react';
import {
  API_PROVIDER_META,
  type BotFlow,
  type LeafBlock,
} from '@shared/bot';
import type { MissionCapabilities } from '@shared/missions';
import {
  AlertTriangle,
  ArrowDown,
  Brain,
  GitBranch,
  Globe,
  LayoutGrid,
  MessageSquare,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Trash2,
  UserCheck,
} from 'lucide-react';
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
        customSubtitle: 'Interface structurée A2UI',
        customDescription: 'Choisis une action ci-dessous ou pose directement ta question.',
        customBadge: 'A2UI v1',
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

function describeLeaf(
  block: LeafBlock,
  options?: { isRootWelcome?: boolean; welcomeDone?: boolean },
): {
  title: string;
  subtitle: string;
  badge: string;
  statusPill?: { label: string; className: string };
  colorClass: string;
  icon: typeof Globe;
} {
  switch (block.type) {
    case 'api': {
      const meta = API_PROVIDER_META[block.provider];
      return {
        title: `Appel API · ${meta.shortLabel}`,
        subtitle: `${meta.serviceName} (défaut : ${block.fallbackParam || meta.defaultParam})`,
        badge: 'API réelle',
        colorClass: 'border-emerald-200 bg-emerald-50/40 text-emerald-900',
        icon: Globe,
      };
    }
    case 'llm':
      return {
        title: 'Cerveau LLM (gemini-3.5-flash-lite)',
        subtitle: `Ton : « ${block.persona} »`,
        badge: `thinking: ${block.thinkingLevel}`,
        colorClass: 'border-sky-200 bg-sky-50/40 text-sky-900',
        icon: Brain,
      };
    case 'text': {
      const sugCount = block.suggestions?.length ?? 0;
      const baseText =
        block.mode === 'static'
          ? block.template.trim().slice(0, 62) || 'Texte vide — clique pour écrire ta réponse'
          : 'Résultat texte issu de l’API / LLM';
      return {
        title: options?.isRootWelcome ? 'Réponse Texte · Accueil' : 'Réponse Texte',
        subtitle:
          sugCount > 0
            ? `${baseText} · ${sugCount} suggestion${sugCount > 1 ? 's' : ''}`
            : baseText,
        badge: sugCount > 0 ? `${sugCount} sugg.` : block.mode === 'static' ? 'Statique' : 'Texte',
        statusPill: options?.isRootWelcome
          ? options.welcomeDone
            ? {
                label: 'Accueil fait',
                className: 'bg-slate-200 text-slate-600',
              }
            : {
                label: 'Tour 1',
                className: 'bg-blue-100 text-blue-800',
              }
          : undefined,
        colorClass:
          options?.isRootWelcome && options.welcomeDone
            ? 'border-slate-200 bg-slate-50/60 text-slate-600'
            : 'border-slate-300 bg-slate-50 text-slate-800',
        icon: MessageSquare,
      };
    }
    case 'a2ui': {
      const activeComps = [
        block.components.card && 'Carte',
        block.components.carousel && 'Carrousel',
        block.components.gauge && 'Jauge',
        block.components.actionButtons && 'Boutons',
      ].filter(Boolean);
      return {
        title: 'Interface A2UI (sécurisée Zod)',
        subtitle:
          activeComps.length > 0
            ? activeComps.join(' + ')
            : 'Aucun composant coché',
        badge: block.dataSource === 'custom' ? 'Perso' : 'Auto API',
        colorClass: 'border-rose-200 bg-rose-50/40 text-rose-950',
        icon: LayoutGrid,
      };
    }
  }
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
  const [activeBranchTab, setActiveBranchTab] = useState<string>('');

  // Garantit que l'onglet actif reste valide quand le routeur est ajouté/modifié (sans écraser le clic utilisateur)
  useEffect(() => {
    if (!flow.decision) {
      setActiveBranchTab('');
      return;
    }
    const validIds = flow.decision.branches.map((b) => b.id);
    setActiveBranchTab((current) => {
      if (current === '__uncertain__' || validIds.includes(current)) {
        return current;
      }
      return validIds[0] ?? '';
    });
  }, [flow.decision]);

  // Bascule automatiquement vers la branche empruntée uniquement lorsqu'une nouvelle exécution change selectedBranchId
  useEffect(() => {
    if (!selectedBranchId || !flow.decision) return;
    if (
      selectedBranchId === '__uncertain__' ||
      flow.decision.branches.some((b) => b.id === selectedBranchId)
    ) {
      setActiveBranchTab(selectedBranchId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedBranchId]);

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

  const addDecisionRouter = () => {
    if (flow.decision) {
      setSelected({ kind: 'decision' });
      return;
    }
    const b1Id = `branch-${Date.now()}-1`;
    const b2Id = `branch-${Date.now()}-2`;
    onChangeFlow({
      ...flow,
      decision: {
        id: `decision-${Date.now()}`,
        type: 'decision',
        confidenceThreshold: 0.75,
        uncertainMessage:
          'Ta demande n’est pas assez précise pour choisir une voie sans erreur. Peux-tu préciser ?',
        branches: [
          {
            id: b1Id,
            name: 'Météo',
            description: 'Questions sur le temps, la pluie, la température ou le vent dans une ville',
            blocks: [],
          },
          {
            id: b2Id,
            name: 'Pokémon',
            description: 'Questions sur un Pokémon, ses types ou ses stats de combat',
            blocks: [],
          },
        ],
      },
    });
    setActiveBranchTab(b1Id);
    setSelected({ kind: 'decision' });
  };

  const removeDecisionRouter = () => {
    onChangeFlow({ ...flow, decision: null });
    if (selected?.kind === 'decision' || selected?.kind === 'branchLeaf') {
      setSelected(null);
    }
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
      setSelected({ kind: 'decision' });
    }
  };

  const isTraversed = (id: string) => traversedBlockIds.includes(id);

  const renderLeafCard = (
    block: LeafBlock,
    isSelected: boolean,
    onSelect: () => void,
    onDelete: () => void,
    options?: { isRootWelcome?: boolean; welcomeDone?: boolean },
  ) => {
    const info = describeLeaf(block, options);
    const Icon = info.icon;
    const hit = isTraversed(block.id);

    return (
      <div
        key={block.id}
        onClick={onSelect}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onSelect();
          }
        }}
        className={`group relative rounded-xl border p-3 transition-all cursor-pointer ${info.colorClass} ${
          isSelected ? 'ring-2 ring-blue-600 border-blue-500 shadow-sm' : 'hover:shadow-xs'
        } ${hit ? 'block-traversed ring-2 ring-emerald-500' : ''}`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-white/90 border border-black/5 flex items-center justify-center shrink-0">
              <Icon className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="font-bold text-xs truncate">{info.title}</div>
              <div className="text-[11px] opacity-80 truncate">{info.subtitle}</div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {info.statusPill && (
              <span
                className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded ${info.statusPill.className}`}
              >
                {info.statusPill.label}
              </span>
            )}
            {hit && (
              <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-emerald-600 text-white">
                Actif
              </span>
            )}
            <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-white/80 border border-black/10">
              {info.badge}
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDelete();
              }}
              title="Supprimer ce bloc"
              className="p-1 rounded-md text-slate-400 hover:text-rose-600 hover:bg-white cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    );
  };

  /**
   * N'affiche STRICTEMENT que les types de blocs activés par la mission en cours
   * pour garder un studio lisible et éviter la surcharge visuelle.
   */
  const renderAddBar = (onAdd: (type: LeafBlock['type']) => void, allowRouter: boolean) => {
    const allowed = capabilities.allowedBlockTypes;
    return (
      <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1">
        {allowRouter && !flow.decision && allowed.includes('decision') && (
          <button
            id="btn-add-router"
            type="button"
            onClick={addDecisionRouter}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-bold cursor-pointer transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Routeur Décision</span>
          </button>
        )}
        {allowed.includes('api') && (
          <button
            id="btn-add-api"
            type="button"
            onClick={() => onAdd('api')}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-emerald-200 bg-white hover:bg-emerald-50 text-emerald-800 text-xs font-bold cursor-pointer transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Appel API</span>
          </button>
        )}
        {allowed.includes('llm') && (
          <button
            id="btn-add-llm"
            type="button"
            onClick={() => onAdd('llm')}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-sky-200 bg-white hover:bg-sky-50 text-sky-800 text-xs font-bold cursor-pointer transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Cerveau LLM</span>
          </button>
        )}
        {allowed.includes('a2ui') && (
          <button
            id="btn-add-a2ui"
            type="button"
            onClick={() => onAdd('a2ui')}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-rose-200 bg-white hover:bg-rose-50 text-rose-800 text-xs font-bold cursor-pointer transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Interface A2UI</span>
          </button>
        )}
        {allowed.includes('text') && (
          <button
            id="btn-add-text"
            type="button"
            onClick={() => onAdd('text')}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 text-xs font-bold cursor-pointer transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Réponse Texte</span>
          </button>
        )}
      </div>
    );
  };

  const activeBranch = flow.decision?.branches.find((b) => b.id === activeBranchTab);

  const isSameSelection = (a: SelectedBlockRef | null, b: SelectedBlockRef) => {
    if (!a || a.kind !== b.kind) return false;
    if (a.kind === 'rootLeaf' && b.kind === 'rootLeaf') return a.blockId === b.blockId;
    if (a.kind === 'branchLeaf' && b.kind === 'branchLeaf') {
      return a.branchId === b.branchId && a.blockId === b.blockId;
    }
    return true;
  };

  const toggleSelect = (target: SelectedBlockRef) => {
    setSelected((prev) => (isSameSelection(prev, target) ? null : target));
  };

  const handleSelectBranchTab = (tabId: string) => {
    setActiveBranchTab(tabId);
    // Referme le panneau Seuil & Branches (ou un bloc d'une autre branche) pour concentrer la vue sur la voie choisie
    setSelected((prev) => {
      if (!prev) return null;
      if (prev.kind === 'decision') return null;
      if (prev.kind === 'branchLeaf' && prev.branchId !== tabId) return null;
      return prev;
    });
  };

  const renderInlineInspector = () => (
    <div className="pl-3 ml-2 border-l-2 border-blue-300">
      <BlockInspector
        flow={flow}
        selected={selected}
        capabilities={capabilities}
        onChangeFlow={onChangeFlow}
      />
    </div>
  );

  return (
    <section className="flex-1 min-w-0 bg-slate-50 flex flex-col overflow-hidden">
      <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
        <div className="max-w-2xl mx-auto space-y-2.5">
          {stageBanner && (
            <div className="rounded-xl bg-white border border-slate-200 px-3.5 py-2 flex items-center justify-between gap-2 text-xs">
              <span className="font-bold text-slate-800 truncate">{stageBanner}</span>
              <div className="flex items-center gap-2 shrink-0">
                {onResetStage && (
                  <button
                    id="btn-canvas-reset-stage"
                    type="button"
                    onClick={() => {
                      onResetStage();
                      setSelected({ kind: 'input' });
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-[11px] font-bold cursor-pointer transition-colors"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>{resetStageLabel || 'Recommencer l’étape'}</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* 1. Bloc Entrée Utilisateur */}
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
              className={`rounded-xl border border-blue-200 bg-white p-3.5 cursor-pointer transition-all ${
                selected?.kind === 'input'
                  ? 'ring-2 ring-blue-600 border-blue-500 shadow-xs'
                  : 'hover:border-blue-300'
              } ${isTraversed(flow.input.id) ? 'block-traversed' : ''}`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
                    <UserCheck className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="font-extrabold text-xs text-slate-900">
                      Entrée Utilisateur · {flow.name}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Point de départ : chaque message envoyé dans le chat arrive ici
                    </div>
                  </div>
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
                  Départ
                </span>
              </div>
            </div>

            {selected?.kind === 'input' && renderInlineInspector()}
          </div>

          {/* Blocs linéaires racine */}
          {flow.rootBlocks.map((block) => {
            const isSelected =
              selected?.kind === 'rootLeaf' && selected.blockId === block.id;
            const isRootWelcome =
              block.type === 'text' &&
              flow.decision !== null &&
              (block.trigger ?? 'auto') !== 'always';
            return (
              <div key={block.id} className="space-y-2">
                <div className="flex justify-center text-slate-300">
                  <ArrowDown className="w-4 h-4" />
                </div>
                {renderLeafCard(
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

          {/* Barre d'ajout si pas de routeur */}
          {!flow.decision && (
            <div className="space-y-2">
              <div className="flex justify-center text-slate-300">
                <ArrowDown className="w-4 h-4" />
              </div>
              <div className="rounded-xl border border-dashed border-slate-300 bg-white/80 p-3 space-y-2">
                <div className="text-center text-[11px] font-bold text-slate-500">
                  Ajouter un bloc disponible pour cette étape
                </div>
                {renderAddBar(addRootLeaf, true)}
              </div>
            </div>
          )}

          {/* 2. Bloc Routeur Décision (gemini-decision-1) + ses branches */}
          {flow.decision && (
            <div className="space-y-2.5">
              <div className="flex justify-center text-slate-300">
                <ArrowDown className="w-4 h-4" />
              </div>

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
                className={`rounded-2xl border-2 border-amber-300 bg-amber-50/60 p-3.5 cursor-pointer transition-all ${
                  selected?.kind === 'decision'
                    ? 'ring-2 ring-amber-500 shadow-sm'
                    : 'hover:border-amber-400'
                } ${isTraversed(flow.decision.id) ? 'block-traversed' : ''}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-amber-500 text-white flex items-center justify-center shrink-0">
                      <GitBranch className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="font-extrabold text-xs text-amber-950">
                        Routeur Décision (gemini-decision-1)
                      </div>
                      <div className="text-[11px] text-amber-900">
                        {flow.decision.branches.length} branches · Seuil :{' '}
                        <strong className="font-mono">
                          {Math.round(flow.decision.confidenceThreshold * 100)} %
                        </strong>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span className="hidden sm:inline-block text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-white text-amber-800 border border-amber-200">
                      0 token sortie
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleSelect({ kind: 'decision' });
                      }}
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
                        selected?.kind === 'decision'
                          ? 'bg-amber-600 text-white'
                          : 'bg-white text-amber-900 border border-amber-200 hover:bg-amber-100'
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
                      title="Retirer le routeur"
                      className="p-1 rounded-md text-amber-700/60 hover:text-rose-600 hover:bg-white cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Onglets des branches + voie de sécurité "Pas sûr" */}
                <div
                  className="flex flex-wrap gap-1.5 mt-3 pt-3 border-t border-amber-200/80"
                  onClick={(e) => e.stopPropagation()}
                >
                  {flow.decision.branches.map((br) => {
                    const isTab = activeBranchTab === br.id;
                    const wasPicked = selectedBranchId === br.id;
                    return (
                      <button
                        key={br.id}
                        type="button"
                        onClick={() => handleSelectBranchTab(br.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                          isTab
                            ? 'bg-slate-900 text-white shadow-xs'
                            : 'bg-white text-slate-700 border border-slate-200 hover:border-amber-400'
                        }`}
                      >
                        <span>{br.name}</span>
                        <span className="text-[10px] opacity-75">
                          ({br.blocks.length})
                        </span>
                        {wasPicked && (
                          <span className="w-2 h-2 rounded-full bg-emerald-400" />
                        )}
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    onClick={() => handleSelectBranchTab('__uncertain__')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                      activeBranchTab === '__uncertain__'
                        ? 'bg-amber-600 text-white shadow-xs'
                        : 'bg-amber-100/80 text-amber-900 border border-amber-300 hover:bg-amber-200/70'
                    }`}
                  >
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>Pas sûr</span>
                    {selectedBranchId === '__uncertain__' && (
                      <span className="w-2 h-2 rounded-full bg-white" />
                    )}
                  </button>
                </div>
              </div>

              {selected?.kind === 'decision' && renderInlineInspector()}

              {/* Contenu de la branche sélectionnée */}
              <div className="pl-4 sm:pl-6 border-l-2 border-amber-300 ml-5 space-y-2.5">
                {activeBranchTab === '__uncertain__' ? (
                  <div className="rounded-xl border border-amber-300 bg-white p-3.5 space-y-2 shadow-xs">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 text-xs font-extrabold text-amber-900">
                        <AlertTriangle className="w-4 h-4 text-amber-600" />
                        <span>Voie de sécurité « Pas sûr »</span>
                      </div>
                      <span className="text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md">
                        Confiance &lt; {Math.round(flow.decision.confidenceThreshold * 100)} %
                      </span>
                    </div>
                    <label
                      htmlFor="uncertain-branch-message"
                      className="block text-[11px] font-semibold text-slate-600"
                    >
                      Message envoyé pour demander une précision (au lieu d’inventer) :
                    </label>
                    <textarea
                      id="uncertain-branch-message"
                      rows={2}
                      value={flow.decision.uncertainMessage}
                      onChange={(e) =>
                        onChangeFlow({
                          ...flow,
                          decision: flow.decision
                            ? {
                                ...flow.decision,
                                uncertainMessage: e.target.value,
                              }
                            : null,
                        })
                      }
                      maxLength={240}
                      placeholder="Ex. Peux-tu préciser ta question ?"
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-amber-500"
                    />
                  </div>
                ) : activeBranch ? (
                  <>
                    {selected?.kind !== 'decision' && (
                      <div className="text-[11px] font-semibold text-slate-500">
                        Branche <strong className="text-slate-800">{activeBranch.name}</strong> — {activeBranch.description}
                      </div>
                    )}

                    {activeBranch.blocks.map((block) => {
                      const isSelected =
                        selected?.kind === 'branchLeaf' &&
                        selected.branchId === activeBranch.id &&
                        selected.blockId === block.id;
                      return (
                        <div key={block.id} className="space-y-2">
                          {renderLeafCard(
                            block,
                            isSelected,
                            () =>
                              toggleSelect({
                                kind: 'branchLeaf',
                                branchId: activeBranch.id,
                                blockId: block.id,
                              }),
                            () => removeBranchLeaf(activeBranch.id, block.id),
                          )}
                          {isSelected && renderInlineInspector()}
                        </div>
                      );
                    })}

                    <div className="rounded-xl border border-dashed border-slate-300 bg-white/80 p-3 space-y-2">
                      <div className="text-center text-[11px] font-bold text-slate-500">
                        + Ajouter un bloc dans la branche « {activeBranch.name} »
                      </div>
                      {renderAddBar(
                        (type) => addBranchLeaf(activeBranch.id, type),
                        false,
                      )}
                    </div>
                  </>
                ) : null}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
