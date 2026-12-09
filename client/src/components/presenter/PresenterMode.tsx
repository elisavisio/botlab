import { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bot,
  CheckCircle2,
  CloudSun,
  Coins,
  Cpu,
  Film,
  Gamepad2,
  Gauge,
  LayoutGrid,
  Maximize2,
  Minimize2,
  Presentation,
  Rocket,
  ShieldCheck,
  Sparkles,
  Users,
  Utensils,
  Zap,
} from 'lucide-react';
import { MISSIONS } from '@shared/missions';
import type { ServerConfig } from '../../lib/api';
import { LiveDemoA2UI } from './LiveDemoA2UI';
import { LiveDemoRouter } from './LiveDemoRouter';

interface PresenterModeProps {
  serverConfig: ServerConfig | null;
  onOpenGallery: () => void;
  onLaunchDemoStudio: () => void;
}

const TOTAL_SLIDES = 9;

export function PresenterMode({
  serverConfig,
  onOpenGallery,
  onLaunchDemoStudio,
}: PresenterModeProps) {
  const [slideIndex, setSlideIndex] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const goNext = useCallback(() => {
    setSlideIndex((prev) => Math.min(TOTAL_SLIDES - 1, prev + 1));
  }, []);

  const goPrev = useCallback(() => {
    setSlideIndex((prev) => Math.max(0, prev - 1));
  }, []);

  const toggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // ignore si bloqué par le navigateur
    }
  }, []);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ne capture pas les touches quand l'animateur tape dans un champ de démo
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        e.preventDefault();
        goNext();
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        goPrev();
      } else if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        void toggleFullscreen();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [goNext, goPrev, toggleFullscreen]);

  return (
    <div className="min-h-screen h-screen bg-slate-50 flex flex-col overflow-hidden">
      {/* En-tête Mode Animateur : Slides (9) | Bots des élèves | Studio de démo */}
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
          </div>

          <nav className="inline-flex rounded-xl bg-slate-100 p-1 ml-2">
            <button
              id="nav-presenter-slides"
              type="button"
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold bg-white text-slate-900 shadow-xs cursor-pointer"
            >
              <Presentation className="w-3.5 h-3.5 text-blue-600" />
              <span>Slides (9)</span>
            </button>
            <button
              id="nav-presenter-gallery"
              type="button"
              onClick={onOpenGallery}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              <Users className="w-3.5 h-3.5" />
              <span>Bots des élèves</span>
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
            id="btn-presenter-demo-studio"
            type="button"
            onClick={onLaunchDemoStudio}
            className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer transition-colors"
          >
            Studio de démo
          </button>
          <button
            type="button"
            onClick={() => void toggleFullscreen()}
            title="Plein écran (touche F)"
            className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer"
          >
            {isFullscreen ? (
              <Minimize2 className="w-4 h-4" />
            ) : (
              <Maximize2 className="w-4 h-4" />
            )}
          </button>
        </div>
      </header>

      {/* Scène principale des 9 slides */}
      <main className="flex-1 overflow-y-auto flex flex-col px-6 sm:px-12 py-6">
        <div className="w-full max-w-6xl mx-auto my-auto">
          {/* SLIDE 1 — Titre */}
          {slideIndex === 0 && (
            <div className="text-center space-y-8 py-6">
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-sm font-bold">
                <Bot className="w-4 h-4" />
                <span>Atelier Découverte · Classe de 3ème</span>
              </div>
              <h1 className="text-5xl sm:text-6xl font-extrabold tracking-tight text-slate-900 leading-[1.08] max-w-4xl mx-auto">
                Dans les coulisses des Agents IA
              </h1>
              <p className="text-xl sm:text-2xl text-slate-600 font-medium max-w-2xl mx-auto">
                Passer de l’autre côté du rideau : comprendre, assembler et tester son propre bot moderne.
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 max-w-3xl mx-auto pt-4">
                {[
                  { icon: Cpu, label: 'Modèle de décision', color: 'text-amber-600 bg-amber-50' },
                  { icon: CloudSun, label: 'API temps réel', color: 'text-emerald-600 bg-emerald-50' },
                  { icon: LayoutGrid, label: 'Interfaces A2UI', color: 'text-rose-600 bg-rose-50' },
                  { icon: ShieldCheck, label: 'Métier Architecte', color: 'text-blue-600 bg-blue-50' },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="rounded-2xl bg-white border border-slate-200 p-4 flex flex-col items-center gap-2 shadow-xs"
                  >
                    <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${item.color}`}>
                      <item.icon className="w-6 h-6" />
                    </div>
                    <span className="text-sm font-bold text-slate-800">{item.label}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SLIDE 2 — Chat généraliste vs Agent d'entreprise */}
          {slideIndex === 1 && (
            <div className="space-y-6">
              <div className="space-y-2">
                <p className="text-sm font-bold uppercase tracking-wider text-blue-600">
                  Slide 2 · Comprendre la différence
                </p>
                <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
                  Vous utilisez déjà l’IA… mais comment marche un vrai service ?
                </h1>
              </div>

              <div className="grid md:grid-cols-2 gap-6">
                <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-xl font-extrabold text-slate-900">
                      Chat généraliste (boîte magique)
                    </h2>
                    <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-slate-100 text-slate-600">
                      Grand public
                    </span>
                  </div>
                  <ul className="space-y-3 text-base text-slate-600">
                    <li className="flex gap-2.5">
                      <span className="text-rose-500 font-bold">✕</span>
                      <span>Peut inventer (« halluciner ») quand il ne sait pas.</span>
                    </li>
                    <li className="flex gap-2.5">
                      <span className="text-rose-500 font-bold">✕</span>
                      <span>Ne connaît pas la météo de Brest à la minute près sans outil.</span>
                    </li>
                    <li className="flex gap-2.5">
                      <span className="text-rose-500 font-bold">✕</span>
                      <span>Répond souvent par de longs pavés de texte.</span>
                    </li>
                    <li className="flex gap-2.5">
                      <span className="text-rose-500 font-bold">✕</span>
                      <span>Réveille un énorme modèle même pour dire « Bonjour ».</span>
                    </li>
                  </ul>
                </div>

                <div className="rounded-2xl bg-blue-600 text-white p-6 space-y-4 shadow-sm">
                  <div className="flex items-center justify-between">
                    <h2 className="text-xl font-extrabold">
                      Agent IA moderne (service fiable)
                    </h2>
                    <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-white/20 text-white">
                      En entreprise
                    </span>
                  </div>
                  <ul className="space-y-3 text-base text-blue-50">
                    <li className="flex gap-2.5">
                      <CheckCircle2 className="w-5 h-5 text-emerald-300 shrink-0 mt-0.5" />
                      <span><strong>Sait dire « je ne suis pas sûr »</strong> grâce à un seuil de confiance.</span>
                    </li>
                    <li className="flex gap-2.5">
                      <CheckCircle2 className="w-5 h-5 text-emerald-300 shrink-0 mt-0.5" />
                      <span><strong>Interroge de vraies API</strong> (météo, stocks, horaires, notes).</span>
                    </li>
                    <li className="flex gap-2.5">
                      <CheckCircle2 className="w-5 h-5 text-emerald-300 shrink-0 mt-0.5" />
                      <span><strong>Affiche une vraie interface</strong> sécurisée (cartes, jauges, boutons).</span>
                    </li>
                    <li className="flex gap-2.5">
                      <CheckCircle2 className="w-5 h-5 text-emerald-300 shrink-0 mt-0.5" />
                      <span><strong>Rapide et sobre</strong> : chaque brique a un rôle précis.</span>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* SLIDE 3 — Automatiser vs Innover */}
          {slideIndex === 2 && (
            <div className="space-y-6">
              <div className="space-y-2">
                <p className="text-sm font-bold uppercase tracking-wider text-blue-600">
                  Slide 3 · Pourquoi crée-t-on des bots ?
                </p>
                <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
                  Automatiser vs Innover
                </h1>
              </div>

              <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-xs">
                <div className="grid md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-200">
                  <div className="p-7 space-y-4">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-amber-50 text-amber-800 text-sm font-extrabold">
                      <Zap className="w-4 h-4" />
                      <span>Automatiser</span>
                    </div>
                    <p className="text-lg font-bold text-slate-900">
                      Remplacer des tâches répétitives réalisées par des humains.
                    </p>
                    <ul className="space-y-2.5 text-sm text-slate-600">
                      <li>• Horaires de la piscine ou de la mairie 24h/24</li>
                      <li>• Suivi d’un colis ou d’un billet de train (SNCF)</li>
                      <li>• Réinitialiser un mot de passe au support informatique</li>
                    </ul>
                  </div>

                  <div className="p-7 space-y-4 bg-slate-50/60">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-emerald-50 text-emerald-800 text-sm font-extrabold">
                      <Sparkles className="w-4 h-4" />
                      <span>Innover</span>
                    </div>
                    <p className="text-lg font-bold text-slate-900">
                      Créer un service impossible à assurer à l’échelle humaine.
                    </p>
                    <ul className="space-y-2.5 text-sm text-slate-600">
                      <li>• Répondre en même temps à 50 000 personnes dans 20 langues</li>
                      <li>• Croiser en 1 seconde météo + trafic + alertes personnalisées</li>
                      <li>• Adapter instantanément l’interface (A2UI) à chaque besoin</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SLIDE 4 — Avant vs 2026 */}
          {slideIndex === 3 && (
            <div className="space-y-6">
              <div className="space-y-2">
                <p className="text-sm font-bold uppercase tracking-wider text-blue-600">
                  Slide 4 · L’évolution des bots
                </p>
                <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
                  Comment un bot comprend ? (Avant vs 2026)
                </h1>
              </div>

              <div className="grid md:grid-cols-3 gap-5">
                <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-3">
                  <span className="text-xs font-mono font-bold text-slate-400">ÉTAPE 1 · 2010</span>
                  <h2 className="text-xl font-extrabold text-slate-900">Mots-clés & Règles</h2>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    Si le message contient « horaires » + « piscine », afficher la réponse n°4.
                  </p>
                  <div className="rounded-xl bg-slate-50 p-3 text-xs font-mono text-slate-600">
                    « Y’a moyen de nager demain ? » → ❌ Bot perdu !
                  </div>
                </div>

                <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-3">
                  <span className="text-xs font-mono font-bold text-sky-600">ÉTAPE 2 · 2018</span>
                  <h2 className="text-xl font-extrabold text-slate-900">NLU (Intentions + Entités)</h2>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    Un petit modèle IA repère l’<strong>intention</strong> (« chercher_horaire ») et les <strong>entités</strong> (« piscine », « demain »).
                  </p>
                  <div className="rounded-xl bg-sky-50 p-3 text-xs text-sky-900">
                    Plus souple, mais il fallait entraîner des centaines d’exemples à la main.
                  </div>
                </div>

                <div className="rounded-2xl bg-slate-900 text-white p-6 space-y-3 shadow-sm">
                  <span className="text-xs font-mono font-bold text-emerald-400">ÉTAPE 3 · 2026</span>
                  <h2 className="text-xl font-extrabold">Modèle de décision + LLM</h2>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    Un <strong>modèle de décision</strong> (<code className="text-amber-300">gemini-decision-1</code>) route en ~200 ms avec probabilités calibrées, puis un <strong>LLM léger</strong> synthétise seulement quand c’est utile.
                  </p>
                  <div className="rounded-xl bg-white/10 p-3 text-xs text-emerald-300 font-semibold">
                    ✓ Comprend le langage naturel · ✓ Rapide · ✓ Anti-hallucination
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SLIDE 5 — DÉMO LIVE #1 : L'Aiguilleur Malin */}
          {slideIndex === 4 && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-end justify-between gap-2">
                <div>
                  <p className="text-sm font-bold uppercase tracking-wider text-amber-600">
                    Slide 5 · Démo Live #1
                  </p>
                  <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
                    L’Aiguilleur Malin : Modèle de décision vs LLM
                  </h1>
                </div>
                <span className="text-xs font-semibold text-slate-500">
                  Essayez une phrase claire puis une phrase ambiguë (« Ça va ? »)
                </span>
              </div>
              <LiveDemoRouter />
            </div>
          )}

          {/* SLIDE 6 — Donner des mains au bot : les API */}
          {slideIndex === 5 && (
            <div className="space-y-6">
              <div className="space-y-2">
                <p className="text-sm font-bold uppercase tracking-wider text-emerald-600">
                  Slide 6 · Connecté au monde réel
                </p>
                <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
                  Donner des mains au bot : les API
                </h1>
                <p className="text-base text-slate-600">
                  Un LLM seul ignore la météo de ce matin ou les dernières stats. Une API lui donne des faits vérifiés en direct.
                </p>
              </div>

              {/* Schéma de flux visuel */}
              <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-xs">
                <div className="grid md:grid-cols-7 gap-3 items-center text-center">
                  <div className="md:col-span-1 rounded-xl bg-blue-50 border border-blue-200 p-4">
                    <div className="font-extrabold text-sm text-blue-900">Élève</div>
                    <div className="text-[11px] text-blue-700 mt-1">« Il pleut à Brest ? »</div>
                  </div>
                  <div className="text-slate-400 font-bold text-xl">→</div>
                  <div className="md:col-span-1 rounded-xl bg-amber-50 border border-amber-200 p-4">
                    <div className="font-extrabold text-sm text-amber-900">Bot + Routeur</div>
                    <div className="text-[11px] text-amber-800 mt-1">Choisit l’outil</div>
                  </div>
                  <div className="text-slate-400 font-bold text-xl">→</div>
                  <div className="md:col-span-1 rounded-xl bg-emerald-50 border border-emerald-200 p-4">
                    <div className="font-extrabold text-sm text-emerald-900">API Réelle</div>
                    <div className="text-[11px] text-emerald-800 mt-1">14 °C · 70 % pluie</div>
                  </div>
                  <div className="text-slate-400 font-bold text-xl">→</div>
                  <div className="md:col-span-1 rounded-xl bg-rose-50 border border-rose-200 p-4">
                    <div className="font-extrabold text-sm text-rose-900">Réponse fiable</div>
                    <div className="text-[11px] text-rose-800 mt-1">0 invention !</div>
                  </div>
                </div>
              </div>

              {/* Les 4 API disponibles dans l'atelier */}
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { icon: CloudSun, name: 'Open-Meteo', desc: 'Température, vent, risque de pluie dans n’importe quelle ville.', color: 'text-sky-600 bg-sky-50' },
                  { icon: Film, name: 'TVMaze', desc: 'Affiches, notes, genres et résumés de séries TV.', color: 'text-indigo-600 bg-indigo-50' },
                  { icon: Gamepad2, name: 'PokéAPI', desc: 'Illustration officielle, types, PV, attaque, défense et vitesse.', color: 'text-amber-600 bg-amber-50' },
                  { icon: Utensils, name: 'Open Food Facts', desc: 'Photo produit, Nutri-Score, calories et sucres pour 100 g.', color: 'text-emerald-600 bg-emerald-50' },
                ].map((api) => (
                  <div key={api.name} className="rounded-2xl bg-white border border-slate-200 p-4 space-y-2">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${api.color}`}>
                      <api.icon className="w-5 h-5" />
                    </div>
                    <div className="font-extrabold text-slate-900 text-sm">{api.name}</div>
                    <p className="text-xs text-slate-600 leading-relaxed">{api.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SLIDE 7 — DÉMO LIVE #2 : Adieu les murs de texte : A2UI */}
          {slideIndex === 6 && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-end justify-between gap-2">
                <div>
                  <p className="text-sm font-bold uppercase tracking-wider text-rose-600">
                    Slide 7 · Démo Live #2
                  </p>
                  <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
                    Adieu les murs de texte : A2UI (Agent-to-UI)
                  </h1>
                </div>
                <span className="text-xs font-semibold text-slate-500">
                  L’agent envoie un JSON déclaratif validé par Zod — jamais de code HTML/JS libre
                </span>
              </div>
              <LiveDemoA2UI />
            </div>
          )}

          {/* SLIDE 8 — Métier d'Architecte Solution */}
          {slideIndex === 7 && (
            <div className="space-y-6">
              <div className="space-y-2">
                <p className="text-sm font-bold uppercase tracking-wider text-blue-600">
                  Slide 8 · Découvrir un métier de la tech
                </p>
                <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
                  Et un Architecte Solution, ça fait quoi ?
                </h1>
                <p className="text-base text-slate-600">
                  C’est le <strong>chef d’orchestre des briques Lego</strong> : choisir le bon outil au bon endroit selon 4 piliers.
                </p>
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  {
                    icon: LayoutGrid,
                    title: '1. Expérience (UX)',
                    desc: 'Est-ce utile, rapide à lire et agréable ? (Cartes A2UI, boutons cliquables).',
                    accent: 'border-t-4 border-t-rose-500',
                    iconBg: 'bg-rose-50 text-rose-600',
                  },
                  {
                    icon: Gauge,
                    title: '2. Vitesse',
                    desc: 'L’utilisateur n’attend pas 8 secondes : routeur ~200 ms + cache API.',
                    accent: 'border-t-4 border-t-sky-500',
                    iconBg: 'bg-sky-50 text-sky-600',
                  },
                  {
                    icon: Coins,
                    title: '3. Coût & Sobriété',
                    desc: 'Moins de tokens = moins de serveurs, moins d’énergie et une facture divisée par 20.',
                    accent: 'border-t-4 border-t-emerald-500',
                    iconBg: 'bg-emerald-50 text-emerald-600',
                  },
                  {
                    icon: ShieldCheck,
                    title: '4. Confiance & Sécurité',
                    desc: 'Seuil de confiance anti-hallucination, clés API côté serveur, validation Zod.',
                    accent: 'border-t-4 border-t-amber-500',
                    iconBg: 'bg-amber-50 text-amber-600',
                  },
                ].map((pillar) => (
                  <div
                    key={pillar.title}
                    className={`rounded-2xl bg-white border border-slate-200 ${pillar.accent} p-5 space-y-3 shadow-xs`}
                  >
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${pillar.iconBg}`}>
                      <pillar.icon className="w-5 h-5" />
                    </div>
                    <h2 className="font-extrabold text-base text-slate-900">{pillar.title}</h2>
                    <p className="text-xs text-slate-600 leading-relaxed">{pillar.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SLIDE 9 — À vous de jouer ! */}
          {slideIndex === 8 && (
            <div className="space-y-6 text-center">
              <div className="space-y-2">
                <p className="text-sm font-bold uppercase tracking-wider text-blue-600">
                  Slide 9 · Place à la pratique
                </p>
                <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-slate-900">
                  À vous de jouer !
                </h1>
                <p className="text-base text-slate-600 max-w-xl mx-auto">
                  5 missions progressives pour assembler votre propre bot, inspecter ce qui se passe sous le capot et décrocher vos étoiles d’Architecte Solution.
                </p>
              </div>

              <div className="grid sm:grid-cols-5 gap-3 text-left">
                {MISSIONS.map((m) => (
                  <div
                    key={m.id}
                    className="rounded-2xl bg-white border border-slate-200 p-4 space-y-2 shadow-xs"
                  >
                    <span className="inline-block text-[11px] font-extrabold px-2 py-0.5 rounded-md bg-blue-50 text-blue-700">
                      Mission {m.id}
                    </span>
                    <div className="font-extrabold text-sm text-slate-900 leading-snug">
                      {m.title}
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">{m.goal}</p>
                  </div>
                ))}
              </div>

              <div className="pt-2">
                <button
                  id="slide9-launch-studio"
                  type="button"
                  onClick={onLaunchDemoStudio}
                  className="inline-flex items-center gap-3 px-8 py-4 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-lg shadow-md transition-all cursor-pointer active:scale-[0.98]"
                >
                  <Rocket className="w-6 h-6" />
                  <span>Lancer le Studio de démonstration</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Pied de page : progression + navigation clavier */}
      <footer className="h-14 border-t border-slate-200 bg-white px-5 flex items-center justify-between shrink-0">
        <button
          id="presenter-prev"
          type="button"
          onClick={goPrev}
          disabled={slideIndex === 0}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Précédent</span>
        </button>

        {/* Points de progression cliquables */}
        <div className="flex items-center gap-2">
          {Array.from({ length: TOTAL_SLIDES }).map((_, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setSlideIndex(idx)}
              aria-label={`Aller à la slide ${idx + 1}`}
              className={`h-2.5 rounded-full transition-all cursor-pointer ${
                idx === slideIndex
                  ? 'w-8 bg-blue-600'
                  : idx < slideIndex
                    ? 'w-2.5 bg-blue-300 hover:bg-blue-400'
                    : 'w-2.5 bg-slate-200 hover:bg-slate-300'
              }`}
            />
          ))}
          <span className="ml-2 text-xs font-mono font-bold text-slate-500">
            {slideIndex + 1} / {TOTAL_SLIDES}
          </span>
        </div>

        <button
          id="presenter-next"
          type="button"
          onClick={goNext}
          disabled={slideIndex === TOTAL_SLIDES - 1}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold disabled:opacity-40 cursor-pointer"
        >
          <span>Suivant</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </footer>
    </div>
  );
}
