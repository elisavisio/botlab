import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Coins,
  Gauge,
  Play,
  SlidersHorizontal,
  Zap,
} from 'lucide-react';
import { runDemoRoute, type DemoRouteResponse } from '../../lib/api';

const SAMPLE_PROMPTS = [
  { label: '« Il pleut à Brest ? »', text: 'Il pleut à Brest ?' },
  { label: '« Ça va ? » (ambigu)', text: 'Ça va ?' },
  { label: '« Stats de Pikachu »', text: 'Donne-moi les stats de Pikachu' },
  { label: '« Note de Stranger Things »', text: 'Quelle est la note de Stranger Things ?' },
];

export function LiveDemoRouter() {
  const [message, setMessage] = useState('Il pleut à Brest ?');
  const [threshold, setThreshold] = useState(0.75);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<DemoRouteResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const executeRoute = async (msg: string, thr: number) => {
    if (!msg.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const data = await runDemoRoute({ message: msg.trim(), threshold: thr });
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors du routage');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void executeRoute('Il pleut à Brest ?', 0.75);
  }, []);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void executeRoute(message, threshold);
  };

  const decision = result?.decision;
  const comp = result?.comparison100k;
  const isUncertainAtCurrentThreshold = decision
    ? decision.confidence < threshold
    : false;

  return (
    <div className="grid lg:grid-cols-12 gap-6 w-full">
      {/* Zone gauche : Entrée + Barres de probabilités calibrées */}
      <div className="lg:col-span-7 rounded-3xl bg-white border border-slate-200 p-6 shadow-xs space-y-5">
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="flex gap-2.5">
            <input
              id="demo1-input"
              type="text"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Saisissez une question ou une phrase ambiguë…"
              className="flex-1 px-4 py-3 rounded-xl border border-slate-300 text-base sm:text-lg font-medium focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500"
            />
            <button
              id="demo1-run"
              type="submit"
              disabled={loading}
              className="px-6 py-3 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-60 text-white font-bold text-base inline-flex items-center gap-2 cursor-pointer transition-colors"
            >
              <Play className="w-5 h-5 fill-current" />
              <span>{loading ? 'Analyse…' : 'Router'}</span>
            </button>
          </div>

          {/* Boutons rapides */}
          <div className="flex flex-wrap gap-2">
            {SAMPLE_PROMPTS.map((sample) => (
              <button
                key={sample.text}
                type="button"
                onClick={() => {
                  setMessage(sample.text);
                  void executeRoute(sample.text, threshold);
                }}
                className="px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-amber-50 hover:text-amber-800 text-slate-700 text-sm font-semibold transition-colors cursor-pointer"
              >
                {sample.label}
              </button>
            ))}
          </div>
        </form>

        {/* Curseur seuil de confiance */}
        <div className="rounded-2xl bg-slate-50 border border-slate-200 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm sm:text-base font-bold text-slate-700">
            <SlidersHorizontal className="w-5 h-5 text-amber-600" />
            <span>Seuil de confiance (éviter d’inventer)</span>
          </div>
          <div className="flex items-center gap-3 flex-1 max-w-xs">
            <input
              type="range"
              min={50}
              max={95}
              step={1}
              value={Math.round(threshold * 100)}
              onChange={(e) => setThreshold(Number(e.target.value) / 100)}
              className="w-full accent-amber-600 cursor-pointer"
            />
            <span className="font-mono text-lg font-extrabold text-amber-700 w-14 text-right">
              {Math.round(threshold * 100)}%
            </span>
          </div>
        </div>

        {error && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700 font-medium">
            {error}
          </div>
        )}

        {/* Verdict + Probabilités calibrées */}
        {decision && (
          <div className="space-y-4">
            <div
              className={`rounded-2xl px-5 py-4 border flex items-center justify-between gap-3 ${
                isUncertainAtCurrentThreshold
                  ? 'bg-amber-50 border-amber-300 text-amber-950'
                  : 'bg-emerald-50 border-emerald-200 text-emerald-950'
              }`}
            >
              <div className="flex items-center gap-3">
                {isUncertainAtCurrentThreshold ? (
                  <AlertTriangle className="w-6 h-6 text-amber-600 shrink-0" />
                ) : (
                  <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
                )}
                <div>
                  <div className="text-xs font-bold uppercase tracking-wide opacity-75">
                    Verdict du Modèle de décision
                  </div>
                  <div className="text-base sm:text-lg font-extrabold">
                    {isUncertainAtCurrentThreshold
                      ? `Confiance insuffisante (${Math.round(decision.confidence * 100)} % < ${Math.round(threshold * 100)} %) → Demande de précision`
                      : `Voie choisie : ${decision.topBranchName} (${Math.round(decision.confidence * 100)} %)`}
                  </div>
                </div>
              </div>
              <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-lg bg-white/80 border border-black/10 shrink-0">
                {decision.mode === 'live' ? 'EN DIRECT' : 'DÉMO LOCALE'}
              </span>
            </div>

            <div className="space-y-3">
              {decision.probabilities.map((p) => {
                const pct = Math.round(p.probability * 100);
                const isWinner = p.branchId === decision.topBranchId;
                return (
                  <div key={p.branchId} className="space-y-1">
                    <div className="flex justify-between text-sm sm:text-base font-bold">
                      <span className={isWinner ? 'text-slate-900' : 'text-slate-500'}>
                        {p.branchName}
                      </span>
                      <span className="font-mono text-slate-800">{pct} %</span>
                    </div>
                    <div className="relative h-4 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          isWinner
                            ? isUncertainAtCurrentThreshold
                              ? 'bg-amber-500'
                              : 'bg-emerald-500'
                            : 'bg-slate-300'
                        }`}
                        style={{ width: `${Math.max(2, pct)}%` }}
                      />
                      <div
                        className="absolute top-0 bottom-0 w-1 bg-slate-900/75"
                        style={{ left: `${Math.round(threshold * 100)}%` }}
                        title={`Seuil : ${Math.round(threshold * 100)}%`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Zone droite : Vitesse, 0 texte généré & Comparaison coût 100 000 requêtes */}
      <div className="lg:col-span-5 flex flex-col gap-5">
        <div className="grid grid-cols-2 gap-4">
          <div className="rounded-3xl bg-white border border-slate-200 p-5">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-500">
              <Zap className="w-5 h-5 text-amber-500" />
              <span>Temps de réponse</span>
            </div>
            <div className="text-4xl font-extrabold font-mono text-slate-900 mt-2">
              {decision ? `${decision.latencyMs} ms` : '—'}
            </div>
            <div className="text-sm text-slate-500 mt-1">
              1 seul passage (sans écriture mot à mot)
            </div>
          </div>

          <div className="rounded-3xl bg-white border border-slate-200 p-5">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-500">
              <Gauge className="w-5 h-5 text-emerald-600" />
              <span>Texte généré</span>
            </div>
            <div className="text-4xl font-extrabold font-mono text-emerald-600 mt-2">
              0
            </div>
            <div className="text-sm text-slate-500 mt-1">
              0 token de sortie : choisit directement une voie
            </div>
          </div>
        </div>

        {/* Comparaison visuelle 100 000 requêtes */}
        <div className="flex-1 rounded-3xl bg-slate-900 text-white p-6 flex flex-col justify-between space-y-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-lg font-extrabold">
              <Coins className="w-5 h-5 text-amber-400" />
              <span>Coût pour 100 000 requêtes</span>
            </div>
            {comp && (
              <span className="text-sm font-extrabold px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                ~{comp.savingsFactorVsClassic}x moins cher
              </span>
            )}
          </div>

          <div className="space-y-4">
            <div className="space-y-1.5">
              <div className="flex justify-between text-sm sm:text-base font-semibold">
                <span className="text-emerald-300">Modèle de décision (0 texte généré)</span>
                <span className="font-mono font-bold">
                  {comp ? `${comp.decisionEur.toFixed(2)} €` : '—'}
                </span>
              </div>
              <div className="h-3.5 rounded-full bg-slate-800 overflow-hidden">
                <div className="h-full bg-emerald-400 rounded-full" style={{ width: '5%' }} />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-sm sm:text-base font-semibold">
                <span className="text-sky-300">IA générative légère (Flash-Lite)</span>
                <span className="font-mono font-bold">
                  {comp ? `${comp.flashLiteEur.toFixed(2)} €` : '—'}
                </span>
              </div>
              <div className="h-3.5 rounded-full bg-slate-800 overflow-hidden">
                <div className="h-full bg-sky-400 rounded-full" style={{ width: '24%' }} />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-sm sm:text-base font-semibold">
                <span className="text-rose-300">Grosse IA générative (chat complet)</span>
                <span className="font-mono font-bold">
                  {comp ? `${comp.classicLlmEur.toFixed(2)} €` : '—'}
                </span>
              </div>
              <div className="h-3.5 rounded-full bg-slate-800 overflow-hidden">
                <div className="h-full bg-rose-400 rounded-full" style={{ width: '100%' }} />
              </div>
            </div>
          </div>

          <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
            On réserve les modèles génératifs aux tâches de rédaction : le modèle de décision assure l’orientation en quelques millisecondes.
          </p>
        </div>
      </div>
    </div>
  );
}
