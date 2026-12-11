import { useEffect, useState } from 'react';
import type { ApiProvider } from '@shared/bot';
import { Code2, FileText, LayoutGrid, RefreshCw, ShieldCheck } from 'lucide-react';
import { runDemoA2UI, type DemoA2UIResponse } from '../../lib/api';
import { A2UIRenderer } from '../a2ui/A2UIRenderer';

const DEMO_QUERIES: Array<{ label: string; provider: ApiProvider; query: string }> = [
  { label: 'Série : Stranger Things', provider: 'tv', query: 'Stranger Things' },
  { label: 'Météo : Brest', provider: 'weather', query: 'Brest' },
  { label: 'Pokémon : Pikachu', provider: 'pokemon', query: 'Pikachu' },
  { label: 'Nutrition : Nutella', provider: 'nutrition', query: 'Nutella' },
];

export function LiveDemoA2UI() {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [viewMode, setViewMode] = useState<'a2ui' | 'raw'>('a2ui');
  const [showJson, setShowJson] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<DemoA2UIResponse | null>(null);

  const loadDemo = async (provider: ApiProvider, query: string) => {
    setLoading(true);
    setError(null);
    try {
      const resp = await runDemoA2UI({ provider, query });
      setData(resp);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Impossible de charger la démonstration.',
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const first = DEMO_QUERIES[0];
    void loadDemo(first.provider, first.query);
  }, []);

  const handleSelectQuery = (idx: number) => {
    setSelectedIdx(idx);
    const q = DEMO_QUERIES[idx];
    void loadDemo(q.provider, q.query);
  };

  return (
    <div className="w-full space-y-5">
      {/* Barre de contrôle agrandie pour la projection */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white border border-slate-200 p-3.5 shadow-xs">
        <div className="flex flex-wrap gap-2">
          {DEMO_QUERIES.map((q, idx) => (
            <button
              key={q.label}
              type="button"
              onClick={() => handleSelectQuery(idx)}
              className={`px-4 py-2 rounded-xl text-sm sm:text-base font-bold transition-colors cursor-pointer ${
                selectedIdx === idx
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {q.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex rounded-xl bg-slate-100 p-1">
            <button
              id="demo2-toggle-raw"
              type="button"
              onClick={() => setViewMode('raw')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-all cursor-pointer ${
                viewMode === 'raw'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <FileText className="w-4 h-4" />
              <span>Réponse texte brut</span>
            </button>
            <button
              id="demo2-toggle-a2ui"
              type="button"
              onClick={() => setViewMode('a2ui')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-all cursor-pointer ${
                viewMode === 'a2ui'
                  ? 'bg-rose-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
              <span>Interface standardisée</span>
            </button>
          </div>

          <button
            id="demo2-toggle-json"
            type="button"
            onClick={() => setShowJson((v) => !v)}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-bold cursor-pointer transition-colors ${
              showJson
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Code2 className="w-4 h-4" />
            <span>Voir le JSON</span>
          </button>
        </div>
      </div>

      {/* Zone de rendu pleine largeur */}
      <div className={`grid gap-5 ${showJson && data ? 'lg:grid-cols-12' : 'grid-cols-1'}`}>
        <div
          className={`${showJson && data ? 'lg:col-span-7' : ''} rounded-3xl bg-white border border-slate-200 p-6 shadow-xs min-h-[310px] flex flex-col`}
        >
          <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-100">
            <span className="text-sm font-extrabold uppercase tracking-wider text-slate-500">
              {viewMode === 'a2ui'
                ? 'Interface standardisée — Composants réutilisables pré-validés'
                : 'Ancienne approche — Pavé de texte brut'}
            </span>
            {data && (
              <span className="text-xs font-mono font-semibold text-slate-500">
                API {data.source === 'fallback' ? 'démo locale' : data.source} · {data.latencyMs} ms
              </span>
            )}
          </div>

          {error ? (
            <div className="flex-1 flex flex-col items-center justify-center gap-3 text-center">
              <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm font-semibold text-rose-700">
                {error}
              </div>
              <button
                type="button"
                onClick={() => {
                  const q = DEMO_QUERIES[selectedIdx];
                  void loadDemo(q.provider, q.query);
                }}
                className="px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-bold cursor-pointer"
              >
                Réessayer
              </button>
            </div>
          ) : loading || !data ? (
            <div className="flex-1 flex items-center justify-center gap-2 text-base text-slate-500">
              <RefreshCw className="w-5 h-5 animate-spin" />
              <span>Appel de l’API réelle en cours…</span>
            </div>
          ) : viewMode === 'raw' ? (
            <div className="rounded-2xl bg-slate-50 border border-slate-200 p-6 text-lg text-slate-700 leading-relaxed">
              {data.rawTextWall}
            </div>
          ) : (
            <div className={showJson ? 'w-full' : 'w-full max-w-4xl'}>
              <A2UIRenderer
                payload={data.a2ui}
                showSecurityBadge
                onAction={(actionPayload) => {
                  const nextIdx = (selectedIdx + 1) % DEMO_QUERIES.length;
                  const cleanTarget = actionPayload.split(' ').pop() || DEMO_QUERIES[nextIdx].query;
                  void loadDemo(data.provider, cleanTarget);
                }}
              />
            </div>
          )}
        </div>

        {showJson && data && (
          <div className="lg:col-span-5 rounded-3xl bg-slate-900 text-slate-100 p-5 flex flex-col max-h-[460px]">
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-800">
              <span className="text-sm font-bold text-emerald-400 inline-flex items-center gap-2">
                <ShieldCheck className="w-4 h-4" />
                Description JSON des composants (vérifiée)
              </span>
              <span className="text-xs font-mono text-slate-400">
                0 code injecté
              </span>
            </div>
            <pre className="text-xs sm:text-sm font-mono text-sky-200 overflow-auto flex-1 leading-relaxed">
              {JSON.stringify(data.a2ui, null, 2)}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
}
