import { useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  CloudSun,
  Code2,
  Film,
  TrainFront,
  XCircle,
} from 'lucide-react';

export type UnderstandingEra = 'rules' | 'examples' | 'decision';

type PromptKey = 'meteo_exact' | 'meteo_rephrased' | 'series' | 'ambiguous';
type OutcomeTrack = 'meteo' | 'series' | 'fallback';

interface TestPrompt {
  key: PromptKey;
  label: string;
  shortSvg: string;
}

interface EraOutcome {
  track: OutcomeTrack;
  success: boolean;
  badge: string;
  svgStatus: string;
  explanation: string;
  signalColor: string;
  matchedKeyword?: string;
  matchedExample?: string;
  extractedEntity?: string;
}

const TEST_PROMPTS: TestPrompt[] = [
  {
    key: 'meteo_exact',
    label: '« Météo Brest »',
    shortSvg: '« Météo Brest »',
  },
  {
    key: 'meteo_rephrased',
    label: '« Faut-il un parapluie ? »',
    shortSvg: '« Faut-il un parapluie ? »',
  },
  {
    key: 'series',
    label: '« Une série ce soir ? »',
    shortSvg: '« Une série ce soir ? »',
  },
  {
    key: 'ambiguous',
    label: '« Ça va ? » (ambigu)',
    shortSvg: '« Ça va ? »',
  },
];

const OUTCOMES: Record<UnderstandingEra, Record<PromptKey, EraOutcome>> = {
  rules: {
    meteo_exact: {
      track: 'meteo',
      success: true,
      badge: 'Mot-clé trouvé : "météo"',
      svgStatus: '✓ Règle #1',
      explanation:
        'Le mot exact « météo » est dans la phrase : la règle SI / SINON ouvre la voie Météo.',
      signalColor: '#10b981',
      matchedKeyword: 'météo',
    },
    meteo_rephrased: {
      track: 'fallback',
      success: false,
      badge: 'Échec · 0 mot-clé trouvé',
      svgStatus: '✕ Bloqué !',
      explanation:
        'Le mot « météo » n’apparaît pas : la règle rigide échoue alors que le sens est évident pour un humain.',
      signalColor: '#e11d48',
    },
    series: {
      track: 'series',
      success: true,
      badge: 'Mot-clé trouvé : "série"',
      svgStatus: '✓ Règle #2',
      explanation:
        'Le mot exact « série » est détecté : la règle rigide déclenche la voie Séries TV.',
      signalColor: '#0284c7',
      matchedKeyword: 'série',
    },
    ambiguous: {
      track: 'fallback',
      success: false,
      badge: '0 mot-clé reconnu',
      svgStatus: '✕ Inconnu',
      explanation:
        'Aucun mot de la liste n’est présent : le bot renvoie un message d’erreur générique.',
      signalColor: '#d97706',
    },
  },
  examples: {
    meteo_exact: {
      track: 'meteo',
      success: true,
      badge: 'Proche de l’exemple #12 (92 %)',
      svgStatus: '✓ Exemple #12',
      explanation:
        'Ressemble aux exemples entraînés pour Météo et extrait la donnée clé « Ville = Brest ».',
      signalColor: '#10b981',
      matchedExample: '« Quel temps à Lyon ? »',
      extractedEntity: 'Ville : Brest',
    },
    meteo_rephrased: {
      track: 'fallback',
      success: false,
      badge: 'Formulation non apprise (48 %)',
      svgStatus: '? Non appris',
      explanation:
        'Le mot « parapluie » n’était pas dans les 200 phrases d’exemples : il faut ajouter des exemples et ré-entraîner le bot à la main.',
      signalColor: '#e11d48',
      matchedExample: 'Aucun exemple proche',
    },
    series: {
      track: 'series',
      success: true,
      badge: 'Proche de l’exemple #84 (88 %)',
      svgStatus: '✓ Exemple #84',
      explanation:
        'Reconnaît l’intention Séries TV grâce aux exemples appris et repère la donnée « Moment = ce soir ».',
      signalColor: '#0284c7',
      matchedExample: '« Conseille-moi une série »',
      extractedEntity: 'Moment : ce soir',
    },
    ambiguous: {
      track: 'fallback',
      success: false,
      badge: 'Hors exemples (19 %)',
      svgStatus: '✕ Hors base',
      explanation:
        'La phrase ne ressemble à aucun exemple appris : le bot ne reconnaît aucune intention.',
      signalColor: '#d97706',
      matchedExample: 'Aucun exemple proche',
    },
  },
  decision: {
    meteo_exact: {
      track: 'meteo',
      success: true,
      badge: 'Confiance 98 % · ~200 ms',
      svgStatus: '→ Voie 1 !',
      explanation:
        'L’aiguillage IA bascule instantanément vers la voie Météo (feu vert, 0 texte généré).',
      signalColor: '#10b981',
    },
    meteo_rephrased: {
      track: 'meteo',
      success: true,
      badge: 'Confiance 95 % · Sans ré-entraînement',
      svgStatus: '→ Voie 1 !',
      explanation:
        'Comprend directement que « parapluie » concerne la météo, sans avoir besoin de 200 exemples écrits à la main !',
      signalColor: '#10b981',
    },
    series: {
      track: 'series',
      success: true,
      badge: 'Confiance 94 % · ~200 ms',
      svgStatus: '→ Voie 2 !',
      explanation:
        'Comprend la demande libre et oriente directement vers la voie Séries TV.',
      signalColor: '#0284c7',
    },
    ambiguous: {
      track: 'fallback',
      success: false,
      badge: 'Confiance 31 % (< seuil 75 %)',
      svgStatus: '→ Sécurité',
      explanation:
        'Doute trop élevé : l’aiguillage dévie vers la voie de sécurité pour demander une précision au lieu d’inventer.',
      signalColor: '#d97706',
    },
  },
};

const ERA_HEADER: Record<
  UnderstandingEra,
  { title: string; subtitle: string; iconBg: string; icon: typeof TrainFront }
> = {
  rules: {
    title: '2010 · Filtre à règles rigides (Testez les 4 messages)',
    subtitle:
      'Le programme teste chaque mot-clé un par un : rapide, mais incapable de comprendre une phrase reformulée.',
    iconBg: 'bg-slate-200 text-slate-800',
    icon: Code2,
  },
  examples: {
    title: '2018 · Apprentissage par exemples (Testez les 4 messages)',
    subtitle:
      'Le bot compare la phrase à une base d’exemples préparés à la main : plus souple, mais fragile dès qu’une formulation manque.',
    iconBg: 'bg-sky-100 text-sky-700',
    icon: BookOpen,
  },
  decision: {
    title: '2026 · Aiguillage IA / Modèle de décision (Testez les 4 messages)',
    subtitle:
      'Comme un aiguillage ferroviaire, le modèle comprend le sens, oriente sans rédiger de texte et gère le doute avec un seuil.',
    iconBg: 'bg-amber-100 text-amber-700',
    icon: TrainFront,
  },
};

interface RailwaySwitchDiagramProps {
  era?: UnderstandingEra;
}

/**
 * Schéma interactif de la Slide 4 illustrant l'évolution de la compréhension
 * sur les mêmes phrases de test :
 * 1) 2010 : Règles rigides (SI mot-clé)
 * 2) 2018 : Apprentissage par exemples (base de phrases + données clés)
 * 3) 2026 : Modèle de décision (aiguillage ferroviaire IA + seuil de sécurité)
 */
export function RailwaySwitchDiagram({ era = 'decision' }: RailwaySwitchDiagramProps) {
  const [selectedPrompt, setSelectedPrompt] = useState<PromptKey>('meteo_rephrased');

  const prompt =
    TEST_PROMPTS.find((p) => p.key === selectedPrompt) ?? TEST_PROMPTS[0];
  const outcome = OUTCOMES[era][selectedPrompt];
  const header = ERA_HEADER[era];
  const HeaderIcon = header.icon;

  const trackY =
    outcome.track === 'meteo' ? 50 : outcome.track === 'series' ? 120 : 190;
  const switchBladeEndY =
    outcome.track === 'meteo' ? 98 : outcome.track === 'series' ? 120 : 142;

  const fallbackTitle =
    era === 'rules'
      ? 'Incompris / Erreur'
      : era === 'examples'
        ? 'Non appris'
        : 'Voie de sécurité';
  const fallbackSubtitle =
    era === 'rules'
      ? 'Aucun mot-clé trouvé'
      : era === 'examples'
        ? 'Exemples manquants'
        : 'Demander une précision';

  return (
    <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 shadow-xs space-y-3">
      {/* En-tête + 4 boutons de phrases de test communs aux 3 époques */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5">
          <div
            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${header.iconBg}`}
          >
            <HeaderIcon className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
              {header.title}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600">{header.subtitle}</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {TEST_PROMPTS.map((item) => {
            const active = item.key === selectedPrompt;
            const itemOutcome = OUTCOMES[era][item.key];
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setSelectedPrompt(item.key)}
                className={`px-3 py-1.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                  active
                    ? !itemOutcome.success
                      ? itemOutcome.signalColor === '#e11d48'
                        ? 'bg-rose-600 text-white shadow-xs'
                        : 'bg-amber-600 text-white shadow-xs'
                      : 'bg-slate-900 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Zone SVG interactive adaptée à l'époque choisie */}
      <div className="rounded-2xl bg-slate-50 border border-slate-200 p-2.5 sm:p-3 overflow-hidden">
        {/* === MODE 1 : 2010 RÈGLES RIGIDES (SI / SINON) === */}
        {era === 'rules' && (
          <svg
            viewBox="0 0 960 240"
            className="w-full h-auto max-h-[180px]"
            role="img"
            aria-label="Schéma interactif des règles rigides par mots-clés (2010)"
          >
            {/* Ligne d'entrée rigide */}
            <line
              x1="30"
              y1="120"
              x2="285"
              y2="120"
              stroke="#64748b"
              strokeWidth="6"
            />
            <polygon points="285,112 299,120 285,128" fill="#64748b" />

            {/* Connecteurs orthogonaux (angles droits = logique rigide SI / SINON) */}
            <path
              d="M 480 65 L 545 65 L 545 50 L 730 50"
              fill="none"
              stroke={outcome.track === 'meteo' ? '#10b981' : '#cbd5e1'}
              strokeWidth={outcome.track === 'meteo' ? 8 : 5}
              style={{ transition: 'stroke 250ms ease' }}
            />
            <path
              d="M 480 120 L 730 120"
              fill="none"
              stroke={outcome.track === 'series' ? '#0284c7' : '#cbd5e1'}
              strokeWidth={outcome.track === 'series' ? 8 : 5}
              style={{ transition: 'stroke 250ms ease' }}
            />
            <path
              d="M 480 175 L 545 175 L 545 190 L 730 190"
              fill="none"
              stroke={outcome.track === 'fallback' ? outcome.signalColor : '#cbd5e1'}
              strokeWidth={outcome.track === 'fallback' ? 8 : 5}
              strokeDasharray={outcome.track === 'fallback' ? undefined : '8 6'}
              style={{ transition: 'stroke 250ms ease' }}
            />

            {/* Bloc central : Liste de règles SI / SINON */}
            <rect
              x="298"
              y="26"
              width="184"
              height="188"
              rx="14"
              fill="#1e293b"
              stroke="#334155"
              strokeWidth="2"
            />
            <text
              x="390"
              y="46"
              textAnchor="middle"
              fill="#94a3b8"
              fontSize="11"
              fontWeight="800"
              fontFamily="Plus Jakarta Sans, sans-serif"
            >
              RÈGLES SI / SINON
            </text>

            {/* Règle 1 : contient "météo" */}
            <rect
              x="312"
              y="54"
              width="156"
              height="38"
              rx="8"
              fill={outcome.track === 'meteo' ? '#065f46' : '#0f172a'}
              stroke={outcome.track === 'meteo' ? '#10b981' : '#475569'}
              strokeWidth={outcome.track === 'meteo' ? 2.5 : 1}
            />
            <text
              x="390"
              y="77"
              textAnchor="middle"
              fill={outcome.track === 'meteo' ? '#ecfdf5' : '#cbd5e1'}
              fontSize="12"
              fontWeight="700"
              fontFamily="JetBrains Mono, monospace"
            >
              SI contient "météo"
            </text>

            {/* Règle 2 : contient "série" */}
            <rect
              x="312"
              y="101"
              width="156"
              height="38"
              rx="8"
              fill={outcome.track === 'series' ? '#075985' : '#0f172a'}
              stroke={outcome.track === 'series' ? '#38bdf8' : '#475569'}
              strokeWidth={outcome.track === 'series' ? 2.5 : 1}
            />
            <text
              x="390"
              y="124"
              textAnchor="middle"
              fill={outcome.track === 'series' ? '#f0f9ff' : '#cbd5e1'}
              fontSize="12"
              fontWeight="700"
              fontFamily="JetBrains Mono, monospace"
            >
              SI contient "série"
            </text>

            {/* Règle 3 : SINON erreur */}
            <rect
              x="312"
              y="148"
              width="156"
              height="48"
              rx="8"
              fill={
                outcome.track === 'fallback'
                  ? outcome.signalColor === '#e11d48'
                    ? '#881337'
                    : '#78350f'
                  : '#0f172a'
              }
              stroke={
                outcome.track === 'fallback' ? outcome.signalColor : '#475569'
              }
              strokeWidth={outcome.track === 'fallback' ? 2.5 : 1}
            />
            <text
              x="390"
              y="169"
              textAnchor="middle"
              fill={outcome.track === 'fallback' ? '#ffffff' : '#94a3b8'}
              fontSize="12"
              fontWeight="700"
              fontFamily="JetBrains Mono, monospace"
            >
              SINON → Échec
            </text>
            <text
              x="390"
              y="186"
              textAnchor="middle"
              fill={outcome.track === 'fallback' ? '#fecdd3' : '#64748b'}
              fontSize="10"
              fontWeight="600"
              fontFamily="Plus Jakarta Sans, sans-serif"
            >
              (0 tolérance reformulation)
            </text>

            {/* Message entrant à gauche */}
            <rect x="26" y="88" width="230" height="64" rx="14" fill="#2563eb" />
            <text
              x="141"
              y="113"
              textAnchor="middle"
              fill="#bfdbfe"
              fontSize="11"
              fontWeight="700"
              fontFamily="Plus Jakarta Sans, sans-serif"
            >
              MESSAGE UTILISATEUR
            </text>
            <text
              x="141"
              y="136"
              textAnchor="middle"
              fill="#ffffff"
              fontSize="14"
              fontWeight="800"
              fontFamily="Plus Jakarta Sans, sans-serif"
            >
              {prompt.shortSvg}
            </text>

            {/* Badge de résultat glissant sur la voie active */}
            <g
              style={{
                transform: `translateY(${trackY - 120}px)`,
                transition: 'transform 320ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
              <rect
                x="570"
                y="98"
                width="132"
                height="44"
                rx="12"
                fill={outcome.signalColor}
              />
              <text
                x="636"
                y="125"
                textAnchor="middle"
                fill="#ffffff"
                fontSize="14"
                fontWeight="800"
                fontFamily="Plus Jakarta Sans, sans-serif"
              >
                {outcome.svgStatus}
              </text>
            </g>

            {/* Destinations à droite */}
            <DestinationBoxes
              activeTrack={outcome.track}
              fallbackColor={outcome.signalColor}
              fallbackTitle={fallbackTitle}
              fallbackSubtitle={fallbackSubtitle}
            />
          </svg>
        )}

        {/* === MODE 2 : 2018 APPRENTISSAGE PAR EXEMPLES === */}
        {era === 'examples' && (
          <svg
            viewBox="0 0 960 240"
            className="w-full h-auto max-h-[180px]"
            role="img"
            aria-label="Schéma interactif de l'apprentissage par exemples (2018)"
          >
            {/* Flux d'entrée */}
            <line
              x1="30"
              y1="120"
              x2="282"
              y2="120"
              stroke="#0284c7"
              strokeWidth="6"
              strokeDasharray="8 6"
            />
            <polygon points="282,112 296,120 282,128" fill="#0284c7" />

            {/* Liaisons vers les 3 sorties */}
            <path
              d="M 504 100 C 565 100, 580 50, 640 50 L 730 50"
              fill="none"
              stroke={outcome.track === 'meteo' ? '#10b981' : '#cbd5e1'}
              strokeWidth={outcome.track === 'meteo' ? 9 : 5}
              style={{ transition: 'stroke 280ms ease' }}
            />
            <path
              d="M 504 120 L 730 120"
              fill="none"
              stroke={outcome.track === 'series' ? '#0284c7' : '#cbd5e1'}
              strokeWidth={outcome.track === 'series' ? 9 : 5}
              style={{ transition: 'stroke 280ms ease' }}
            />
            <path
              d="M 504 140 C 565 140, 580 190, 640 190 L 730 190"
              fill="none"
              stroke={outcome.track === 'fallback' ? outcome.signalColor : '#cbd5e1'}
              strokeWidth={outcome.track === 'fallback' ? 9 : 5}
              strokeDasharray={outcome.track === 'fallback' ? undefined : '10 6'}
              style={{ transition: 'stroke 280ms ease' }}
            />

            {/* Bloc central : Base de 200 exemples + Extracteur */}
            <rect
              x="294"
              y="22"
              width="212"
              height="196"
              rx="16"
              fill="#f0f9ff"
              stroke="#0284c7"
              strokeWidth="2.5"
            />
            <text
              x="400"
              y="44"
              textAnchor="middle"
              fill="#0369a1"
              fontSize="11"
              fontWeight="800"
              fontFamily="Plus Jakarta Sans, sans-serif"
            >
              BASE D’EXEMPLES (200 PHRASES)
            </text>

            {/* Mini cartes d'exemples entraînés */}
            <rect
              x="308"
              y="54"
              width="184"
              height="30"
              rx="8"
              fill={outcome.track === 'meteo' ? '#d1fae5' : '#ffffff'}
              stroke={outcome.track === 'meteo' ? '#10b981' : '#bae6fd'}
              strokeWidth={outcome.track === 'meteo' ? 2 : 1}
            />
            <text
              x="400"
              y="73"
              textAnchor="middle"
              fill="#0f172a"
              fontSize="11"
              fontWeight="700"
              fontFamily="Plus Jakarta Sans, sans-serif"
            >
              #12 « Quel temps à Lyon ? »
            </text>

            <rect
              x="308"
              y="91"
              width="184"
              height="30"
              rx="8"
              fill={outcome.track === 'series' ? '#e0f2fe' : '#ffffff'}
              stroke={outcome.track === 'series' ? '#0284c7' : '#bae6fd'}
              strokeWidth={outcome.track === 'series' ? 2 : 1}
            />
            <text
              x="400"
              y="110"
              textAnchor="middle"
              fill="#0f172a"
              fontSize="11"
              fontWeight="700"
              fontFamily="Plus Jakarta Sans, sans-serif"
            >
              #84 « Conseille-moi une série »
            </text>

            <rect
              x="308"
              y="128"
              width="184"
              height="30"
              rx="8"
              fill="#ffffff"
              stroke="#bae6fd"
              strokeWidth="1"
              strokeDasharray="4 3"
            />
            <text
              x="400"
              y="147"
              textAnchor="middle"
              fill="#64748b"
              fontSize="11"
              fontWeight="600"
              fontFamily="Plus Jakarta Sans, sans-serif"
            >
              + 198 autres phrases saisies à la main
            </text>

            {/* Zone extraction de données clés */}
            <rect
              x="308"
              y="167"
              width="184"
              height="38"
              rx="8"
              fill={outcome.extractedEntity ? '#0f172a' : '#fff1f2'}
              stroke={outcome.extractedEntity ? '#0f172a' : '#fda4af'}
              strokeWidth="1.5"
            />
            <text
              x="400"
              y="183"
              textAnchor="middle"
              fill={outcome.extractedEntity ? '#7dd3fc' : '#be123c'}
              fontSize="9.5"
              fontWeight="800"
              fontFamily="Plus Jakarta Sans, sans-serif"
            >
              {outcome.extractedEntity
                ? 'DONNÉE CLÉ EXTRAITE'
                : 'PROBLÈME DE COUVERTURE'}
            </text>
            <text
              x="400"
              y="198"
              textAnchor="middle"
              fill={outcome.extractedEntity ? '#ffffff' : '#9f1239'}
              fontSize="11.5"
              fontWeight="700"
              fontFamily="JetBrains Mono, monospace"
            >
              {outcome.extractedEntity || 'Exemple absent de la base'}
            </text>

            {/* Message entrant à gauche */}
            <rect x="26" y="88" width="230" height="64" rx="14" fill="#2563eb" />
            <text
              x="141"
              y="113"
              textAnchor="middle"
              fill="#bfdbfe"
              fontSize="11"
              fontWeight="700"
              fontFamily="Plus Jakarta Sans, sans-serif"
            >
              MESSAGE UTILISATEUR
            </text>
            <text
              x="141"
              y="136"
              textAnchor="middle"
              fill="#ffffff"
              fontSize="14"
              fontWeight="800"
              fontFamily="Plus Jakarta Sans, sans-serif"
            >
              {prompt.shortSvg}
            </text>

            {/* Pastille résultat sur la voie active */}
            <g
              style={{
                transform: `translateY(${trackY - 120}px)`,
                transition: 'transform 320ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
              <rect
                x="568"
                y="98"
                width="138"
                height="44"
                rx="12"
                fill={outcome.signalColor}
              />
              <text
                x="637"
                y="125"
                textAnchor="middle"
                fill="#ffffff"
                fontSize="13.5"
                fontWeight="800"
                fontFamily="Plus Jakarta Sans, sans-serif"
              >
                {outcome.svgStatus}
              </text>
            </g>

            {/* Destinations à droite */}
            <DestinationBoxes
              activeTrack={outcome.track}
              fallbackColor={outcome.signalColor}
              fallbackTitle={fallbackTitle}
              fallbackSubtitle={fallbackSubtitle}
            />
          </svg>
        )}

        {/* === MODE 3 : 2026 AIGUILLAGE IA (MODÈLE DE DÉCISION) === */}
        {era === 'decision' && (
          <svg
            viewBox="0 0 960 240"
            className="w-full h-auto max-h-[180px]"
            role="img"
            aria-label="Schéma ferroviaire interactif illustrant l'aiguillage d'un modèle de décision (2026)"
          >
            {/* Voie principale d'entrée */}
            <line
              x1="30"
              y1="120"
              x2="360"
              y2="120"
              stroke="#cbd5e1"
              strokeWidth="14"
              strokeLinecap="round"
            />
            <line
              x1="30"
              y1="120"
              x2="360"
              y2="120"
              stroke="#475569"
              strokeWidth="4"
              strokeDasharray="10 8"
            />

            {/* Voie 1 : Météo (haut) */}
            <path
              d="M 360 120 C 460 120, 480 50, 580 50 L 920 50"
              fill="none"
              stroke={outcome.track === 'meteo' ? '#10b981' : '#cbd5e1'}
              strokeWidth={outcome.track === 'meteo' ? 12 : 10}
              strokeLinecap="round"
              style={{ transition: 'stroke 300ms ease' }}
            />

            {/* Voie 2 : Séries TV (milieu) */}
            <path
              d="M 360 120 L 920 120"
              fill="none"
              stroke={outcome.track === 'series' ? '#0284c7' : '#cbd5e1'}
              strokeWidth={outcome.track === 'series' ? 12 : 10}
              strokeLinecap="round"
              style={{ transition: 'stroke 300ms ease' }}
            />

            {/* Voie 3 : Voie de sécurité (bas) */}
            <path
              d="M 360 120 C 460 120, 480 190, 580 190 L 920 190"
              fill="none"
              stroke={outcome.track === 'fallback' ? '#d97706' : '#cbd5e1'}
              strokeWidth={outcome.track === 'fallback' ? 12 : 10}
              strokeLinecap="round"
              strokeDasharray={outcome.track === 'fallback' ? undefined : '12 8'}
              style={{ transition: 'stroke 300ms ease' }}
            />

            {/* Boîtier Poste d'aiguillage */}
            <rect x="285" y="74" width="150" height="92" rx="18" fill="#0f172a" />
            <text
              x="360"
              y="108"
              textAnchor="middle"
              fill="#fbbf24"
              fontSize="13"
              fontWeight="800"
              fontFamily="Plus Jakarta Sans, sans-serif"
            >
              AIGUILLAGE IA
            </text>
            <text
              x="360"
              y="129"
              textAnchor="middle"
              fill="#f8fafc"
              fontSize="12"
              fontWeight="700"
              fontFamily="Plus Jakarta Sans, sans-serif"
            >
              Modèle de décision
            </text>
            <text
              x="360"
              y="149"
              textAnchor="middle"
              fill="#94a3b8"
              fontSize="11"
              fontWeight="600"
              fontFamily="Plus Jakarta Sans, sans-serif"
            >
              0 texte généré · ~200 ms
            </text>

            {/* Lame mobile d'aiguillage animée */}
            <line
              x1="435"
              y1="120"
              x2="486"
              y2={switchBladeEndY}
              stroke={outcome.signalColor}
              strokeWidth="7"
              strokeLinecap="round"
              style={{ transition: 'all 320ms cubic-bezier(0.22, 1, 0.36, 1)' }}
            />
            <circle cx="435" cy="120" r="7" fill="#fbbf24" />

            {/* Message entrant à gauche */}
            <rect x="26" y="88" width="230" height="64" rx="14" fill="#2563eb" />
            <text
              x="141"
              y="113"
              textAnchor="middle"
              fill="#bfdbfe"
              fontSize="11"
              fontWeight="700"
              fontFamily="Plus Jakarta Sans, sans-serif"
            >
              MESSAGE UTILISATEUR
            </text>
            <text
              x="141"
              y="136"
              textAnchor="middle"
              fill="#ffffff"
              fontSize="14"
              fontWeight="800"
              fontFamily="Plus Jakarta Sans, sans-serif"
            >
              {prompt.shortSvg}
            </text>

            {/* Train orienté sur la voie active */}
            <g
              style={{
                transform: `translateY(${trackY - 120}px)`,
                transition: 'transform 350ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
              <rect
                x="575"
                y="98"
                width="128"
                height="44"
                rx="12"
                fill={outcome.signalColor}
              />
              <text
                x="639"
                y="125"
                textAnchor="middle"
                fill="#ffffff"
                fontSize="14"
                fontWeight="800"
                fontFamily="Plus Jakarta Sans, sans-serif"
              >
                {outcome.svgStatus}
              </text>
            </g>

            {/* Gares de destination à droite */}
            <DestinationBoxes
              activeTrack={outcome.track}
              fallbackColor={outcome.signalColor}
              fallbackTitle={fallbackTitle}
              fallbackSubtitle={fallbackSubtitle}
            />
          </svg>
        )}
      </div>

      {/* Légende résultat claire en grand format */}
      <div
        className={`rounded-xl px-4 py-3 border flex flex-wrap items-center justify-between gap-2 text-sm sm:text-base font-semibold ${
          outcome.success
            ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
            : outcome.signalColor === '#e11d48'
              ? 'bg-rose-50 border-rose-200 text-rose-950'
              : 'bg-amber-50 border-amber-300 text-amber-950'
        }`}
      >
        <div className="flex items-center gap-2.5">
          {outcome.track === 'meteo' && (
            <CloudSun className="w-5 h-5 text-emerald-600 shrink-0" />
          )}
          {outcome.track === 'series' && (
            <Film className="w-5 h-5 text-sky-600 shrink-0" />
          )}
          {outcome.track === 'fallback' &&
            (outcome.signalColor === '#e11d48' ? (
              <XCircle className="w-5 h-5 text-rose-600 shrink-0" />
            ) : (
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
            ))}
          <span>{outcome.explanation}</span>
        </div>
        <span className="inline-flex items-center gap-1.5 font-mono text-xs sm:text-sm font-extrabold px-3 py-1 rounded-lg bg-white/90 border border-black/10 shrink-0">
          {outcome.success ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          ) : outcome.signalColor === '#e11d48' ? (
            <XCircle className="w-4 h-4 text-rose-600" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-amber-600" />
          )}
          {outcome.badge}
        </span>
      </div>
    </div>
  );
}

/** Gares de destination partagées à droite des 3 schémas SVG. */
function DestinationBoxes({
  activeTrack,
  fallbackColor,
  fallbackTitle,
  fallbackSubtitle,
}: {
  activeTrack: OutcomeTrack;
  fallbackColor: string;
  fallbackTitle: string;
  fallbackSubtitle: string;
}) {
  const isFallbackError = fallbackColor === '#e11d48';
  return (
    <>
      <g>
        <rect
          x="730"
          y="22"
          width="205"
          height="54"
          rx="14"
          fill={activeTrack === 'meteo' ? '#ecfdf5' : '#ffffff'}
          stroke={activeTrack === 'meteo' ? '#10b981' : '#cbd5e1'}
          strokeWidth={activeTrack === 'meteo' ? 3 : 1.5}
        />
        <text
          x="832"
          y="47"
          textAnchor="middle"
          fill="#0f172a"
          fontSize="15"
          fontWeight="800"
          fontFamily="Plus Jakarta Sans, sans-serif"
        >
          Voie 1 · Météo
        </text>
        <text
          x="832"
          y="65"
          textAnchor="middle"
          fill="#059669"
          fontSize="12"
          fontWeight="700"
          fontFamily="Plus Jakarta Sans, sans-serif"
        >
          API Open-Meteo
        </text>
      </g>

      <g>
        <rect
          x="730"
          y="93"
          width="205"
          height="54"
          rx="14"
          fill={activeTrack === 'series' ? '#f0f9ff' : '#ffffff'}
          stroke={activeTrack === 'series' ? '#0284c7' : '#cbd5e1'}
          strokeWidth={activeTrack === 'series' ? 3 : 1.5}
        />
        <text
          x="832"
          y="118"
          textAnchor="middle"
          fill="#0f172a"
          fontSize="15"
          fontWeight="800"
          fontFamily="Plus Jakarta Sans, sans-serif"
        >
          Voie 2 · Séries TV
        </text>
        <text
          x="832"
          y="136"
          textAnchor="middle"
          fill="#0284c7"
          fontSize="12"
          fontWeight="700"
          fontFamily="Plus Jakarta Sans, sans-serif"
        >
          API TVMaze
        </text>
      </g>

      <g>
        <rect
          x="730"
          y="164"
          width="205"
          height="54"
          rx="14"
          fill={
            activeTrack === 'fallback'
              ? isFallbackError
                ? '#fff1f2'
                : '#fffbeb'
              : '#ffffff'
          }
          stroke={activeTrack === 'fallback' ? fallbackColor : '#cbd5e1'}
          strokeWidth={activeTrack === 'fallback' ? 3 : 1.5}
        />
        <text
          x="832"
          y="189"
          textAnchor="middle"
          fill="#0f172a"
          fontSize="15"
          fontWeight="800"
          fontFamily="Plus Jakarta Sans, sans-serif"
        >
          {fallbackTitle}
        </text>
        <text
          x="832"
          y="207"
          textAnchor="middle"
          fill={isFallbackError ? '#be123c' : '#b45309'}
          fontSize="12"
          fontWeight="700"
          fontFamily="Plus Jakarta Sans, sans-serif"
        >
          {fallbackSubtitle}
        </text>
      </g>
    </>
  );
}
