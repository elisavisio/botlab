import { useState, type FormEvent } from 'react';
import { Bot, KeyRound, Lock, Presentation } from 'lucide-react';
import { verifyPresenterPin } from '../../lib/api';
import { savePresenterPin } from '../../lib/storage';

interface PresenterGateProps {
  onUnlocked: () => void;
}

/**
 * Écran de verrouillage réservé à l'animateur (/presenter*).
 * Affiché uniquement lorsque PRESENTER_PIN est défini dans .env.
 */
export function PresenterGate({ onUnlocked }: PresenterGateProps) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!pin.trim()) {
      setError('Entre le code PIN animateur défini dans PRESENTER_PIN.');
      return;
    }

    setChecking(true);
    setError(null);
    try {
      await verifyPresenterPin(pin.trim());
      savePresenterPin(pin.trim());
      onUnlocked();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Code PIN animateur incorrect.');
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-6">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-2xl bg-white border border-slate-200 p-7 shadow-xl space-y-5"
      >
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-slate-900 text-white flex items-center justify-center shrink-0">
            <Presentation className="w-5 h-5 text-sky-400" />
          </div>
          <div>
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
              <Bot className="w-3.5 h-3.5 text-blue-600" />
              <span>BotLab · Espace Animateur</span>
            </div>
            <h1 className="text-lg font-extrabold text-slate-900">
              Accès protégé par code PIN
            </h1>
          </div>
        </div>

        <p className="text-xs text-slate-600 leading-relaxed">
          Cette zone donne accès aux 9 slides de projection, au Studio de démonstration et à la galerie des bots soumis par les élèves.
        </p>

        <div>
          <label
            htmlFor="presenter-pin-input"
            className="block text-xs font-bold text-slate-700 mb-1.5"
          >
            Code PIN animateur (<code className="font-mono">PRESENTER_PIN</code>)
          </label>
          <div className="relative">
            <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              id="presenter-pin-input"
              type="password"
              autoFocus
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder="Saisis le code animateur…"
              maxLength={32}
              className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-slate-900/20 focus:border-slate-900"
            />
          </div>
        </div>

        {error && (
          <div className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700">
            {error}
          </div>
        )}

        <button
          id="btn-unlock-presenter"
          type="submit"
          disabled={checking}
          className="w-full py-3 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
        >
          <Lock className="w-4 h-4" />
          <span>{checking ? 'Vérification…' : 'Déverrouiller le Mode Animateur'}</span>
        </button>
      </form>
    </div>
  );
}
