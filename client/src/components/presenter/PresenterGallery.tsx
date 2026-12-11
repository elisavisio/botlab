import { useCallback, useEffect, useState } from 'react';
import {
  API_PROVIDER_META,
  computeArchitectScore,
  type SharedBoardEntry,
} from '@shared/bot';
import {
  Bot,
  Clock,
  FlaskConical,
  GitBranch,
  Globe,
  LayoutGrid,
  Presentation,
  QrCode,
  RefreshCw,
  Sparkles,
  Star,
  Users,
} from 'lucide-react';
import {
  ApiHttpError,
  fetchSubmissions,
  type ServerConfig,
} from '../../lib/api';
import { ShareQrModal } from '../ShareQrModal';

interface PresenterGalleryProps {
  serverConfig: ServerConfig | null;
  onGoSlides: () => void;
  onLaunchDemoStudio: () => void;
  onCrashTestBot: (entry: SharedBoardEntry) => void;
  onAuthExpired: () => void;
}

function formatTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString('fr-FR', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return '';
  }
}

/**
 * Onglet « Bots des élèves » (/presenter/gallery).
 * Liste les bots stockés en RAM (Map limitée aux 30 derniers) pour les ouvrir
 * et les crash-tester en 1 clic au vidéoprojecteur.
 */
export function PresenterGallery({
  serverConfig,
  onGoSlides,
  onLaunchDemoStudio,
  onCrashTestBot,
  onAuthExpired,
}: PresenterGalleryProps) {
  const [items, setItems] = useState<SharedBoardEntry[]>([]);
  const [maxItems, setMaxItems] = useState(30);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [qrEntry, setQrEntry] = useState<SharedBoardEntry | null>(null);

  const loadGallery = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const resp = await fetchSubmissions();
      setItems(resp.items);
      setMaxItems(resp.maxItems);
    } catch (err) {
      if (err instanceof ApiHttpError && err.status === 401) {
        onAuthExpired();
        return;
      }
      setError(
        err instanceof Error
          ? err.message
          : 'Impossible de charger la galerie des élèves.',
      );
    } finally {
      setLoading(false);
    }
  }, [onAuthExpired]);

  useEffect(() => {
    void loadGallery();
  }, [loadGallery]);

  return (
    <div className="min-h-screen h-screen bg-slate-50 flex flex-col overflow-hidden">
      {/* En-tête unifié Mode Animateur */}
      <header className="h-14 border-b border-slate-200 bg-white px-5 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-slate-900 text-white flex items-center justify-center">
              <Bot className="w-4 h-4 text-sky-400" />
            </div>
            <span className="font-extrabold text-sm text-slate-900">BotLab</span>
            <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
              Animateur
            </span>
            {serverConfig?.version && (
              <span
                title={
                  serverConfig.buildSha
                    ? `Build ${serverConfig.buildSha}`
                    : undefined
                }
                className="text-[11px] font-mono font-semibold text-slate-400"
              >
                v{serverConfig.version}
                {serverConfig.buildSha ? ` · ${serverConfig.buildSha}` : ''}
              </span>
            )}
          </div>

          <nav className="inline-flex rounded-xl bg-slate-100 p-1 ml-2">
            <button
              id="nav-presenter-slides"
              type="button"
              onClick={onGoSlides}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              <Presentation className="w-3.5 h-3.5" />
              <span>Slides (9)</span>
            </button>
            <button
              id="nav-presenter-gallery"
              type="button"
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold bg-white text-slate-900 shadow-xs cursor-pointer"
            >
              <Users className="w-3.5 h-3.5 text-blue-600" />
              <span>Bots des élèves</span>
              <span className="font-mono text-[11px] px-1.5 py-0.2 rounded-full bg-blue-100 text-blue-700">
                {items.length}
              </span>
            </button>
          </nav>
        </div>

        <div className="flex items-center gap-2.5">
          {serverConfig?.demoMode && (
            <span className="hidden md:inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
              <Sparkles className="w-3 h-3" />
              Mode Démo locale
            </span>
          )}
          <button
            id="btn-refresh-gallery"
            type="button"
            onClick={() => void loadGallery()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Actualiser</span>
          </button>
          <button
            id="btn-presenter-demo-studio"
            type="button"
            onClick={onLaunchDemoStudio}
            className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer transition-colors"
          >
            Studio de démo
          </button>
        </div>
      </header>

      {/* Contenu Galerie */}
      <main className="flex-1 overflow-y-auto px-6 py-6">
        <div className="max-w-6xl mx-auto space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-blue-600">
                Galerie temps réel en RAM (max {maxItems} bots)
              </p>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
                Bots soumis par les élèves
              </h1>
              <p className="text-sm text-slate-600 mt-0.5">
                Ouvre n’importe quel bot en 1 clic pour le tester au vidéoprojecteur (phrases pièges, « Voir sous le capot », score Architecte).
              </p>
            </div>
          </div>

          {error && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs font-semibold text-rose-700">
              {error}
            </div>
          )}

          {loading && items.length === 0 ? (
            <div className="rounded-2xl bg-white border border-slate-200 p-12 text-center text-sm text-slate-500 flex items-center justify-center gap-2">
              <RefreshCw className="w-4 h-4 animate-spin" />
              <span>Chargement des bots des élèves…</span>
            </div>
          ) : items.length === 0 ? (
            <div className="rounded-2xl bg-white border border-dashed border-slate-300 p-12 text-center space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
                <Users className="w-6 h-6" />
              </div>
              <h2 className="font-extrabold text-base text-slate-900">
                Aucun bot partagé pour le moment
              </h2>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Dès qu’un élève clique sur <strong>« Partager au tableau »</strong> dans son Studio, son bot apparaît automatiquement ici.
              </p>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {items.map((entry) => {
                const score = computeArchitectScore(entry.flow);
                const allLeaves = [
                  ...entry.flow.rootBlocks,
                  ...(entry.flow.decision
                    ? entry.flow.decision.branches.flatMap((b) => b.blocks)
                    : []),
                ];
                const apis = Array.from(
                  new Set(
                    allLeaves
                      .filter((b) => b.type === 'api')
                      .map((b) => API_PROVIDER_META[b.provider].shortLabel),
                  ),
                );
                const hasA2UI = allLeaves.some((b) => b.type === 'a2ui');
                const hasMedia = allLeaves.some(
                  (b) => b.type === 'image' || b.type === 'video',
                );

                return (
                  <div
                    key={entry.id}
                    className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs flex flex-col justify-between gap-4 hover:border-blue-300 transition-colors"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h2 className="font-extrabold text-base text-slate-900 truncate">
                            {entry.botName}
                          </h2>
                          <div className="flex items-center gap-2 text-xs text-slate-500 mt-0.5">
                            <span>
                              par <strong className="text-slate-800">{entry.author}</strong>
                            </span>
                            <span>·</span>
                            <span className="inline-flex items-center gap-1 font-mono text-[11px]">
                              <Clock className="w-3 h-3" />
                              {formatTime(entry.sharedAt)}
                            </span>
                          </div>
                        </div>

                        <span className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 font-mono text-xs font-extrabold">
                          <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                          {score.totalStars}/20
                        </span>
                      </div>

                      {/* Résumé d'architecture */}
                      <div className="flex flex-wrap gap-1.5 text-[11px] font-semibold">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200">
                          <GitBranch className="w-3 h-3" />
                          {entry.flow.decision
                            ? (entry.flow.decision.mode ?? 'ai') === 'rules'
                              ? `Règles (${entry.flow.decision.branches.length} branches)`
                              : `Décision IA (${entry.flow.decision.branches.length} branches · ${Math.round(
                                  entry.flow.decision.confidenceThreshold * 100,
                                )} %)`
                            : 'Sans aiguillage'}
                        </span>
                        {apis.length > 0 && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200">
                            <Globe className="w-3 h-3" />
                            {apis.join(', ')}
                          </span>
                        )}
                        {hasMedia && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-teal-50 text-teal-800 border border-teal-200">
                            Image / Vidéo
                          </span>
                        )}
                        {hasA2UI && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-50 text-rose-800 border border-rose-200">
                            <LayoutGrid className="w-3 h-3" />
                            Interface
                          </span>
                        )}
                      </div>

                      {score.badges.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {score.badges.map((badge) => (
                            <span
                              key={badge}
                              className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700"
                            >
                              ★ {badge}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onCrashTestBot(entry)}
                        className="btn-crashtest-bot flex-1 py-2.5 px-3 rounded-xl bg-slate-900 hover:bg-blue-600 text-white text-xs font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
                      >
                        <FlaskConical className="w-4 h-4" />
                        <span>Tester au tableau</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setQrEntry(entry)}
                        title="Afficher le QR Code mobile au tableau"
                        className="py-2.5 px-3 rounded-xl bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-800 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors shrink-0"
                      >
                        <QrCode className="w-4 h-4" />
                        <span>QR Code</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>

      <ShareQrModal
        open={Boolean(qrEntry)}
        botName={qrEntry?.botName || 'Bot'}
        author={qrEntry?.author || 'Élève'}
        shareUrl={
          qrEntry ? `${window.location.origin}/play/${qrEntry.id}` : null
        }
        onClose={() => setQrEntry(null)}
      />
    </div>
  );
}
