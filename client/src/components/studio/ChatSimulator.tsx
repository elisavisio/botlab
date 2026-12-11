import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { BotExecutionResult, BotFlow } from '@shared/bot';
import {
  Bot,
  Cpu,
  QrCode,
  RotateCcw,
  Send,
  Sparkles,
  User,
} from 'lucide-react';
import { A2UIRenderer } from '../a2ui/A2UIRenderer';

export interface ChatMessage {
  id: string;
  role: 'user' | 'bot';
  text?: string;
  execution?: BotExecutionResult;
  error?: string;
}

interface ChatSimulatorProps {
  flow: BotFlow;
  studentName: string;
  messages: ChatMessage[];
  completedTurns?: number;
  loading: boolean;
  showUnderTheHood: boolean;
  onSendMessage: (message: string, fromA2UIButton?: boolean) => void;
  onResetChat: () => void;
  onInspectExecution: (execution: BotExecutionResult) => void;
  onOpenQrShare?: () => void;
}

export function ChatSimulator({
  flow,
  messages,
  completedTurns = 0,
  loading,
  showUnderTheHood,
  onSendMessage,
  onResetChat,
  onInspectExecution,
  onOpenQrShare,
}: ChatSimulatorProps) {
  const [draft, setDraft] = useState('');
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const hasWelcomeBeforeRouter =
    flow.decision !== null &&
    flow.rootBlocks.some(
      (b) => b.type === 'text' && (b.trigger ?? 'auto') !== 'always',
    );
  const isWelcomeStage = hasWelcomeBeforeRouter && completedTurns === 0;

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!draft.trim() || loading) return;
    onSendMessage(draft.trim(), false);
    setDraft('');
  };

  return (
    <aside className="w-[360px] xl:w-[410px] border-l border-slate-200 bg-white flex flex-col shrink-0 overflow-hidden">
      {/* En-tête Simulateur */}
      <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
            <Bot className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h2 className="font-extrabold text-sm text-slate-900 truncate">
              Simulateur de Chat
            </h2>
            <p className="text-[11px] text-slate-500 truncate">
              Teste « {flow.name} » en direct
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {onOpenQrShare && (
            <button
              id="btn-chat-qr-mobile"
              type="button"
              onClick={onOpenQrShare}
              title="Scanner sur smartphone (QR Code)"
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-700 text-[11px] font-bold cursor-pointer transition-colors"
            >
              <QrCode className="w-3.5 h-3.5" />
              <span>QR</span>
            </button>
          )}
          <button
            type="button"
            onClick={onResetChat}
            title="Effacer la conversation (repart à l’accueil)"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Statut de conversation (visible quand un bloc Accueil précède le Routeur) */}
      {hasWelcomeBeforeRouter && (
        <div
          className={`px-3.5 py-2 border-b text-[11px] flex items-center justify-between gap-2 ${
            isWelcomeStage
              ? 'bg-blue-50/80 border-blue-200 text-blue-900'
              : 'bg-emerald-50/80 border-emerald-200 text-emerald-900'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`w-2 h-2 rounded-full shrink-0 ${
                isWelcomeStage ? 'bg-blue-500' : 'bg-emerald-500'
              }`}
            />
            <span className="font-bold truncate">
              {isWelcomeStage
                ? 'État : 1/2 · Accueil'
                : 'État : 2/2 · En discussion'}
            </span>
          </div>
          <span className="text-[10px] opacity-80 shrink-0">
            {isWelcomeStage ? '1er msg → Accueil' : 'Messages → Routeur'}
          </span>
        </div>
      )}

      {/* Fil de messages */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-slate-50/70">
        {messages.length === 0 && (
          <div className="rounded-2xl bg-white border border-slate-200 p-4 text-center space-y-3 my-4">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
              <Sparkles className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <div className="font-bold text-sm text-slate-900">
                Bonjour, je suis {flow.name.trim() || 'ton bot'}
              </div>
              <p className="text-xs text-slate-500">
                {flow.input.welcomePrompt}
              </p>
            </div>
          </div>
        )}

        {messages.map((msg) =>
          msg.role === 'user' ? (
            <div key={msg.id} className="flex justify-end">
              <div className="max-w-[85%] rounded-2xl rounded-br-md bg-blue-600 text-white px-3.5 py-2 text-xs font-medium shadow-xs flex items-start gap-2">
                <span>{msg.text}</span>
                <User className="w-3.5 h-3.5 shrink-0 opacity-75 mt-0.5" />
              </div>
            </div>
          ) : (
            <div key={msg.id} className="space-y-1.5">
              <div className="rounded-2xl rounded-bl-md bg-white border border-slate-200 p-3 shadow-xs space-y-2.5">
                {msg.error ? (
                  <p className="text-xs font-medium text-rose-600">{msg.error}</p>
                ) : msg.execution?.a2ui ? (
                  <A2UIRenderer
                    payload={msg.execution.a2ui}
                    onAction={(payload) => onSendMessage(payload, true)}
                  />
                ) : msg.execution?.replyMessages &&
                  msg.execution.replyMessages.length > 0 ? (
                  <div className="space-y-2.5 divide-y divide-slate-100">
                    {msg.execution.replyMessages.map((item, mIdx) => (
                      <div
                        key={mIdx}
                        className={mIdx > 0 ? 'pt-2.5 space-y-2' : 'space-y-2'}
                      >
                        {item.imageUrl && (
                          <img
                            src={item.imageUrl}
                            alt={item.text || 'Image envoyée par le bot'}
                            loading="lazy"
                            className="w-full max-h-56 object-cover rounded-xl border border-slate-200 bg-slate-100"
                          />
                        )}
                        {item.videoUrl && (
                          <video
                            src={item.videoUrl}
                            controls
                            playsInline
                            preload="metadata"
                            className="w-full max-h-56 rounded-xl border border-slate-200 bg-slate-900"
                          />
                        )}
                        {item.text && (
                          <p className="text-xs text-slate-800 leading-relaxed whitespace-pre-wrap">
                            {item.text}
                          </p>
                        )}
                        {item.suggestions && item.suggestions.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {item.suggestions.map((suggestion, sIdx) => (
                              <button
                                key={`${suggestion}-${sIdx}`}
                                type="button"
                                disabled={loading}
                                onClick={() => onSendMessage(suggestion, false)}
                                className="px-2.5 py-1 rounded-lg border border-blue-200 bg-blue-50/70 hover:bg-blue-100 text-blue-800 text-[11px] font-bold transition-colors cursor-pointer disabled:opacity-50"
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
                  <div className="space-y-2.5">
                    {(msg.execution?.replyText || msg.text) && (
                      <p className="text-xs text-slate-800 leading-relaxed whitespace-pre-wrap">
                        {msg.execution?.replyText || msg.text}
                      </p>
                    )}
                    {msg.execution?.replySuggestions &&
                      msg.execution.replySuggestions.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {msg.execution.replySuggestions.map((suggestion, idx) => (
                            <button
                              key={`${suggestion}-${idx}`}
                              type="button"
                              disabled={loading}
                              onClick={() => onSendMessage(suggestion, false)}
                              className="px-2.5 py-1 rounded-lg border border-blue-200 bg-blue-50/70 hover:bg-blue-100 text-blue-800 text-[11px] font-bold transition-colors cursor-pointer disabled:opacity-50"
                            >
                              {suggestion}
                            </button>
                          ))}
                        </div>
                      )}
                  </div>
                )}

                {/* Barre d'action Sous le capot (activée à partir de la Mission 2) */}
                {msg.execution && showUnderTheHood && (
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                    <span className="text-[10px] font-mono text-slate-400">
                      {msg.execution.metrics.totalLatencyMs} ms ·{' '}
                      {msg.execution.metrics.totalOutputTokens} tok. out
                    </span>
                    <button
                      type="button"
                      onClick={() => onInspectExecution(msg.execution!)}
                      className="btn-under-the-hood inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold cursor-pointer transition-colors"
                    >
                      <Cpu className="w-3 h-3" />
                      <span>Voir sous le capot</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          ),
        )}

        {loading && (
          <div className="rounded-2xl bg-white border border-slate-200 px-3.5 py-2.5 text-xs text-slate-500 inline-flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-blue-500 animate-bounce" />
            <span>Exécution des blocs du bot…</span>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Suggestions rapides + Zone de saisie */}
      <div className="p-3 border-t border-slate-200 bg-white space-y-2">
        {flow.input.sampleMessages.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {flow.input.sampleMessages.map((sample) => (
              <button
                key={sample}
                type="button"
                disabled={loading}
                onClick={() => onSendMessage(sample, false)}
                className="px-2.5 py-1 rounded-full bg-slate-100 hover:bg-blue-50 hover:text-blue-700 text-slate-700 text-[11px] font-semibold transition-colors cursor-pointer disabled:opacity-50"
              >
                {sample}
              </button>
            ))}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex gap-2">
          <input
            id="studio-chat-input"
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Écris un message au bot…"
            maxLength={280}
            className="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/25 focus:border-blue-500"
          />
          <button
            id="studio-chat-send"
            type="submit"
            disabled={loading || !draft.trim()}
            className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white cursor-pointer transition-colors flex items-center justify-center"
            aria-label="Envoyer"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </aside>
  );
}
