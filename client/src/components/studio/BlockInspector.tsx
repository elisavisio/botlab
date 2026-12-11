import {
  API_PROVIDER_META,
  isSafeHttpsUrl,
  type ApiProvider,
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
  SlidersHorizontal,
  Sparkles,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { IMAGE_PRESETS, VIDEO_PRESETS } from '../../lib/mediaPresets';

export type SelectedBlockRef =
  | { kind: 'input' }
  | { kind: 'decision' }
  | { kind: 'branchHeader'; branchId: string }
  | { kind: 'uncertain' }
  | { kind: 'rootLeaf'; blockId: string }
  | { kind: 'branchLeaf'; branchId: string; blockId: string };

interface BlockInspectorProps {
  flow: BotFlow;
  selected: SelectedBlockRef | null;
  capabilities: MissionCapabilities;
  onChangeFlow: (next: BotFlow) => void;
}

const LLM_PERSONA_PRESETS = [
  'Neutre et concis',
  'Coach sportif direct',
  'Critique cinéma précis',
  'Présentateur météo factuel',
  'Analyste stratégique',
];

function findSelectedLeaf(flow: BotFlow, selected: SelectedBlockRef): LeafBlock | null {
  if (selected.kind === 'rootLeaf') {
    return flow.rootBlocks.find((b) => b.id === selected.blockId) ?? null;
  }
  if (selected.kind === 'branchLeaf' && flow.decision) {
    const branch = flow.decision.branches.find((br) => br.id === selected.branchId);
    return branch?.blocks.find((b) => b.id === selected.blockId) ?? null;
  }
  return null;
}

export function BlockInspector({
  flow,
  selected,
  capabilities,
  onChangeFlow,
}: BlockInspectorProps) {
  if (!selected) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white/70 p-4 text-center text-xs text-slate-500">
        Clique sur un bloc ci-dessus pour modifier ses réglages.
      </div>
    );
  }

  const updateLeaf = (updater: (block: LeafBlock) => LeafBlock) => {
    if (selected.kind === 'rootLeaf') {
      onChangeFlow({
        ...flow,
        rootBlocks: flow.rootBlocks.map((b) =>
          b.id === selected.blockId ? updater(b) : b,
        ),
      });
    } else if (selected.kind === 'branchLeaf' && flow.decision) {
      onChangeFlow({
        ...flow,
        decision: {
          ...flow.decision,
          branches: flow.decision.branches.map((br) =>
            br.id === selected.branchId
              ? {
                  ...br,
                  blocks: br.blocks.map((b) =>
                    b.id === selected.blockId ? updater(b) : b,
                  ),
                }
              : br,
          ),
        },
      });
    }
  };

  // 1. Inspecteur : Entrée Utilisateur
  if (selected.kind === 'input') {
    return (
      <div className="rounded-2xl border border-blue-200 bg-white p-4 shadow-xs space-y-3">
        <div className="flex items-center gap-2 text-blue-700 font-extrabold text-xs uppercase tracking-wider">
          <UserCheck className="w-4 h-4" />
          <span>Configuration · Entrée Utilisateur</span>
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Nom de l’agent
            </label>
            <input
              type="text"
              value={flow.name}
              onChange={(e) => onChangeFlow({ ...flow, name: e.target.value })}
              maxLength={60}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold focus:outline-none focus:border-blue-500"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Message d’accueil dans le chat
            </label>
            <input
              type="text"
              value={flow.input.welcomePrompt}
              onChange={(e) =>
                onChangeFlow({
                  ...flow,
                  input: { ...flow.input, welcomePrompt: e.target.value },
                })
              }
              maxLength={160}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>
      </div>
    );
  }

  // 2. Inspecteur : Routeur Décision (gemini-decision-1)
  if (selected.kind === 'decision' && flow.decision) {
    const decision = flow.decision;

    const updateBranch = (branchId: string, patch: Partial<DecisionBranch>) => {
      onChangeFlow({
        ...flow,
        decision: {
          ...decision,
          branches: decision.branches.map((br) =>
            br.id === branchId ? { ...br, ...patch } : br,
          ),
        },
      });
    };

    const addBranch = () => {
      if (decision.branches.length >= 4) return;
      const num = decision.branches.length + 1;
      onChangeFlow({
        ...flow,
        decision: {
          ...decision,
          branches: [
            ...decision.branches,
            {
              id: `branch-${Date.now()}`,
              name: `Branche ${num}`,
              description: 'Décris quelles demandes doivent aller sur cette voie',
              blocks: [],
            },
          ],
        },
      });
    };

    const removeBranch = (branchId: string) => {
      if (decision.branches.length <= 2) return;
      onChangeFlow({
        ...flow,
        decision: {
          ...decision,
          branches: decision.branches.filter((br) => br.id !== branchId),
        },
      });
    };

    const isRulesMode = (decision.mode ?? 'ai') === 'rules';
    const DEFAULT_RULES_UNCERTAIN =
      'Je n’ai pas reconnu de mot-clé exact. Choisis un bouton ci-dessous ou passe au Modèle de décision (IA) !';
    const DEFAULT_AI_UNCERTAIN =
      'Ta demande n’est pas assez précise pour choisir une voie sans erreur. Peux-tu préciser ?';

    const switchDecisionMode = (nextMode: 'rules' | 'ai') => {
      const nextUncertain =
        nextMode === 'ai' && decision.uncertainMessage === DEFAULT_RULES_UNCERTAIN
          ? DEFAULT_AI_UNCERTAIN
          : nextMode === 'rules' &&
              decision.uncertainMessage === DEFAULT_AI_UNCERTAIN
            ? DEFAULT_RULES_UNCERTAIN
            : decision.uncertainMessage;
      onChangeFlow({
        ...flow,
        decision: { ...decision, mode: nextMode, uncertainMessage: nextUncertain },
      });
    };

    return (
      <div className="rounded-2xl border border-indigo-200 bg-white p-4 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-indigo-700 font-extrabold text-xs uppercase tracking-wider">
            <GitBranch className="w-4 h-4" />
            <span>Configuration · Aiguillage &amp; Branches</span>
          </div>

          {/* Basculeur 1 clic Règles programmatiques <-> Modèle de décision IA */}
          <div className="inline-flex rounded-lg bg-slate-100 p-0.5 border border-slate-200">
            <button
              id="btn-router-mode-rules"
              type="button"
              onClick={() => switchDecisionMode('rules')}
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
              id="btn-router-mode-ai"
              type="button"
              onClick={() => switchDecisionMode('ai')}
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

        {isRulesMode ? (
          <div className="rounded-xl bg-indigo-50/70 border border-indigo-200 p-3 space-y-1">
            <div className="text-xs font-extrabold text-indigo-950 flex items-center gap-1.5">
              <Code2 className="w-3.5 h-3.5 text-indigo-600" />
              <span>Branches programmatiques (0 texte généré · 1 ms)</span>
            </div>
            <p className="text-[11px] text-indigo-900 leading-relaxed">
              Le bot compare le message aux <strong>mots-clés exacts</strong> de chaque branche. Rapide et prévisible, mais échoue si l’utilisateur reformule sa phrase. Bascule sur <strong>Modèle de décision (IA)</strong> pour comprendre le sens des phrases !
            </p>
          </div>
        ) : (
          /* Curseur Seuil de confiance */
          <div className="rounded-xl bg-amber-50/70 border border-amber-200 p-3 space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-amber-950 flex items-center gap-1.5">
                <SlidersHorizontal className="w-3.5 h-3.5 text-amber-600" />
                <span>Seuil de confiance minimum (Modèle de décision)</span>
              </label>
              <span className="font-mono text-sm font-extrabold text-amber-700">
                {Math.round(decision.confidenceThreshold * 100)} %
              </span>
            </div>
            <input
              id="studio-confidence-slider"
              type="range"
              min={50}
              max={95}
              step={1}
              value={Math.round(decision.confidenceThreshold * 100)}
              onChange={(e) =>
                onChangeFlow({
                  ...flow,
                  decision: {
                    ...decision,
                    confidenceThreshold: Number(e.target.value) / 100,
                  },
                })
              }
              className="w-full accent-amber-600 cursor-pointer"
            />
            <p className="text-[11px] text-amber-900">
              Sous ce seuil, le modèle bascule vers la voie <strong>« Pas sûr »</strong> au lieu d’inventer.
            </p>
          </div>
        )}

        {/* Liste des 2 à 4 branches */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-700">
              Branches ({decision.branches.length}/4)
            </span>
            {decision.branches.length < 4 && (
              <button
                type="button"
                onClick={addBranch}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-900 text-xs font-bold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Ajouter une branche</span>
              </button>
            )}
          </div>

          <div className="grid gap-2">
            {decision.branches.map((br) => (
              <div
                key={br.id}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 flex flex-col sm:flex-row gap-2 items-start sm:items-center"
              >
                <input
                  type="text"
                  value={br.name}
                  onChange={(e) => updateBranch(br.id, { name: e.target.value })}
                  placeholder="Nom (ex. Vidéo)"
                  maxLength={40}
                  className="w-full sm:w-36 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-bold focus:outline-none focus:border-indigo-500"
                />
                {isRulesMode ? (
                  <input
                    type="text"
                    value={(br.keywords ?? [br.name.toLowerCase()]).join(', ')}
                    onChange={(e) =>
                      updateBranch(br.id, {
                        keywords: e.target.value
                          .split(',')
                          .map((k) => k.trim())
                          .filter(Boolean)
                          .slice(0, 8),
                      })
                    }
                    placeholder="Mots-clés séparés par des virgules (ex. video, film)"
                    maxLength={180}
                    className="w-full flex-1 px-2.5 py-1.5 rounded-lg border border-indigo-200 bg-white text-xs font-mono focus:outline-none focus:border-indigo-500"
                  />
                ) : (
                  <input
                    type="text"
                    value={br.description}
                    onChange={(e) => updateBranch(br.id, { description: e.target.value })}
                    placeholder="Description de l’intention pour gemini-decision-1…"
                    maxLength={160}
                    className="w-full flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs focus:outline-none focus:border-amber-500"
                  />
                )}
                {decision.branches.length > 2 && (
                  <button
                    type="button"
                    onClick={() => removeBranch(br.id)}
                    title="Supprimer cette branche"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // 2b. Inspecteur : En-tête déclencheur d'une branche (Règle / Intent)
  if (selected.kind === 'branchHeader' && flow.decision) {
    const decision = flow.decision;
    const branch = decision.branches.find((b) => b.id === selected.branchId);
    if (!branch) return null;
    const isRulesMode = (decision.mode ?? 'ai') === 'rules';

    const updateThisBranch = (patch: Partial<DecisionBranch>) => {
      onChangeFlow({
        ...flow,
        decision: {
          ...decision,
          branches: decision.branches.map((br) =>
            br.id === branch.id ? { ...br, ...patch } : br,
          ),
        },
      });
    };

    const removeThisBranch = () => {
      if (decision.branches.length <= 2) return;
      onChangeFlow({
        ...flow,
        decision: {
          ...decision,
          branches: decision.branches.filter((br) => br.id !== branch.id),
        },
      });
    };

    return (
      <div className="rounded-2xl border border-indigo-300 bg-white p-4 shadow-xs space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-indigo-700 font-extrabold text-xs uppercase tracking-wider">
            {isRulesMode ? <Code2 className="w-4 h-4" /> : <Sparkles className="w-4 h-4" />}
            <span>
              Branche « {branch.name} » ·{' '}
              {isRulesMode ? 'Déclencheur par mots-clés' : 'Intention Modèle de décision'}
            </span>
          </div>
          {decision.branches.length > 2 && (
            <button
              type="button"
              onClick={removeThisBranch}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-rose-600 hover:bg-rose-50 text-[11px] font-bold cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Supprimer la branche</span>
            </button>
          )}
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Nom de la branche
            </label>
            <input
              type="text"
              value={branch.name}
              onChange={(e) => updateThisBranch({ name: e.target.value })}
              maxLength={40}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-bold focus:outline-none focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Mots-clés (mode Règles, séparés par des virgules)
            </label>
            <input
              type="text"
              value={(branch.keywords ?? [branch.name.toLowerCase()]).join(', ')}
              onChange={(e) =>
                updateThisBranch({
                  keywords: e.target.value
                    .split(',')
                    .map((k) => k.trim())
                    .filter(Boolean)
                    .slice(0, 8),
                })
              }
              placeholder="ex. video, film, clip"
              maxLength={180}
              className="w-full px-3 py-2 rounded-lg border border-indigo-200 text-xs font-mono focus:outline-none focus:border-indigo-500"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">
            Description de l’intention (utilisée par le Modèle de décision IA)
          </label>
          <input
            type="text"
            value={branch.description}
            onChange={(e) => updateThisBranch({ description: e.target.value })}
            placeholder="Décris quelles demandes doivent aller dans cette branche…"
            maxLength={160}
            className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:outline-none focus:border-amber-500"
          />
        </div>
      </div>
    );
  }

  // 2c. Inspecteur : Voie de sécurité « Pas sûr / Inconnu »
  if (selected.kind === 'uncertain' && flow.decision) {
    const decision = flow.decision;
    const isRulesMode = (decision.mode ?? 'ai') === 'rules';
    return (
      <div className="rounded-2xl border border-amber-300 bg-white p-4 shadow-xs space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-amber-800 font-extrabold text-xs uppercase tracking-wider">
            <AlertTriangle className="w-4 h-4 text-amber-600" />
            <span>Voie « Pas sûr / Inconnu »</span>
          </div>
          <span className="text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md">
            {isRulesMode
              ? 'Aucun mot-clé reconnu'
              : `Confiance < ${Math.round(decision.confidenceThreshold * 100)} %`}
          </span>
        </div>
        <label
          htmlFor="uncertain-branch-message"
          className="block text-xs font-bold text-slate-700"
        >
          Message envoyé pour demander une précision (au lieu d’inventer) :
        </label>
        <textarea
          id="uncertain-branch-message"
          rows={2}
          value={decision.uncertainMessage}
          onChange={(e) =>
            onChangeFlow({
              ...flow,
              decision: { ...decision, uncertainMessage: e.target.value },
            })
          }
          maxLength={240}
          placeholder="Ex. Peux-tu préciser ta question ?"
          className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-amber-500"
        />
      </div>
    );
  }

  const leaf = findSelectedLeaf(flow, selected);
  if (!leaf) return null;

  // 3. Inspecteur : Appel API
  if (leaf.type === 'api') {
    const providers: ApiProvider[] = ['weather', 'tv', 'pokemon', 'nutrition'];
    return (
      <div className="rounded-2xl border border-emerald-200 bg-white p-4 shadow-xs space-y-3">
        <div className="flex items-center gap-2 text-emerald-700 font-extrabold text-xs uppercase tracking-wider">
          <Globe className="w-4 h-4" />
          <span>Configuration · Appel API réelle (sans clé)</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {providers.map((prov) => {
            const meta = API_PROVIDER_META[prov];
            const active = leaf.provider === prov;
            return (
              <button
                key={prov}
                type="button"
                onClick={() =>
                  updateLeaf((b) =>
                    b.type === 'api'
                      ? { ...b, provider: prov, fallbackParam: meta.defaultParam }
                      : b,
                  )
                }
                className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                  active
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-950 shadow-xs'
                    : 'border-slate-200 bg-white hover:border-slate-300 text-slate-700'
                }`}
              >
                <div className="font-bold text-xs">{meta.shortLabel}</div>
                <div className="text-[10px] text-slate-500">{meta.serviceName}</div>
              </button>
            );
          })}
        </div>

        <div className="grid sm:grid-cols-2 gap-3 items-end">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Paramètre par défaut (si absent de la question)
            </label>
            <input
              type="text"
              value={leaf.fallbackParam}
              onChange={(e) =>
                updateLeaf((b) =>
                  b.type === 'api' ? { ...b, fallbackParam: e.target.value } : b,
                )
              }
              placeholder={API_PROVIDER_META[leaf.provider].defaultParam}
              maxLength={80}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:outline-none focus:border-emerald-500"
            />
          </div>
          <div className="text-[11px] text-slate-500 bg-slate-50 rounded-lg p-2.5 border border-slate-200">
            <strong>Exemple à tester :</strong> {API_PROVIDER_META[leaf.provider].exampleQuery}
          </div>
        </div>
      </div>
    );
  }

  // 4. Inspecteur : Rédacteur IA (IA générative légère)
  if (leaf.type === 'llm') {
    return (
      <div className="rounded-2xl border border-sky-200 bg-white p-4 shadow-xs space-y-3">
        <div className="flex items-center gap-2 text-sky-700 font-extrabold text-xs uppercase tracking-wider">
          <Brain className="w-4 h-4" />
          <span>Configuration · Rédacteur IA (IA générative légère)</span>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">
            Ton ou rôle de l’assistant
          </label>
          <input
            type="text"
            value={leaf.persona}
            onChange={(e) =>
              updateLeaf((b) =>
                b.type === 'llm' ? { ...b, persona: e.target.value } : b,
              )
            }
            placeholder="Ex. Neutre et concis, Critique cinéma, Coach sportif…"
            maxLength={160}
            className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-medium focus:outline-none focus:border-sky-500"
          />
          <div className="flex flex-wrap gap-1.5 mt-2">
            {LLM_PERSONA_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() =>
                  updateLeaf((b) => (b.type === 'llm' ? { ...b, persona: preset } : b))
                }
                className="px-2 py-1 rounded-md bg-sky-50 hover:bg-sky-100 text-sky-800 text-[11px] font-semibold cursor-pointer"
              >
                {preset}
              </button>
            ))}
          </div>
        </div>

        {capabilities.allowLlmThinkingSwitch && (
          <div className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 border border-slate-200 px-3 py-2">
            <span className="text-xs font-bold text-slate-700">
              Niveau de réflexion
            </span>
            <div className="inline-flex rounded-lg bg-slate-200 p-0.5">
              {(['minimal', 'low'] as const).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() =>
                    updateLeaf((b) =>
                      b.type === 'llm' ? { ...b, thinkingLevel: lvl } : b,
                    )
                  }
                  className={`px-3 py-1 rounded-md text-xs font-bold cursor-pointer ${
                    leaf.thinkingLevel === lvl
                      ? 'bg-white text-sky-700 shadow-xs'
                      : 'text-slate-600'
                  }`}
                >
                  {lvl === 'minimal' ? 'Rapide (plus sobre)' : 'Approfondi (plus détaillé)'}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // 5. Inspecteur : Réponse Texte (+ suggestions cliquables)
  if (leaf.type === 'text') {
    const canUseGenerated =
      capabilities.allowedBlockTypes.includes('api') ||
      capabilities.allowedBlockTypes.includes('llm');

    const parentBranch =
      selected.kind === 'branchLeaf' && flow.decision
        ? flow.decision.branches.find((br) => br.id === selected.branchId) ?? null
        : null;

    const sampleForBranch = (branch: DecisionBranch): string => {
      const text = `${branch.name} ${branch.description}`.toLowerCase();
      if (/m[eé]t[eé]o|temps|pluie|vent|temp[eé]rature/.test(text)) {
        return 'Il pleut à Brest ?';
      }
      if (/pok[eé]mon|pikachu|dracaufeu/.test(text)) {
        return 'Stats de Pikachu';
      }
      if (/s[eé]rie|cin[eé]ma|film|[eé]pisode/.test(text)) {
        return 'Parle-moi de Stranger Things';
      }
      if (/nutri|aliment|calorie|sucre|produit/.test(text)) {
        return 'Nutri-Score du Nutella';
      }
      return `Parle-moi de ${branch.name}`;
    };

    const contextualPresets = (() => {
      if (parentBranch) {
        const hay = `${parentBranch.name} ${parentBranch.description}`.toLowerCase();
        const otherBranchSamples = (flow.decision?.branches ?? [])
          .filter((b) => b.id !== parentBranch.id)
          .map(sampleForBranch);

        if (/m[eé]t[eé]o|temps|pluie|vent|temp[eé]rature/.test(hay)) {
          return {
            insertLabel: `Insérer un modèle « ${parentBranch.name} »`,
            insertTemplate: `Bien reçu {{name}} ! Ta demande concerne la météo : tu pourras y connecter l’API Open-Meteo à l’étape suivante.`,
            placeholder: `Ex. Voici la branche ${parentBranch.name} ! Quelle ville veux-tu vérifier ?`,
            suggestions: Array.from(
              new Set(['Il pleut à Brest ?', 'Quel temps à Lyon ?', ...otherBranchSamples, 'Ça va ?']),
            ).slice(0, 3),
          };
        }
        if (/pok[eé]mon|pikachu|dracaufeu/.test(hay)) {
          return {
            insertLabel: `Insérer un modèle « ${parentBranch.name} »`,
            insertTemplate: `Bien reçu {{name}} ! Ta demande a été dirigée vers la branche Pokémon.`,
            placeholder: `Ex. Voici la branche ${parentBranch.name} ! Quel Pokémon t’intéresse ?`,
            suggestions: Array.from(
              new Set(['Stats de Pikachu', 'Parle-moi de Dracaufeu', ...otherBranchSamples, 'Ça va ?']),
            ).slice(0, 3),
          };
        }
        if (/s[eé]rie|cin[eé]ma|film|[eé]pisode/.test(hay)) {
          return {
            insertLabel: `Insérer un modèle « ${parentBranch.name} »`,
            insertTemplate: `Bien reçu {{name}} ! Ta demande a bien été orientée vers la branche ${parentBranch.name}.`,
            placeholder: `Ex. Voici la branche ${parentBranch.name} ! Quel titre recherches-tu ?`,
            suggestions: Array.from(
              new Set(['Parle-moi de Stranger Things', 'Note de One Piece', ...otherBranchSamples, 'Ça va ?']),
            ).slice(0, 3),
          };
        }
        if (/nutri|aliment|calorie|sucre|produit/.test(hay)) {
          return {
            insertLabel: `Insérer un modèle « ${parentBranch.name} »`,
            insertTemplate: `Bien reçu {{name}} ! Ta demande a été orientée vers la branche ${parentBranch.name}.`,
            placeholder: `Ex. Voici la branche ${parentBranch.name} ! Quel produit veux-tu analyser ?`,
            suggestions: Array.from(
              new Set(['Nutri-Score du Nutella', 'Calories du Coca-Cola', ...otherBranchSamples, 'Ça va ?']),
            ).slice(0, 3),
          };
        }

        return {
          insertLabel: `Insérer un modèle « ${parentBranch.name} »`,
          insertTemplate: `Bien reçu {{name}} ! Ta demande a bien été orientée vers la branche ${parentBranch.name}.`,
          placeholder: `Ex. Réponse dédiée à la branche « ${parentBranch.name} ».`,
          suggestions: Array.from(
            new Set([...otherBranchSamples, 'Ça va ?', 'Aide']),
          ).slice(0, 3),
        };
      }

      // Bloc racine (Accueil)
      const routerSuggestions = flow.decision
        ? Array.from(
            new Set([
              ...flow.decision.branches.slice(0, 2).map(sampleForBranch),
              'Ça va ?',
            ]),
          )
        : ['Qui es-tu ?', 'Que sais-tu faire ?', 'Aide'];

      return {
        insertLabel: 'Insérer « Bonjour {{name}} ! »',
        insertTemplate: `Bonjour {{name}} ! Je suis ${flow.name || 'ton bot'}, comment puis-je t’aider ?`,
        placeholder: 'Ex. Bonjour {{name}} ! Bienvenue sur mon bot.',
        suggestions: routerSuggestions,
      };
    })();

    const suggestions = leaf.suggestions ?? [];
    const PRESET_SUGGESTIONS = contextualPresets.suggestions;
    const isRootWithRouter = selected.kind === 'rootLeaf' && flow.decision !== null;
    const effectiveTrigger =
      leaf.trigger === 'always' ? 'always' : 'first_turn';

    const addSuggestion = (value: string) => {
      if (suggestions.length >= 4) return;
      const clean = value.trim();
      if (!clean) return;
      updateLeaf((b) =>
        b.type === 'text'
          ? { ...b, suggestions: [...(b.suggestions ?? []), clean] }
          : b,
      );
    };

    const updateSuggestion = (idx: number, value: string) => {
      updateLeaf((b) =>
        b.type === 'text'
          ? {
              ...b,
              suggestions: (b.suggestions ?? []).map((s, i) =>
                i === idx ? value : s,
              ),
            }
          : b,
      );
    };

    const removeSuggestion = (idx: number) => {
      updateLeaf((b) =>
        b.type === 'text'
          ? {
              ...b,
              suggestions: (b.suggestions ?? []).filter((_, i) => i !== idx),
            }
          : b,
      );
    };

    return (
      <div className="rounded-2xl border border-slate-300 bg-white p-4 shadow-xs space-y-3.5">
        <div className="flex items-center gap-2 text-slate-700 font-extrabold text-xs uppercase tracking-wider">
          <MessageSquare className="w-4 h-4" />
          <span>
            {parentBranch
              ? `Configuration · Réponse de la branche « ${parentBranch.name} »`
              : isRootWithRouter
                ? 'Configuration · Message d’accueil (avant le Routeur)'
                : 'Configuration · Réponse Texte & Suggestions'}
          </span>
        </div>

        {isRootWithRouter && (
          <div className="rounded-xl bg-blue-50/70 border border-blue-200 p-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="text-[11px] text-blue-950">
              <strong className="font-bold">Quand l’envoyer ?</strong>{' '}
              <span className="text-blue-800">
                {effectiveTrigger === 'first_turn'
                  ? 'Au 1er message (Accueil), puis les messages suivants vont au Routeur.'
                  : 'S’ajoute avant le Routeur à chaque message.'}
              </span>
            </div>
            <div className="inline-flex rounded-lg bg-white border border-blue-200 p-0.5 shrink-0">
              <button
                type="button"
                onClick={() =>
                  updateLeaf((b) =>
                    b.type === 'text' ? { ...b, trigger: 'first_turn' } : b,
                  )
                }
                className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer ${
                  effectiveTrigger === 'first_turn'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                1er message (Accueil)
              </button>
              <button
                type="button"
                onClick={() =>
                  updateLeaf((b) =>
                    b.type === 'text' ? { ...b, trigger: 'always' } : b,
                  )
                }
                className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer ${
                  effectiveTrigger === 'always'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                À chaque message
              </button>
            </div>
          </div>
        )}

        {canUseGenerated && (
          <div className="inline-flex rounded-lg bg-slate-100 p-1">
            <button
              type="button"
              onClick={() =>
                updateLeaf((b) => (b.type === 'text' ? { ...b, mode: 'static' } : b))
              }
              className={`px-3 py-1.5 rounded-md text-xs font-bold cursor-pointer ${
                leaf.mode === 'static' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              Message statique
            </button>
            <button
              type="button"
              onClick={() =>
                updateLeaf((b) => (b.type === 'text' ? { ...b, mode: 'generated' } : b))
              }
              className={`px-3 py-1.5 rounded-md text-xs font-bold cursor-pointer ${
                leaf.mode === 'generated' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              Résultat de l’API / LLM
            </button>
          </div>
        )}

        {leaf.mode === 'static' || !canUseGenerated ? (
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="text-block-template"
                className="block text-xs font-bold text-slate-700"
              >
                Texte envoyé (utilise <code className="font-mono text-blue-700">{'{{name}}'}</code> pour le prénom)
              </label>
              <button
                id="btn-insert-bonjour-name"
                type="button"
                onClick={() =>
                  updateLeaf((b) =>
                    b.type === 'text'
                      ? {
                          ...b,
                          template: contextualPresets.insertTemplate,
                        }
                      : b,
                  )
                }
                className="px-2.5 py-1 rounded-md bg-blue-50 hover:bg-blue-100 text-blue-700 text-[11px] font-bold cursor-pointer transition-colors"
              >
                {contextualPresets.insertLabel}
              </button>
            </div>
            <textarea
              id="text-block-template"
              rows={2}
              value={leaf.template}
              onChange={(e) =>
                updateLeaf((b) =>
                  b.type === 'text' ? { ...b, template: e.target.value } : b,
                )
              }
              placeholder={contextualPresets.placeholder}
              maxLength={500}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:outline-none focus:border-blue-500"
            />
          </div>
        ) : (
          <p className="text-xs text-slate-600 bg-slate-50 rounded-lg p-2.5 border border-slate-200">
            Ce bloc affichera automatiquement le résultat de l’API ou du Rédacteur IA placé juste avant.
          </p>
        )}

        {/* Éditeur de suggestions cliquables sous la réponse texte */}
        <div className="pt-2.5 border-t border-slate-100 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-700">
              Suggestions cliquables sous le message ({suggestions.length}/4)
            </span>
            {suggestions.length < 4 && (
              <button
                id="btn-add-text-suggestion"
                type="button"
                onClick={() => addSuggestion('Nouvelle suggestion')}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-bold cursor-pointer"
              >
                <Plus className="w-3 h-3" />
                <span>Ajouter</span>
              </button>
            )}
          </div>

          {suggestions.length < 4 && (
            <div className="flex flex-wrap gap-1.5">
              {PRESET_SUGGESTIONS.filter((p) => !suggestions.includes(p)).map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => addSuggestion(preset)}
                  className="px-2 py-0.5 rounded-md bg-blue-50 hover:bg-blue-100 text-blue-700 text-[11px] font-semibold cursor-pointer"
                >
                  + « {preset} »
                </button>
              ))}
            </div>
          )}

          {suggestions.length === 0 ? (
            <p className="text-[11px] text-slate-500">
              Ajoute 1 à 4 boutons de suggestion pour guider l’utilisateur après ce message.
            </p>
          ) : (
            <div className="space-y-1.5">
              {suggestions.map((s, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={s}
                    onChange={(e) => updateSuggestion(idx, e.target.value)}
                    placeholder="Texte de la suggestion…"
                    maxLength={80}
                    className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-medium focus:outline-none focus:border-blue-500"
                  />
                  <button
                    type="button"
                    onClick={() => removeSuggestion(idx)}
                    title="Supprimer cette suggestion"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // 5b. Inspecteur : Réponse Image ou Réponse Vidéo
  if (leaf.type === 'image' || leaf.type === 'video') {
    const isImage = leaf.type === 'image';
    const presets = isImage ? IMAGE_PRESETS : VIDEO_PRESETS;
    const urlValid = isSafeHttpsUrl(leaf.url);
    const suggestions = leaf.suggestions ?? [];

    const addSuggestion = (value: string) => {
      if (suggestions.length >= 4) return;
      const clean = value.trim();
      if (!clean) return;
      updateLeaf((b) =>
        b.type === 'image' || b.type === 'video'
          ? { ...b, suggestions: [...(b.suggestions ?? []), clean] }
          : b,
      );
    };

    const removeSuggestion = (idx: number) => {
      updateLeaf((b) =>
        b.type === 'image' || b.type === 'video'
          ? {
              ...b,
              suggestions: (b.suggestions ?? []).filter((_, i) => i !== idx),
            }
          : b,
      );
    };

    return (
      <div
        className={`rounded-2xl border bg-white p-4 shadow-xs space-y-3.5 ${
          isImage ? 'border-teal-200' : 'border-purple-200'
        }`}
      >
        <div
          className={`flex items-center gap-2 font-extrabold text-xs uppercase tracking-wider ${
            isImage ? 'text-teal-700' : 'text-purple-700'
          }`}
        >
          {isImage ? (
            <ImageIcon className="w-4 h-4" />
          ) : (
            <Film className="w-4 h-4" />
          )}
          <span>
            Configuration · {isImage ? 'Réponse Image' : 'Réponse Vidéo'}
          </span>
        </div>

        {/* Presets 1-clic */}
        <div className="space-y-1.5">
          <div className="text-[11px] font-bold text-slate-600">
            Exemples prêts à l’emploi (1 clic) :
          </div>
          <div className="flex flex-wrap gap-1.5">
            {presets.map((preset) => {
              const active = leaf.url === preset.url;
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() =>
                    updateLeaf((b) =>
                      b.type === 'image' || b.type === 'video'
                        ? {
                            ...b,
                            url: preset.url,
                            caption:
                              !b.caption.trim() ||
                              presets.some((p) => p.caption === b.caption)
                                ? preset.caption
                                : b.caption,
                          }
                        : b,
                    )
                  }
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                    active
                      ? isImage
                        ? 'bg-teal-600 text-white'
                        : 'bg-purple-600 text-white'
                      : isImage
                        ? 'bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200'
                        : 'bg-purple-50 hover:bg-purple-100 text-purple-800 border border-purple-200'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* URL HTTPS */}
        <div className="space-y-1">
          <label className="block text-xs font-bold text-slate-700">
            Lien direct {isImage ? 'de l’image' : 'de la vidéo (.mp4 / .webm)'} (HTTPS)
          </label>
          <input
            type="url"
            value={leaf.url}
            onChange={(e) =>
              updateLeaf((b) =>
                b.type === 'image' || b.type === 'video'
                  ? { ...b, url: e.target.value }
                  : b,
              )
            }
            placeholder={
              isImage
                ? 'https://…/photo.jpg'
                : 'https://…/video.mp4'
            }
            maxLength={600}
            className={`w-full px-3 py-2 rounded-lg border text-xs font-mono focus:outline-none ${
              urlValid
                ? 'border-slate-200 focus:border-indigo-500'
                : 'border-rose-300 bg-rose-50/40 focus:border-rose-500'
            }`}
          />
          {!urlValid && (
            <p className="text-[11px] font-semibold text-rose-600">
              Pour la sécurité, utilise uniquement une URL commençant par https://
            </p>
          )}
        </div>

        {/* Légende optionnelle */}
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">
            Légende sous {isImage ? 'l’image' : 'la vidéo'} (optionnelle, supporte{' '}
            <code className="font-mono text-blue-700">{'{{name}}'}</code>)
          </label>
          <input
            type="text"
            value={leaf.caption}
            onChange={(e) =>
              updateLeaf((b) =>
                b.type === 'image' || b.type === 'video'
                  ? { ...b, caption: e.target.value }
                  : b,
              )
            }
            placeholder={
              isImage
                ? 'Ex. Voici un train à grande vitesse !'
                : 'Ex. Regarde cet extrait vidéo !'
            }
            maxLength={240}
            className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:outline-none focus:border-indigo-500"
          />
        </div>

        {/* Suggestions optionnelles sous le média */}
        <div className="pt-2 border-t border-slate-100 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-700">
              Boutons de suite ({suggestions.length}/4)
            </span>
            {suggestions.length < 4 && (
              <button
                type="button"
                onClick={() => addSuggestion('Autre exemple')}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-bold cursor-pointer"
              >
                <Plus className="w-3 h-3" />
                <span>Ajouter</span>
              </button>
            )}
          </div>
          {suggestions.length > 0 && (
            <div className="space-y-1.5">
              {suggestions.map((s, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={s}
                    onChange={(e) =>
                      updateLeaf((b) =>
                        b.type === 'image' || b.type === 'video'
                          ? {
                              ...b,
                              suggestions: (b.suggestions ?? []).map((x, i) =>
                                i === idx ? e.target.value : x,
                              ),
                            }
                          : b,
                      )
                    }
                    maxLength={80}
                    className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs focus:outline-none focus:border-indigo-500"
                  />
                  <button
                    type="button"
                    onClick={() => removeSuggestion(idx)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // 6. Inspecteur : Interface A2UI (n'affiche que les composants utiles à l'étape active)
  if (leaf.type === 'a2ui') {
    const toggleComp = (key: keyof typeof leaf.components) => {
      updateLeaf((b) =>
        b.type === 'a2ui'
          ? { ...b, components: { ...b.components, [key]: !b.components[key] } }
          : b,
      );
    };

    const addCustomButton = () => {
      if (leaf.customButtons.length >= 4) return;
      updateLeaf((b) =>
        b.type === 'a2ui'
          ? {
              ...b,
              customButtons: [
                ...b.customButtons,
                { label: 'Nouveau bouton', payload: 'Bonjour !' },
              ],
            }
          : b,
      );
    };

    const ALL_A2UI_CATALOG = [
      { key: 'card', label: 'Carte', desc: 'Image, titre, badges' },
      { key: 'carousel', label: 'Carrousel', desc: 'Cartes défilables' },
      { key: 'gauge', label: 'Jauge', desc: 'Score / Nutri-Score' },
      { key: 'actionButtons', label: 'Boutons d’action', desc: 'Suggestions cliquables' },
    ] as const;

    const visibleCatalog = ALL_A2UI_CATALOG.filter((c) =>
      capabilities.a2uiComponents.includes(c.key),
    );
    const effectiveDataSource = capabilities.allowA2UIDataSourceSwitch
      ? leaf.dataSource
      : 'custom';

    return (
      <div className="rounded-2xl border border-rose-200 bg-white p-4 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-rose-700 font-extrabold text-xs uppercase tracking-wider">
            <LayoutGrid className="w-4 h-4" />
            <span>Configuration · Interface standardisée (composants réutilisables)</span>
          </div>

          {capabilities.allowA2UIDataSourceSwitch && (
            <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() =>
                  updateLeaf((b) =>
                    b.type === 'a2ui' ? { ...b, dataSource: 'auto' } : b,
                  )
                }
                className={`px-2.5 py-1 rounded-md font-bold cursor-pointer ${
                  leaf.dataSource === 'auto'
                    ? 'bg-white text-rose-700 shadow-xs'
                    : 'text-slate-600'
                }`}
              >
                Relier aux données API / IA
              </button>
              <button
                type="button"
                onClick={() =>
                  updateLeaf((b) =>
                    b.type === 'a2ui' ? { ...b, dataSource: 'custom' } : b,
                  )
                }
                className={`px-2.5 py-1 rounded-md font-bold cursor-pointer ${
                  leaf.dataSource === 'custom'
                    ? 'bg-white text-rose-700 shadow-xs'
                    : 'text-slate-600'
                }`}
              >
                Contenu personnalisé
              </button>
            </div>
          )}
        </div>

        {/* Catalogue filtré des composants standardisés */}
        <div>
          <span className="block text-xs font-bold text-slate-700 mb-2">
            Composants réutilisables à afficher :
          </span>
          <div
            className={`grid gap-2 ${
              visibleCatalog.length <= 2 ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-4'
            }`}
          >
            {visibleCatalog.map((c) => {
              const checked = leaf.components[c.key];
              return (
                <button
                  key={c.key}
                  type="button"
                  onClick={() => toggleComp(c.key)}
                  className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                    checked
                      ? 'border-rose-500 bg-rose-50 text-rose-950 shadow-xs'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-bold text-xs">{c.label}</span>
                    <span
                      className={`w-4 h-4 rounded text-[10px] font-bold flex items-center justify-center ${
                        checked ? 'bg-rose-600 text-white' : 'bg-slate-200 text-slate-400'
                      }`}
                    >
                      {checked ? '✓' : ''}
                    </span>
                  </div>
                  <div className="text-[10px] opacity-80 mt-0.5">{c.desc}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Champs simples si contenu personnalisé (ex. Mission 1) */}
        {effectiveDataSource === 'custom' && (
          <div className="space-y-3 pt-2 border-t border-slate-100">
            {leaf.components.card && (
              <div className="grid sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Titre de la Carte
                  </label>
                  <input
                    type="text"
                    value={leaf.customTitle}
                    onChange={(e) =>
                      updateLeaf((b) =>
                        b.type === 'a2ui' ? { ...b, customTitle: e.target.value } : b,
                      )
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Sous-titre
                  </label>
                  <input
                    type="text"
                    value={leaf.customSubtitle}
                    onChange={(e) =>
                      updateLeaf((b) =>
                        b.type === 'a2ui' ? { ...b, customSubtitle: e.target.value } : b,
                      )
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Description courte
                  </label>
                  <input
                    type="text"
                    value={leaf.customDescription}
                    onChange={(e) =>
                      updateLeaf((b) =>
                        b.type === 'a2ui'
                          ? { ...b, customDescription: e.target.value }
                          : b,
                      )
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs"
                  />
                </div>
              </div>
            )}

            {leaf.components.actionButtons && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-slate-600">
                    Boutons cliquables ({leaf.customButtons.length}/4)
                  </span>
                  {leaf.customButtons.length < 4 && (
                    <button
                      type="button"
                      onClick={addCustomButton}
                      className="text-[11px] font-bold text-rose-700 hover:underline cursor-pointer"
                    >
                      + Ajouter un bouton
                    </button>
                  )}
                </div>
                {leaf.customButtons.map((btn, idx) => (
                  <div key={idx} className="flex gap-2 items-center">
                    <input
                      type="text"
                      value={btn.label}
                      onChange={(e) =>
                        updateLeaf((b) =>
                          b.type === 'a2ui'
                            ? {
                                ...b,
                                customButtons: b.customButtons.map((x, i) =>
                                  i === idx ? { ...x, label: e.target.value } : x,
                                ),
                              }
                            : b,
                        )
                      }
                      placeholder="Texte du bouton"
                      className="w-1/2 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold"
                    />
                    <input
                      type="text"
                      value={btn.payload}
                      onChange={(e) =>
                        updateLeaf((b) =>
                          b.type === 'a2ui'
                            ? {
                                ...b,
                                customButtons: b.customButtons.map((x, i) =>
                                  i === idx ? { ...x, payload: e.target.value } : x,
                                ),
                              }
                            : b,
                        )
                      }
                      placeholder="Message envoyé au clic"
                      className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        updateLeaf((b) =>
                          b.type === 'a2ui'
                            ? {
                                ...b,
                                customButtons: b.customButtons.filter((_, i) => i !== idx),
                              }
                            : b,
                        )
                      }
                      className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  return null;
}
