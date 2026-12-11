import { useEffect, useState } from 'react';
import type { BotExecutionResult } from '@shared/bot';
import type { MissionCapabilities } from '@shared/missions';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Code2,
  Coins,
  Cpu,
  Database,
  GitBranch,
  ShieldCheck,
  X,
  Zap,
} from 'lucide-react';

interface UnderTheHoodDrawerProps {
  execution: BotExecutionResult | null;
  allowedTabs: MissionCapabilities['hoodTabs'];
  onClose: () => void;
}

type HoodTab = 'path' | 'decision' | 'api' | 'a2ui' | 'metrics';

const ALL_HOOD_TABS: Array<{ id: HoodTab; label: string; icon: typeof Activity }> = [
  { id: 'path', label: 'Chemin', icon: Activity },
  { id: 'decision', label: 'Décision', icon: GitBranch },
  { id: 'api', label: 'Données API', icon: Database },
  { id: 'a2ui', label: 'Interface (JSON)', icon: Code2 },
  { id: 'metrics', label: 'Vitesse & Coût', icon: Coins },
];

export function UnderTheHoodDrawer({
  execution,
  allowedTabs,
  onClose,
}: UnderTheHoodDrawerProps) {
  const [tab, setTab] = useState<HoodTab>(allowedTabs[0] ?? 'path');

  useEffect(() => {
    if (!allowedTabs.includes(tab)) {
      setTab(allowedTabs[0] ?? 'path');
    }
  }, [allowedTabs, tab]);

  if (!execution) return null;

  const { decisionTrace, apiTrace, llmTrace, a2ui, metrics, steps } = execution;
  const visibleTabs = ALL_HOOD_TABS.filter((item) => allowedTabs.includes(item.id));

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[2px] flex justify-end">
      <div className="w-full max-w-2xl bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col">
        {/* En-tête */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-slate-900 text-white flex items-center justify-center">
              <Cpu className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-extrabold text-sm text-slate-900">
                Sous le capot — Comment le bot a répondu
              </h2>
              <p className="text-xs text-slate-500">
                Temps de réponse :{' '}
                <strong className="font-mono text-slate-800">
                  {metrics.totalLatencyMs} ms
                </strong>{' '}
                · Volume IA :{' '}
                <strong className="font-mono text-slate-800">
                  {metrics.totalInputTokens} lus / {metrics.totalOutputTokens} générés
                </strong>
              </p>
            </div>
          </div>

          <button
            id="btn-close-hood"
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Onglets débloqués à cette étape */}
        <div className="px-4 py-2.5 border-b border-slate-200 bg-slate-50 flex flex-wrap gap-1.5">
          {visibleTabs.map((item, idx) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  active
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>
                  {idx + 1}. {item.label}
                </span>
              </button>
            );
          })}
        </div>

        {/* Corps */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* 1. Chemin parcouru */}
          {tab === 'path' && (
            <div className="space-y-3">
              <p className="text-xs text-slate-600">
                Voici l’ordre exact des briques traversées par la demande (également surlignées sur le schéma).
              </p>
              <div className="space-y-2">
                {steps.map((step, idx) => (
                  <div
                    key={`${step.blockId}-${idx}`}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-6 h-6 rounded-full bg-slate-900 text-white text-xs font-bold flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
                        <div className="font-bold text-xs text-slate-900">
                          {step.label}
                        </div>
                        {step.detail && (
                          <div className="text-[11px] text-slate-600 truncate">
                            {step.detail}
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          step.status === 'uncertain'
                            ? 'bg-amber-100 text-amber-800'
                            : step.status === 'fallback'
                              ? 'bg-sky-100 text-sky-800'
                              : step.status === 'skipped'
                                ? 'bg-slate-200 text-slate-600'
                                : 'bg-emerald-100 text-emerald-800'
                        }`}
                      >
                        {step.status === 'uncertain'
                          ? 'Pas sûr'
                          : step.status === 'fallback'
                            ? 'Démo locale'
                            : step.status === 'skipped'
                              ? 'Ignoré'
                              : 'OK'}
                      </span>
                      <span className="font-mono text-xs font-bold text-slate-700">
                        {step.latencyMs} ms
                      </span>
                    </div>
                  </div>
                ))}
              </div>
              {llmTrace && (
                <div className="rounded-xl border border-sky-200 bg-sky-50/60 p-3.5 space-y-1">
                  <div className="text-xs font-extrabold text-sky-900">
                    Rédacteur IA ({llmTrace.model} · réflexion{' '}
                    {llmTrace.thinkingLevel === 'minimal' ? 'rapide' : 'approfondie'})
                  </div>
                  <div className="text-xs text-sky-800">
                    Ton : « {llmTrace.persona} » · {llmTrace.inputTokens} lus /{' '}
                    {llmTrace.outputTokens} générés
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 2. Probabilités calibrées / Règles */}
          {tab === 'decision' && (
            <div className="space-y-4">
              {!decisionTrace ? (
                <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-xs text-slate-500">
                  Aucun bloc <strong>Aiguillage (Règles ou Modèle de décision)</strong> n’a été traversé pour ce message. Ajoute-le dans le Studio pour voir comment le bot choisit une branche !
                </div>
              ) : (
                <>
                  <div
                    className={`rounded-xl p-4 border flex items-start gap-3 ${
                      decisionTrace.isUncertain
                        ? 'bg-amber-50 border-amber-300 text-amber-950'
                        : 'bg-emerald-50 border-emerald-200 text-emerald-950'
                    }`}
                  >
                    {decisionTrace.isUncertain ? (
                      <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                    ) : (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                    )}
                    <div className="space-y-1">
                      <div className="text-xs font-extrabold uppercase tracking-wide">
                        {decisionTrace.mode === 'rules'
                          ? `Branches programmatiques (Règles) · 0 texte généré · ${decisionTrace.latencyMs} ms`
                          : `Modèle de décision (${decisionTrace.model}) · 0 texte généré · ${decisionTrace.latencyMs} ms`}
                      </div>
                      <div className="text-sm font-bold">
                        {decisionTrace.mode === 'rules'
                          ? decisionTrace.isUncertain
                            ? 'Aucun mot-clé exact reconnu → Voie « Pas sûr / Inconnu »'
                            : `Règle exacte validée → Branche « ${decisionTrace.topBranchName} » (100 %)`
                          : decisionTrace.isUncertain
                            ? `Confiance max ${Math.round(decisionTrace.confidence * 100)} % < seuil ${Math.round(decisionTrace.threshold * 100)} % → Demande de précision déclenchée`
                            : `Branche « ${decisionTrace.topBranchName} » retenue (${Math.round(decisionTrace.confidence * 100)} % ≥ seuil ${Math.round(decisionTrace.threshold * 100)} %)`}
                      </div>
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-200 p-4 space-y-3">
                    <div className="flex justify-between text-xs font-bold text-slate-600">
                      <span>
                        {decisionTrace.mode === 'rules'
                          ? 'Correspondance exacte par branche (0 % ou 100 %)'
                          : 'Niveau de certitude par branche'}
                      </span>
                      <span>
                        {decisionTrace.mode === 'rules'
                          ? 'Mode Règles strictes'
                          : `Seuil : ${Math.round(decisionTrace.threshold * 100)} %`}
                      </span>
                    </div>
                    {decisionTrace.probabilities.map((p) => {
                      const pct = Math.round(p.probability * 100);
                      const isTop = p.branchId === decisionTrace.topBranchId;
                      return (
                        <div key={p.branchId} className="space-y-1">
                          <div className="flex justify-between text-xs font-bold">
                            <span className={isTop ? 'text-slate-900' : 'text-slate-500'}>
                              {p.branchName}
                            </span>
                            <span className="font-mono">{pct} %</span>
                          </div>
                          <div className="relative h-3 rounded-full bg-slate-100 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                isTop
                                  ? decisionTrace.isUncertain
                                    ? 'bg-amber-500'
                                    : 'bg-emerald-500'
                                  : 'bg-slate-300'
                              }`}
                              style={{ width: `${Math.max(2, pct)}%` }}
                            />
                            <div
                              className="absolute top-0 bottom-0 w-0.5 bg-slate-900"
                              style={{ left: `${Math.round(decisionTrace.threshold * 100)}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          )}

          {/* 3. Données brutes API */}
          {tab === 'api' && (
            <div className="space-y-3">
              {!apiTrace ? (
                <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-xs text-slate-500">
                  Aucune API externe n’a été interrogée pour cette réponse. Ajoute un bloc <strong>Appel API</strong> (Météo, Séries, Pokémon ou Nutrition) !
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-xs">
                    <div>
                      <strong className="text-emerald-950 uppercase">
                        {apiTrace.provider}
                      </strong>{' '}
                      · mot-clé recherché :{' '}
                      <code className="font-mono font-bold text-emerald-800">
                        {apiTrace.query}
                      </code>
                    </div>
                    <span className="font-mono font-bold px-2 py-0.5 rounded bg-white border border-emerald-200 text-emerald-800">
                      {apiTrace.source === 'fallback'
                        ? 'DÉMO LOCALE'
                        : apiTrace.source === 'cache'
                          ? 'CACHE'
                          : 'EN DIRECT'}{' '}
                      · {apiTrace.latencyMs} ms
                    </span>
                  </div>
                  <pre className="rounded-xl bg-slate-900 text-emerald-200 p-4 text-[11px] font-mono overflow-x-auto leading-relaxed">
                    {JSON.stringify(apiTrace.rawData, null, 2)}
                  </pre>
                </>
              )}
            </div>
          )}

          {/* 4. Description JSON de l'interface standardisée */}
          {tab === 'a2ui' && (
            <div className="space-y-3">
              {!a2ui ? (
                <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-xs text-slate-500">
                  Cette réponse utilise uniquement du texte simple. Ajoute un bloc <strong>Interface standardisée</strong> pour voir la description JSON qui assemble des composants réutilisables !
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-xs text-emerald-900">
                    <span className="inline-flex items-center gap-1.5 font-bold">
                      <ShieldCheck className="w-4 h-4 text-emerald-600" />
                      Composants standardisés vérifiés — Aucun code HTML/JS injecté
                    </span>
                    <span className="font-mono font-bold text-[11px]">Format JSON</span>
                  </div>
                  <pre className="rounded-xl bg-slate-900 text-sky-200 p-4 text-[11px] font-mono overflow-x-auto leading-relaxed">
                    {JSON.stringify(a2ui, null, 2)}
                  </pre>
                </>
              )}
            </div>
          )}

          {/* 5. Vitesse & Coût */}
          {tab === 'metrics' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-slate-200 p-4">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-500">
                    <Zap className="w-4 h-4 text-amber-500" />
                    <span>Temps de réponse total</span>
                  </div>
                  <div className="text-2xl font-extrabold font-mono text-slate-900 mt-1">
                    {metrics.totalLatencyMs} ms
                  </div>
                </div>
                <div className="rounded-xl border border-slate-200 p-4">
                  <div className="text-xs font-bold text-slate-500">
                    Volume IA (tokens lus / générés)
                  </div>
                  <div className="text-2xl font-extrabold font-mono text-slate-900 mt-1">
                    {metrics.totalInputTokens} / {metrics.totalOutputTokens}
                  </div>
                  <div className="text-[11px] text-emerald-700 font-semibold mt-0.5">
                    Aiguillage : 0 texte généré (0 token de sortie)
                  </div>
                </div>
              </div>

              <div className="rounded-2xl bg-slate-900 text-white p-5 space-y-3">
                <div className="text-sm font-extrabold">
                  Estimation du coût pour 10 000 utilisateurs
                </div>
                <div className="grid grid-cols-2 gap-4 pt-1">
                  <div className="rounded-xl bg-emerald-500/15 border border-emerald-400/30 p-3.5">
                    <div className="text-xs text-emerald-300 font-bold">
                      Ton architecture BotLab
                    </div>
                    <div className="text-2xl font-extrabold font-mono text-white mt-1">
                      {metrics.estimatedCostPer10kUsersEur.toFixed(2)} €
                    </div>
                  </div>
                  <div className="rounded-xl bg-rose-500/15 border border-rose-400/30 p-3.5">
                    <div className="text-xs text-rose-300 font-bold">
                      Tout envoyer à une grosse IA
                    </div>
                    <div className="text-2xl font-extrabold font-mono text-white mt-1">
                      {metrics.llmOnlyCostPer10kUsersEur.toFixed(2)} €
                    </div>
                  </div>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Un Architecte Solution choisit la bonne brique au bon endroit : en combinant un modèle de décision qui ne génère aucun texte, des API mises en mémoire cache et un rédacteur IA léger, on divise fortement la facture et l’énergie consommée.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
