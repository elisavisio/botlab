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
          : 'Impossible de charger la démo A2UI.',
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
    <div className="w-full space-y-4">
      {/* Barre de contrôle : choix de requête + bascule Texte brut vs A2UI + Voir le JSON */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white border border-slate-200 p-3 shadow-xs">
        <div className="flex flex-wrap gap-1.5">
          {DEMO_QUERIES.map((q, idx) => (
            <button
              key={q.label}
              type="button"
              onClick={() => handleSelectQuery(idx)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                selectedIdx === idx
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {q.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {/* Bascule Texte brut vs A2UI */}
          <div className="inline-flex rounded-xl bg-slate-100 p-1">
            <button
              id="demo2-toggle-raw"
              type="button"
              onClick={() => setViewMode('raw')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                viewMode === 'raw'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Réponse texte brut</span>
            </button>
            <button
              id="demo2-toggle-a2ui"
              type="button"
              onClick={() => setViewMode('a2ui')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                viewMode === 'a2ui'
                  ? 'bg-rose-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Réponse A2UI</span>
            </button>
          </div>

          <button
            id="demo2-toggle-json"
            type="button"
            onClick={() => setShowJson((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold cursor-pointer transition-colors ${
              showJson
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Code2 className="w-3.5 h-3.5" />
            <span>Voir le JSON A2UI</span>
          </button>
        </div>
      </div>

      {/* Zone de rendu */}
      <div className={`grid gap-4 ${showJson && data ? 'lg:grid-cols-12' : 'grid-cols-1'}`}>
        <div
          className={`${showJson && data ? 'lg:col-span-7' : ''} rounded-2xl bg-white border border-slate-200 p-5 shadow-xs min-h-[290px] flex flex-col`}
        >
          <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-100">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              {viewMode === 'a2ui'
                ? 'Rendu A2UI — Composants natifs pré-validés'
                : 'Ancienne approche — Pavé de texte brut'}
            </span>
            {data && (
              <span className="text-[11px] font-mono text-slate-500">
                API {data.source} · {data.latencyMs} ms
              </span>
            )}
          </div>

          {error ? (
            <div className="flex-1 flex flex-col items-center justify-center gap-3 text-center">
              <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs font-semibold text-rose-700">
                {error}
              </div>
              <button
                type="button"
                onClick={() => {
                  const q = DEMO_QUERIES[selectedIdx];
                  void loadDemo(q.provider, q.query);
                }}
                className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-bold cursor-pointer"
              >
                Réessayer
              </button>
            </div>
          ) : loading || !data ? (
            <div className="flex-1 flex items-center justify-center gap-2 text-sm text-slate-500">
              <RefreshCw className="w-4 h-4 animate-spin" />
              <span>Appel de l’API réelle en cours…</span>
            </div>
          ) : viewMode === 'raw' ? (
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 text-sm text-slate-700 leading-relaxed">
              {data.rawTextWall}
            </div>
          ) : (
            <div className={showJson ? 'w-full' : 'w-full max-w-3xl'}>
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
          <div className="lg:col-span-5 rounded-2xl bg-slate-900 text-slate-100 p-4 flex flex-col max-h-[370px]">
            <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-800">
              <span className="text-xs font-bold text-emerald-400 inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4" />
                JSON déclaratif A2UI (validé Zod)
              </span>
              <span className="text-[11px] font-mono text-slate-400">
                0 HTML / 0 JS
              </span>
            </div>
            <pre className="text-[11px] font-mono text-sky-200 overflow-auto flex-1 leading-relaxed">
              {JSON.stringify(data.a2ui, null, 2)}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
}
