import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Bot,
  RotateCcw,
  Send,
  Sparkles,
  User,
} from 'lucide-react';
import {
  fetchPlayableBot,
  sendPlayableBotMessage,
  type PlayChatResponse,
  type PublicPlayableBot,
} from '../lib/api';
import { A2UIRenderer } from './a2ui/A2UIRenderer';

interface PlayBotPageProps {
  shareId: string;
  version?: string;
}

interface MobileChatMessage {
  id: string;
  role: 'user' | 'bot';
  text?: string;
  response?: PlayChatResponse;
  error?: string;
}

const VISITOR_NAME_KEY = 'botlab.mobileVisitorName';

function loadVisitorName(): string {
  try {
    return localStorage.getItem(VISITOR_NAME_KEY) || '';
  } catch {
    return '';
  }
}

function saveVisitorName(name: string): void {
  try {
    localStorage.setItem(VISITOR_NAME_KEY, name.trim());
  } catch {
    // ignore
  }
}

/**
 * Page mobile dédiée (/play/:id) ouverte via QR Code.
 * Interface 100 % chat tactile (composants A2UI + suggestions), sans éditeur ni PIN.
 */
export function PlayBotPage({ shareId, version }: PlayBotPageProps) {
  const [bot, setBot] = useState<PublicPlayableBot | null>(null);
  const [loadingBot, setLoadingBot] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [visitorName, setVisitorName] = useState<string>(() => loadVisitorName());
  const [editingName, setEditingName] = useState(false);

  const [messages, setMessages] = useState<MobileChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);

  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoadingBot(true);
    setLoadError(null);
    void fetchPlayableBot(shareId)
      .then((data) => {
        if (!cancelled) setBot(data);
      })
      .catch((err) => {
        if (!cancelled) {
          setLoadError(
            err instanceof Error
              ? err.message
              : 'Impossible de charger ce bot partagé.',
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingBot(false);
      });
    return () => {
      cancelled = true;
    };
  }, [shareId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const completedTurns = messages.filter((m) => m.role === 'user').length;
  const isWelcomeStage = Boolean(bot?.hasWelcomeBeforeRouter && completedTurns === 0);

  const handleSend = async (text: string) => {
    const clean = text.trim();
    if (!clean || sending || !bot) return;

    const nextTurn = completedTurns + 1;
    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, role: 'user', text: clean },
    ]);
    setSending(true);

    try {
      const resp = await sendPlayableBotMessage(bot.id, {
        message: clean,
        visitorName: visitorName.trim() || 'Invité',
        conversationTurn: nextTurn,
      });

      const hasReply = Boolean(
        resp.a2ui ||
          (resp.replyMessages && resp.replyMessages.length > 0) ||
          (resp.replyText && resp.replyText.trim().length > 0) ||
          (resp.replySuggestions && resp.replySuggestions.length > 0),
      );

      if (hasReply) {
        setMessages((prev) => [
          ...prev,
          { id: `b-${Date.now()}`, role: 'bot', response: resp },
        ]);
      }
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'bot',
          error:
            err instanceof Error
              ? err.message
              : 'Impossible de joindre le bot pour le moment.',
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!draft.trim() || sending) return;
    const toSend = draft.trim();
    setDraft('');
    void handleSend(toSend);
  };

  if (loadingBot) {
    return (
      <div className="min-h-[100dvh] bg-slate-50 flex flex-col items-center justify-center p-6 text-center space-y-3">
        <div className="w-10 h-10 rounded-full border-2 border-blue-200 border-t-blue-600 animate-spin" />
        <p className="text-sm font-semibold text-slate-600">
          Chargement du bot…
        </p>
      </div>
    );
  }

  if (loadError || !bot) {
    return (
      <div className="min-h-[100dvh] bg-slate-50 flex flex-col items-center justify-center p-6">
        <div className="w-full max-w-sm rounded-2xl bg-white border border-slate-200 p-6 text-center space-y-4 shadow-xs">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto">
            <AlertCircle className="w-6 h-6" />
          </div>
          <div className="space-y-1.5">
            <h1 className="font-extrabold text-base text-slate-900">
              Bot introuvable
            </h1>
            <p className="text-xs text-slate-600 leading-relaxed">
              {loadError ||
                'Ce lien de partage a expiré ou le serveur a redémarré.'}
            </p>
          </div>
          <p className="text-[11px] text-slate-400">
            Demande à son créateur d’afficher un nouveau QR Code depuis BotLab.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-[100dvh] bg-slate-100 flex justify-center overflow-hidden">
      <div className="w-full max-w-lg h-full bg-white sm:border-x sm:border-slate-200 flex flex-col shadow-sm">
        {/* En-tête mobile */}
        <header className="px-4 py-3 border-b border-slate-200 bg-white flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
              <Bot className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h1 className="font-extrabold text-sm text-slate-900 truncate">
                {bot.botName}
              </h1>
              <p className="text-[11px] text-slate-500 truncate">
                Créé par <strong className="text-slate-700">{bot.author}</strong> · BotLab
                {version ? ` v${version}` : ''}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setEditingName((v) => !v)}
              className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
              title="Définir ton prénom"
            >
              <User className="w-3.5 h-3.5 text-blue-600" />
              <span className="max-w-[72px] truncate">
                {visitorName.trim() || 'Prénom'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setMessages([])}
              title="Recommencer la discussion"
              className="p-2 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Saisie rapide du prénom (optionnel pour personnaliser {{name}}) */}
        {editingName && (
          <div className="px-4 py-2.5 bg-blue-50/70 border-b border-blue-200 flex items-center gap-2 shrink-0">
            <input
              type="text"
              value={visitorName}
              onChange={(e) => {
                setVisitorName(e.target.value);
                saveVisitorName(e.target.value);
              }}
              placeholder="Entre ton prénom…"
              maxLength={32}
              className="flex-1 px-3 py-1.5 rounded-lg border border-blue-200 bg-white text-sm focus:outline-none focus:border-blue-500"
            />
            <button
              type="button"
              onClick={() => setEditingName(false)}
              className="px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-bold cursor-pointer"
            >
              OK
            </button>
          </div>
        )}

        {/* Statut de conversation (si Accueil avant Routeur) */}
        {bot.hasWelcomeBeforeRouter && (
          <div
            className={`px-4 py-1.5 border-b text-[11px] flex items-center justify-between gap-2 shrink-0 ${
              isWelcomeStage
                ? 'bg-blue-50/80 border-blue-200 text-blue-900'
                : 'bg-emerald-50/80 border-emerald-200 text-emerald-900'
            }`}
          >
            <span className="font-bold">
              {isWelcomeStage
                ? 'Étape 1/2 · Accueil'
                : 'Étape 2/2 · En discussion'}
            </span>
            <span className="text-[10px] opacity-80">
              {isWelcomeStage ? 'Envoie un 1er message' : 'Pose tes questions'}
            </span>
          </div>
        )}

        {/* Fil de discussion mobile */}
        <main className="flex-1 overflow-y-auto px-4 py-4 space-y-3 bg-slate-50/80">
          {messages.length === 0 && (
            <div className="rounded-2xl bg-white border border-slate-200 p-5 text-center space-y-3 my-4 shadow-xs">
              <div className="w-11 h-11 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
                <Sparkles className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <div className="font-extrabold text-sm text-slate-900">
                  Bonjour, je suis {bot.botName}
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {bot.welcomePrompt}
                </p>
              </div>
            </div>
          )}

          {messages.map((msg) =>
            msg.role === 'user' ? (
              <div key={msg.id} className="flex justify-end">
                <div className="max-w-[84%] rounded-2xl rounded-br-md bg-blue-600 text-white px-4 py-2.5 text-sm font-medium shadow-xs">
                  {msg.text}
                </div>
              </div>
            ) : (
              <div key={msg.id} className="max-w-[92%]">
                <div className="rounded-2xl rounded-bl-md bg-white border border-slate-200 p-3.5 shadow-xs space-y-2.5">
                  {msg.error ? (
                    <p className="text-xs font-medium text-rose-600">
                      {msg.error}
                    </p>
                  ) : msg.response?.a2ui ? (
                    <A2UIRenderer
                      payload={msg.response.a2ui}
                      onAction={(payload) => void handleSend(payload)}
                    />
                  ) : msg.response?.replyMessages &&
                    msg.response.replyMessages.length > 0 ? (
                    <div className="space-y-2.5 divide-y divide-slate-100">
                      {msg.response.replyMessages.map((item, mIdx) => (
                        <div
                          key={mIdx}
                          className={mIdx > 0 ? 'pt-2.5 space-y-2' : 'space-y-2'}
                        >
                          {item.imageUrl && (
                            <img
                              src={item.imageUrl}
                              alt={item.text || 'Image envoyée par le bot'}
                              loading="lazy"
                              className="w-full max-h-64 object-cover rounded-xl border border-slate-200 bg-slate-100"
                            />
                          )}
                          {item.videoUrl && (
                            <video
                              src={item.videoUrl}
                              controls
                              playsInline
                              preload="metadata"
                              className="w-full max-h-64 rounded-xl border border-slate-200 bg-slate-900"
                            />
                          )}
                          {item.text && (
                            <p className="text-sm text-slate-800 leading-relaxed whitespace-pre-wrap">
                              {item.text}
                            </p>
                          )}
                          {item.suggestions && item.suggestions.length > 0 && (
                            <div className="flex flex-wrap gap-1.5">
                              {item.suggestions.map((suggestion, sIdx) => (
                                <button
                                  key={`${suggestion}-${sIdx}`}
                                  type="button"
                                  disabled={sending}
                                  onClick={() => void handleSend(suggestion)}
                                  className="px-3 py-1.5 rounded-xl border border-blue-200 bg-blue-50/70 active:bg-blue-100 text-blue-800 text-xs font-bold cursor-pointer disabled:opacity-50"
                                >
                                  {suggestion}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {msg.response?.replyText && (
                        <p className="text-sm text-slate-800 leading-relaxed whitespace-pre-wrap">
                          {msg.response.replyText}
                        </p>
                      )}
                      {msg.response?.replySuggestions &&
                        msg.response.replySuggestions.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {msg.response.replySuggestions.map((s, idx) => (
                              <button
                                key={`${s}-${idx}`}
                                type="button"
                                disabled={sending}
                                onClick={() => void handleSend(s)}
                                className="px-3 py-1.5 rounded-xl border border-blue-200 bg-blue-50/70 active:bg-blue-100 text-blue-800 text-xs font-bold cursor-pointer disabled:opacity-50"
                              >
                                {s}
                              </button>
                            ))}
                          </div>
                        )}
                    </div>
                  )}
                </div>
              </div>
            ),
          )}

          {sending && (
            <div className="rounded-2xl bg-white border border-slate-200 px-4 py-2.5 text-xs text-slate-500 inline-flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-blue-500 animate-bounce" />
              <span>{bot.botName} réfléchit…</span>
            </div>
          )}

          <div ref={bottomRef} />
        </main>

        {/* Zone de saisie tactile (16px pour éviter le zoom iOS) */}
        <footer className="p-3 border-t border-slate-200 bg-white space-y-2 shrink-0 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          {bot.sampleMessages.length > 0 && messages.length === 0 && (
            <div className="flex flex-wrap gap-1.5">
              {bot.sampleMessages.map((sample) => (
                <button
                  key={sample}
                  type="button"
                  disabled={sending}
                  onClick={() => void handleSend(sample)}
                  className="px-3 py-1.5 rounded-full bg-slate-100 active:bg-blue-50 text-slate-700 text-xs font-semibold cursor-pointer disabled:opacity-50"
                >
                  {sample}
                </button>
              ))}
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex items-center gap-2">
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={`Écris à ${bot.botName}…`}
              maxLength={280}
              className="flex-1 px-4 py-2.5 rounded-xl border border-slate-300 text-base focus:outline-none focus:ring-2 focus:ring-blue-500/25 focus:border-blue-500"
            />
            <button
              type="submit"
              disabled={sending || !draft.trim()}
              aria-label="Envoyer"
              className="w-11 h-11 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white flex items-center justify-center shrink-0 cursor-pointer transition-colors"
            >
              <Send className="w-5 h-5" />
            </button>
          </form>
        </footer>
      </div>
    </div>
  );
}
