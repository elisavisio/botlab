import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  Bot,
  Cpu,
  KeyRound,
  LayoutGrid,
  ShieldCheck,
  Sparkles,
  User,
  Wrench,
} from 'lucide-react';
import { verifyWorkshopPin, type ServerConfig } from '../lib/api';
import {
  loadStudentName,
  loadWorkshopPin,
  saveStudentName,
  saveWorkshopPin,
} from '../lib/storage';

interface WelcomeGateProps {
  serverConfig: ServerConfig | null;
  onEnterStudio: (studentName: string) => void;
  /** Accès discret réservé à l'animateur (Alt+Shift+P ou 5 clics rapides sur le logo) — aucun lien visible côté élèves */
  onSecretPresenterAccess?: () => void;
}

/**
 * Écran d'accueil strictement réservé aux élèves (route /).
 * Aucun lien visible vers le mode présentateur : demande uniquement le prénom + WORKSHOP_PIN.
 */
export function WelcomeGate({
  serverConfig,
  onEnterStudio,
  onSecretPresenterAccess,
}: WelcomeGateProps) {
  const [name, setName] = useState(loadStudentName());
  const [pin, setPin] = useState(loadWorkshopPin());
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const logoClicksRef = useRef<{ count: number; firstAt: number }>({
    count: 0,
    firstAt: 0,
  });

  useEffect(() => {
    if (!onSecretPresenterAccess) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.altKey && e.shiftKey && e.key.toLowerCase() === 'p') {
        e.preventDefault();
        onSecretPresenterAccess();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onSecretPresenterAccess]);

  const handleLogoTap = () => {
    if (!onSecretPresenterAccess) return;
    const now = Date.now();
    const state = logoClicksRef.current;
    if (now - state.firstAt > 2500) {
      logoClicksRef.current = { count: 1, firstAt: now };
      return;
    }
    const nextCount = state.count + 1;
    if (nextCount >= 5) {
      logoClicksRef.current = { count: 0, firstAt: 0 };
      onSecretPresenterAccess();
    } else {
      logoClicksRef.current = { count: nextCount, firstAt: state.firstAt };
    }
  };

  const pinRequired = serverConfig?.pinRequired ?? false;
  const demoMode = serverConfig?.demoMode ?? true;

  const handleSubmitStudio = async (e: FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (cleanName.length < 2) {
      setError('Entre ton prénom (au moins 2 lettres) pour démarrer le Studio.');
      return;
    }

    if (pinRequired) {
      if (!pin.trim()) {
        setError('Demande le code PIN de l’atelier à l’animateur.');
        return;
      }
      setChecking(true);
      setError(null);
      try {
        await verifyWorkshopPin(pin.trim());
        saveWorkshopPin(pin.trim());
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Code PIN incorrect.');
        setChecking(false);
        return;
      }
      setChecking(false);
    }

    saveStudentName(cleanName);
    onEnterStudio(cleanName);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Barre supérieure sobre */}
      <header className="border-b border-slate-200 bg-white">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div
              onClick={handleLogoTap}
              className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-xs select-none"
            >
              <Bot className="w-5 h-5" />
            </div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-lg tracking-tight text-slate-900">
                BotLab
              </span>
              {serverConfig?.version && (
                <span
                  title={
                    serverConfig.buildSha
                      ? `Build ${serverConfig.buildSha}`
                      : undefined
                  }
                  className="text-[11px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-500"
                >
                  v{serverConfig.version}
                </span>
              )}
              <span className="text-xs font-medium text-slate-500 hidden sm:inline">
                Atelier Agents IA · Classe de 3ème
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {demoMode ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                <Sparkles className="w-3.5 h-3.5" />
                Mode Démo locale
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                <ShieldCheck className="w-3.5 h-3.5" />
                Gemini API actif
              </span>
            )}
          </div>
        </div>
      </header>

      {/* Contenu principal réservé aux élèves */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-10 flex flex-col justify-center">
        <div className="grid lg:grid-cols-12 gap-8 items-center">
          {/* Colonne gauche : Présentation claire */}
          <div className="lg:col-span-7 space-y-6">
            <div className="space-y-3">
              <p className="text-sm font-bold uppercase tracking-wider text-blue-600">
                Passer de l’autre côté du rideau
              </p>
              <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-slate-900 leading-[1.12]">
                Construis ton propre Agent IA moderne en 5 missions.
              </h1>
              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl">
                Découvre comment fonctionnent les vrais assistants en entreprise : un modèle de décision rapide qui évite d’inventer, de vraies données en direct (API) et des interfaces standardisées réutilisables.
              </p>
            </div>

            {/* Les 4 convictions résumées en tuiles propres */}
            <div className="grid sm:grid-cols-2 gap-3.5 pt-2">
              <div className="rounded-xl bg-white border border-slate-200 p-4 flex items-start gap-3">
                <div className="w-9 h-9 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                  <Cpu className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-bold text-sm text-slate-900">
                    Modèle de décision
                  </h2>
                  <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                    Oriente les demandes en ~200 ms sans générer de texte, avec un seuil de confiance pour ne pas inventer.
                  </p>
                </div>
              </div>

              <div className="rounded-xl bg-white border border-slate-200 p-4 flex items-start gap-3">
                <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                  <Wrench className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-bold text-sm text-slate-900">
                    4 vraies API publiques
                  </h2>
                  <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                    Météo, Séries TV, Pokémon et Nutri-Score : le bot vérifie les données en direct au lieu d’inventer.
                  </p>
                </div>
              </div>

              <div className="rounded-xl bg-white border border-slate-200 p-4 flex items-start gap-3">
                <div className="w-9 h-9 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                  <LayoutGrid className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-bold text-sm text-slate-900">
                    Interfaces standardisées
                  </h2>
                  <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                    Adieu les pavés de texte : cartes, jauges, carrousels et boutons réutilisables, vérifiés avant affichage.
                  </p>
                </div>
              </div>

              <div className="rounded-xl bg-white border border-slate-200 p-4 flex items-start gap-3">
                <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-bold text-sm text-slate-900">
                    Regard d’Architecte
                  </h2>
                  <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                    Observe la vitesse, le coût et la fiabilité de chaque brique en temps réel.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Colonne droite : Carte d'entrée élève uniquement */}
          <div className="lg:col-span-5">
            <form
              onSubmit={handleSubmitStudio}
              className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm space-y-5"
            >
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">
                  Rejoindre l’atelier
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Aucun compte requis · tout est sauvegardé sur ton ordinateur.
                </p>
              </div>

              <div className="space-y-3.5">
                <div>
                  <label
                    htmlFor="student-name-input"
                    className="block text-xs font-bold text-slate-700 mb-1.5"
                  >
                    Ton prénom (ou pseudo)
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      id="student-name-input"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Ex. Léa, Lucas, Youssef…"
                      maxLength={32}
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
                    />
                  </div>
                </div>

                {pinRequired && (
                  <div>
                    <label
                      htmlFor="workshop-pin-input"
                      className="block text-xs font-bold text-slate-700 mb-1.5"
                    >
                      Code PIN de l’atelier
                    </label>
                    <div className="relative">
                      <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        id="workshop-pin-input"
                        type="password"
                        value={pin}
                        onChange={(e) => setPin(e.target.value)}
                        placeholder="Code affiché au tableau"
                        maxLength={16}
                        className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
                      />
                    </div>
                  </div>
                )}
              </div>

              {error && (
                <div className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-xs font-medium text-rose-700">
                  {error}
                </div>
              )}

              <button
                id="btn-enter-studio"
                type="submit"
                disabled={checking}
                className="w-full py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-xs"
              >
                <span>Lancer le Studio Atelier Élève</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}
