import { useCallback, useEffect, useRef, useState } from 'react';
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
import {
  RailwaySwitchDiagram,
  type UnderstandingEra,
} from './RailwaySwitchDiagram';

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
  const [slide4Era, setSlide4Era] = useState<UnderstandingEra>('rules');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const mainRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0 });
  }, [slideIndex]);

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
            <span className="hidden md:inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
              <Sparkles className="w-3.5 h-3.5" />
              Mode Démo locale
            </span>
          )}
          <button
            id="btn-presenter-demo-studio"
            type="button"
            onClick={onLaunchDemoStudio}
            className="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer transition-colors"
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

      {/* Scène principale pleine largeur optimisée pour vidéoprojecteur (1366x768 -> 1920x1080) */}
      <main
        ref={mainRef}
        className="flex-1 overflow-y-auto flex flex-col px-6 sm:px-10 lg:px-14 py-4"
      >
        <div className="w-full max-w-[1520px] mx-auto my-auto">
          {/* SLIDE 1 — Titre */}
          {slideIndex === 0 && (
            <div className="text-center space-y-8 py-4">
              <div className="inline-flex items-center gap-2.5 px-5 py-2 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-base sm:text-lg font-bold">
                <Bot className="w-5 h-5" />
                <span>Atelier Découverte · Classe de 3ème</span>
              </div>
              <h1 className="text-5xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight text-slate-900 leading-[1.06] max-w-5xl mx-auto">
                Dans les coulisses des Agents IA
              </h1>
              <p className="text-2xl sm:text-3xl text-slate-600 font-medium max-w-4xl mx-auto leading-snug">
                Passer de l’autre côté du rideau : concevoir, assembler et tester un agent IA moderne.
              </p>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 pt-4">
                {[
                  { icon: Cpu, label: 'Modèle de décision', desc: 'Oriente en ~200 ms', color: 'text-amber-600 bg-amber-50' },
                  { icon: CloudSun, label: 'API temps réel', desc: 'Faits vérifiés en direct', color: 'text-emerald-600 bg-emerald-50' },
                  { icon: LayoutGrid, label: 'Interfaces standardisées', desc: 'Composants réutilisables', color: 'text-rose-600 bg-rose-50' },
                  { icon: ShieldCheck, label: 'Architecte Solution', desc: 'Expérience, vitesse, coût, fiabilité', color: 'text-blue-600 bg-blue-50' },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="rounded-2xl bg-white border border-slate-200 p-6 flex flex-col items-center gap-3 shadow-xs"
                  >
                    <div className={`w-14 h-14 rounded-2xl flex items-center justify-center ${item.color}`}>
                      <item.icon className="w-7 h-7" />
                    </div>
                    <span className="text-lg sm:text-xl font-extrabold text-slate-900">
                      {item.label}
                    </span>
                    <span className="text-sm sm:text-base text-slate-500 font-medium">
                      {item.desc}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SLIDE 2 — Chat généraliste vs Agent d'entreprise */}
          {slideIndex === 1 && (
            <div className="space-y-6">
              <div className="space-y-2">
                <p className="text-base font-bold uppercase tracking-wider text-blue-600">
                  Slide 2 · Comprendre la différence
                </p>
                <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-slate-900 leading-tight">
                  Vous utilisez déjà l’IA… mais comment marche un vrai service ?
                </h1>
              </div>

              <div className="grid md:grid-cols-2 gap-6">
                <div className="rounded-3xl bg-white border border-slate-200 p-7 sm:p-8 space-y-5 shadow-xs">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                      Chat généraliste
                    </h2>
                    <span className="text-sm font-bold px-3 py-1 rounded-full bg-slate-100 text-slate-600">
                      Usage libre
                    </span>
                  </div>
                  <ul className="space-y-4 text-lg sm:text-xl text-slate-700 leading-snug">
                    <li className="flex gap-3">
                      <span className="text-rose-500 font-extrabold text-xl">✕</span>
                      <span>Peut inventer (« halluciner ») quand une information manque.</span>
                    </li>
                    <li className="flex gap-3">
                      <span className="text-rose-500 font-extrabold text-xl">✕</span>
                      <span>Ne connaît pas les données en direct (météo, notes, stocks) sans outil.</span>
                    </li>
                    <li className="flex gap-3">
                      <span className="text-rose-500 font-extrabold text-xl">✕</span>
                      <span>Répond souvent par de longs pavés de texte.</span>
                    </li>
                    <li className="flex gap-3">
                      <span className="text-rose-500 font-extrabold text-xl">✕</span>
                      <span>Mobilise un modèle coûteux même pour une demande simple.</span>
                    </li>
                  </ul>
                </div>

                <div className="rounded-3xl bg-blue-600 text-white p-7 sm:p-8 space-y-5 shadow-md">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-2xl sm:text-3xl font-extrabold">
                      Agent IA d’entreprise
                    </h2>
                    <span className="text-sm font-bold px-3 py-1 rounded-full bg-white/20 text-white">
                      Service fiable
                    </span>
                  </div>
                  <ul className="space-y-4 text-lg sm:text-xl text-blue-50 leading-snug">
                    <li className="flex gap-3">
                      <CheckCircle2 className="w-6 h-6 text-emerald-300 shrink-0 mt-1" />
                      <span><strong>Sait dire « je ne suis pas sûr »</strong> grâce à un seuil de confiance.</span>
                    </li>
                    <li className="flex gap-3">
                      <CheckCircle2 className="w-6 h-6 text-emerald-300 shrink-0 mt-1" />
                      <span><strong>Interroge de vraies API</strong> pour répondre avec des faits vérifiés.</span>
                    </li>
                    <li className="flex gap-3">
                      <CheckCircle2 className="w-6 h-6 text-emerald-300 shrink-0 mt-1" />
                      <span><strong>Affiche des composants d’interface réutilisables</strong> (cartes, jauges, boutons).</span>
                    </li>
                    <li className="flex gap-3">
                      <CheckCircle2 className="w-6 h-6 text-emerald-300 shrink-0 mt-1" />
                      <span><strong>Rapide et sobre</strong> : chaque modèle a un rôle précis.</span>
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
                <p className="text-base font-bold uppercase tracking-wider text-blue-600">
                  Slide 3 · À quoi servent les agents IA ?
                </p>
                <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-slate-900">
                  Automatiser vs Innover
                </h1>
              </div>

              <div className="rounded-3xl bg-white border border-slate-200 overflow-hidden shadow-xs">
                <div className="grid md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-200">
                  <div className="p-8 sm:p-10 space-y-5">
                    <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-xl bg-amber-50 text-amber-800 text-lg font-extrabold">
                      <Zap className="w-5 h-5" />
                      <span>Automatiser</span>
                    </div>
                    <p className="text-2xl sm:text-3xl font-extrabold text-slate-900 leading-snug">
                      Prendre en charge des tâches répétitives 24h/24.
                    </p>
                    <ul className="space-y-3.5 text-lg sm:text-xl text-slate-700">
                      <li>• Horaires d’un service public (mairie, piscine, transport)</li>
                      <li>• Suivi d’un colis ou d’un billet de train (SNCF)</li>
                      <li>• Support informatique de premier niveau</li>
                    </ul>
                  </div>

                  <div className="p-8 sm:p-10 space-y-5 bg-slate-50/70">
                    <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-xl bg-emerald-50 text-emerald-800 text-lg font-extrabold">
                      <Sparkles className="w-5 h-5" />
                      <span>Innover</span>
                    </div>
                    <p className="text-2xl sm:text-3xl font-extrabold text-slate-900 leading-snug">
                      Offrir un service impossible à assurer à l’échelle humaine.
                    </p>
                    <ul className="space-y-3.5 text-lg sm:text-xl text-slate-700">
                      <li>• Répondre simultanément à 50 000 personnes dans 20 langues</li>
                      <li>• Croiser en 1 seconde météo, trafic et alertes en temps réel</li>
                      <li>• Adapter instantanément les composants d’interface à chaque demande</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SLIDE 4 — Avant vs 2026 + Schéma interactif 3 époques */}
          {slideIndex === 3 && (
            <div className="space-y-3.5">
              <div className="flex flex-wrap items-end justify-between gap-2">
                <div className="space-y-1">
                  <p className="text-sm font-bold uppercase tracking-wider text-blue-600">
                    Slide 4 · L’évolution de la compréhension
                  </p>
                  <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
                    Comment un bot comprend et oriente une demande ?
                  </h1>
                </div>
                <span className="text-xs sm:text-sm font-semibold text-slate-500">
                  Cliquez sur une époque ci-dessous pour comparer son schéma en direct
                </span>
              </div>

              <div className="grid md:grid-cols-3 gap-3.5">
                <button
                  id="slide4-era-rules"
                  type="button"
                  onClick={() => setSlide4Era('rules')}
                  className={`text-left rounded-2xl p-4 space-y-1 transition-all cursor-pointer border-2 ${
                    slide4Era === 'rules'
                      ? 'bg-slate-900 text-white border-slate-900 shadow-md ring-2 ring-offset-2 ring-slate-900/30'
                      : 'bg-white text-slate-900 border-slate-200 hover:border-slate-400'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-xs font-mono font-bold ${
                        slide4Era === 'rules' ? 'text-amber-300' : 'text-slate-400'
                      }`}
                    >
                      1 · 2010 · MOTS-CLÉS
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        slide4Era === 'rules'
                          ? 'bg-white/20 text-white'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {slide4Era === 'rules' ? 'Affiché' : 'Tester'}
                    </span>
                  </div>
                  <h2 className="text-lg font-extrabold">Règles rigides</h2>
                  <p
                    className={`text-sm leading-snug ${
                      slide4Era === 'rules' ? 'text-slate-200' : 'text-slate-600'
                    }`}
                  >
                    Cherche des mots exacts (« météo », « série »). Dès qu’on reformule, le bot échoue.
                  </p>
                </button>

                <button
                  id="slide4-era-examples"
                  type="button"
                  onClick={() => setSlide4Era('examples')}
                  className={`text-left rounded-2xl p-4 space-y-1 transition-all cursor-pointer border-2 ${
                    slide4Era === 'examples'
                      ? 'bg-sky-700 text-white border-sky-700 shadow-md ring-2 ring-offset-2 ring-sky-500/30'
                      : 'bg-white text-slate-900 border-slate-200 hover:border-sky-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-xs font-mono font-bold ${
                        slide4Era === 'examples' ? 'text-sky-200' : 'text-sky-600'
                      }`}
                    >
                      2 · 2018 · PAR EXEMPLES
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        slide4Era === 'examples'
                          ? 'bg-white/20 text-white'
                          : 'bg-sky-50 text-sky-700'
                      }`}
                    >
                      {slide4Era === 'examples' ? 'Affiché' : 'Tester'}
                    </span>
                  </div>
                  <h2 className="text-lg font-extrabold">Apprentissage par exemples</h2>
                  <p
                    className={`text-sm leading-snug ${
                      slide4Era === 'examples' ? 'text-sky-50' : 'text-slate-600'
                    }`}
                  >
                    Repère l’objectif et les données clés, mais exige des centaines d’exemples préparés à la main.
                  </p>
                </button>

                <button
                  id="slide4-era-decision"
                  type="button"
                  onClick={() => setSlide4Era('decision')}
                  className={`text-left rounded-2xl p-4 space-y-1 transition-all cursor-pointer border-2 ${
                    slide4Era === 'decision'
                      ? 'bg-emerald-700 text-white border-emerald-700 shadow-md ring-2 ring-offset-2 ring-emerald-500/30'
                      : 'bg-white text-slate-900 border-slate-200 hover:border-emerald-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-xs font-mono font-bold ${
                        slide4Era === 'decision' ? 'text-emerald-200' : 'text-emerald-600'
                      }`}
                    >
                      3 · 2026 · MODÈLE DE DÉCISION
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        slide4Era === 'decision'
                          ? 'bg-white/20 text-white'
                          : 'bg-emerald-50 text-emerald-700'
                      }`}
                    >
                      {slide4Era === 'decision' ? 'Affiché' : 'Tester'}
                    </span>
                  </div>
                  <h2 className="text-lg font-extrabold">Aiguillage IA + Rédacteur léger</h2>
                  <p
                    className={`text-sm leading-snug ${
                      slide4Era === 'decision' ? 'text-emerald-50' : 'text-slate-600'
                    }`}
                  >
                    Comprend le sens en ~200 ms sans écrire de texte, gère le doute, puis rédige seulement si besoin.
                  </p>
                </button>
              </div>

              {/* Schéma interactif synchronisé avec l'époque sélectionnée */}
              <RailwaySwitchDiagram era={slide4Era} />
            </div>
          )}

          {/* SLIDE 5 — DÉMO LIVE #1 : Modèle de décision vs IA générative */}
          {slideIndex === 4 && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-end justify-between gap-2">
                <div>
                  <p className="text-base font-bold uppercase tracking-wider text-amber-600">
                    Slide 5 · Démo Live #1
                  </p>
                  <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-slate-900">
                    Trier avant de générer : Modèle de décision vs grosse IA
                  </h1>
                </div>
                <span className="text-base font-semibold text-slate-600">
                  Testez une question claire puis une phrase ambiguë (« Ça va ? »)
                </span>
              </div>
              <LiveDemoRouter />
            </div>
          )}

          {/* SLIDE 6 — Donner des mains au bot : les API */}
          {slideIndex === 5 && (
            <div className="space-y-6">
              <div className="space-y-2">
                <p className="text-base font-bold uppercase tracking-wider text-emerald-600">
                  Slide 6 · Connecté au monde réel
                </p>
                <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-slate-900">
                  Donner des mains au bot : les API
                </h1>
                <p className="text-xl sm:text-2xl text-slate-600">
                  Une IA seule ne connaît pas le temps réel. Connectée à des services externes (API publiques), elle répond avec des faits vérifiés.
                </p>
              </div>

              {/* Schéma de flux agrandi */}
              <div className="rounded-3xl bg-white border border-slate-200 p-6 sm:p-7 shadow-xs">
                <div className="grid md:grid-cols-7 gap-3 items-center text-center">
                  <div className="rounded-2xl bg-blue-50 border border-blue-200 p-5">
                    <div className="font-extrabold text-lg text-blue-900">Utilisateur</div>
                    <div className="text-sm text-blue-700 mt-1 font-medium">« Il pleut à Brest ? »</div>
                  </div>
                  <div className="text-slate-400 font-extrabold text-3xl">→</div>
                  <div className="rounded-2xl bg-amber-50 border border-amber-200 p-5">
                    <div className="font-extrabold text-lg text-amber-900">Aiguillage IA</div>
                    <div className="text-sm text-amber-800 mt-1 font-medium">Choisit l’API Météo</div>
                  </div>
                  <div className="text-slate-400 font-extrabold text-3xl">→</div>
                  <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-5">
                    <div className="font-extrabold text-lg text-emerald-900">API Réelle</div>
                    <div className="text-sm text-emerald-800 mt-1 font-medium">Température, vent, pluie</div>
                  </div>
                  <div className="text-slate-400 font-extrabold text-3xl">→</div>
                  <div className="rounded-2xl bg-rose-50 border border-rose-200 p-5">
                    <div className="font-extrabold text-lg text-rose-900">Réponse fiable</div>
                    <div className="text-sm text-rose-800 mt-1 font-medium">Zéro invention</div>
                  </div>
                </div>
              </div>

              {/* Les 4 API publiques disponibles */}
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {[
                  { icon: CloudSun, name: 'Open-Meteo', desc: 'Température, vent et risque de pluie dans n’importe quelle ville.', color: 'text-sky-600 bg-sky-50' },
                  { icon: Film, name: 'TVMaze', desc: 'Affiches, notes, genres et résumés de séries TV.', color: 'text-indigo-600 bg-indigo-50' },
                  { icon: Gamepad2, name: 'PokéAPI', desc: 'Illustration officielle, types, PV, attaque, défense et vitesse.', color: 'text-amber-600 bg-amber-50' },
                  { icon: Utensils, name: 'Open Food Facts', desc: 'Photo produit, Nutri-Score, calories et sucres pour 100 g.', color: 'text-emerald-600 bg-emerald-50' },
                ].map((api) => (
                  <div key={api.name} className="rounded-2xl bg-white border border-slate-200 p-6 space-y-3 shadow-xs">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${api.color}`}>
                      <api.icon className="w-6 h-6" />
                    </div>
                    <div className="font-extrabold text-slate-900 text-xl">{api.name}</div>
                    <p className="text-base text-slate-600 leading-snug">{api.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SLIDE 7 — DÉMO LIVE #2 : Adieu les murs de texte : Interfaces standardisées */}
          {slideIndex === 6 && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-end justify-between gap-2">
                <div>
                  <p className="text-base font-bold uppercase tracking-wider text-rose-600">
                    Slide 7 · Démo Live #2
                  </p>
                  <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-slate-900">
                    Adieu les murs de texte : les interfaces standardisées
                  </h1>
                </div>
                <span className="text-base font-semibold text-slate-600">
                  Des composants réutilisables pré-validés (Carte, Jauge, Boutons) — zéro code injecté
                </span>
              </div>
              <LiveDemoA2UI />
            </div>
          )}

          {/* SLIDE 8 — Métier d'Architecte Solution */}
          {slideIndex === 7 && (
            <div className="space-y-6">
              <div className="space-y-2">
                <p className="text-base font-bold uppercase tracking-wider text-blue-600">
                  Slide 8 · Découvrir un métier de la tech
                </p>
                <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-slate-900">
                  Et un Architecte Solution, ça fait quoi ?
                </h1>
                <p className="text-xl sm:text-2xl text-slate-600">
                  Il assemble les bonnes briques au bon endroit en arbitrant sur <strong>4 critères mesurables</strong> :
                </p>
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {[
                  {
                    icon: LayoutGrid,
                    title: '1. Expérience utilisateur',
                    desc: 'Est-ce clair, utile et agréable ? (Cartes, jauges et boutons standardisés réutilisables).',
                    accent: 'border-t-4 border-t-rose-500',
                    iconBg: 'bg-rose-50 text-rose-600',
                  },
                  {
                    icon: Gauge,
                    title: '2. Vitesse',
                    desc: 'Temps de réponse fluide : aiguillage en ~200 ms + mise en mémoire cache des API.',
                    accent: 'border-t-4 border-t-sky-500',
                    iconBg: 'bg-sky-50 text-sky-600',
                  },
                  {
                    icon: Coins,
                    title: '3. Coût & Sobriété',
                    desc: 'Moins de texte généré = moins de calcul serveur, moins d’énergie et facture réduite.',
                    accent: 'border-t-4 border-t-emerald-500',
                    iconBg: 'bg-emerald-50 text-emerald-600',
                  },
                  {
                    icon: ShieldCheck,
                    title: '4. Fiabilité & Sécurité',
                    desc: 'Seuil de confiance pour éviter d’inventer, clés API protégées, composants vérifiés.',
                    accent: 'border-t-4 border-t-amber-500',
                    iconBg: 'bg-amber-50 text-amber-600',
                  },
                ].map((pillar) => (
                  <div
                    key={pillar.title}
                    className={`rounded-2xl bg-white border border-slate-200 ${pillar.accent} p-6 sm:p-7 space-y-4 shadow-xs`}
                  >
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${pillar.iconBg}`}>
                      <pillar.icon className="w-6 h-6" />
                    </div>
                    <h2 className="font-extrabold text-xl sm:text-2xl text-slate-900">
                      {pillar.title}
                    </h2>
                    <p className="text-base sm:text-lg text-slate-600 leading-snug">
                      {pillar.desc}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SLIDE 9 — À vous de jouer ! */}
          {slideIndex === 8 && (
            <div className="space-y-6 text-center">
              <div className="space-y-2">
                <p className="text-base font-bold uppercase tracking-wider text-blue-600">
                  Slide 9 · Place à l’atelier
                </p>
                <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-900">
                  À vous de concevoir votre agent
                </h1>
                <p className="text-xl sm:text-2xl text-slate-600 max-w-3xl mx-auto">
                  5 étapes progressives : chaque étape débloque uniquement les briques dont vous avez besoin.
                </p>
              </div>

              <div className="grid sm:grid-cols-5 gap-4 text-left">
                {MISSIONS.map((m) => (
                  <div
                    key={m.id}
                    className="rounded-2xl bg-white border border-slate-200 p-5 space-y-2.5 shadow-xs flex flex-col"
                  >
                    <span className="inline-block self-start text-xs font-extrabold px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700">
                      Mission {m.id}
                    </span>
                    <div className="font-extrabold text-lg text-slate-900 leading-snug">
                      {m.title}
                    </div>
                    <p className="text-sm sm:text-base text-slate-600 leading-snug">
                      {m.goal}
                    </p>
                  </div>
                ))}
              </div>

              <div className="pt-2">
                <button
                  id="slide9-launch-studio"
                  type="button"
                  onClick={onLaunchDemoStudio}
                  className="inline-flex items-center gap-3 px-9 py-4 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xl shadow-md transition-all cursor-pointer active:scale-[0.98]"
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
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-200 text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Précédent</span>
        </button>

        {/* Points de progression cliquables */}
        <div className="flex items-center gap-2.5">
          {Array.from({ length: TOTAL_SLIDES }).map((_, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setSlideIndex(idx)}
              aria-label={`Aller à la slide ${idx + 1}`}
              className={`h-3 rounded-full transition-all cursor-pointer ${
                idx === slideIndex
                  ? 'w-9 bg-blue-600'
                  : idx < slideIndex
                    ? 'w-3 bg-blue-300 hover:bg-blue-400'
                    : 'w-3 bg-slate-200 hover:bg-slate-300'
              }`}
            />
          ))}
          <span className="ml-2 text-sm font-mono font-bold text-slate-600">
            {slideIndex + 1} / {TOTAL_SLIDES}
          </span>
        </div>

        <button
          id="presenter-next"
          type="button"
          onClick={goNext}
          disabled={slideIndex === TOTAL_SLIDES - 1}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold disabled:opacity-40 cursor-pointer"
        >
          <span>Suivant</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </footer>
    </div>
  );
}
