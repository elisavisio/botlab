import { useState } from 'react';
import { AlertTriangle, CheckCircle2, CloudSun, Film, TrainFront } from 'lucide-react';

type TrackKey = 'meteo' | 'series' | 'securite';

interface Scenario {
  key: TrackKey;
  prompt: string;
  label: string;
  score: string;
  explanation: string;
  signalColor: string;
}

const SCENARIOS: Scenario[] = [
  {
    key: 'meteo',
    prompt: '« Il pleut à Brest ? »',
    label: 'Voie 1 · Service Météo',
    score: 'Confiance 98 %',
    explanation: 'L’aiguillage bascule instantanément vers la voie Météo (feu vert).',
    signalColor: '#10b981',
  },
  {
    key: 'series',
    prompt: '« Note de Stranger Things »',
    label: 'Voie 2 · Service Séries TV',
    score: 'Confiance 94 %',
    explanation: 'L’aiguillage oriente la demande vers la voie Séries TV (feu vert).',
    signalColor: '#0284c7',
  },
  {
    key: 'securite',
    prompt: '« Ça va ? » (ambigu)',
    label: 'Voie de sécurité · Précision',
    score: 'Confiance 31 % (< seuil 75 %)',
    explanation: 'Doute trop élevé : l’aiguillage dévie vers la voie de sécurité au lieu d’inventer.',
    signalColor: '#d97706',
  },
];

/**
 * Schéma ferroviaire interactif introduisant le concept d'aiguillage (Routeur de décision)
 * avant la démo live de gemini-decision-1.
 */
export function RailwaySwitchDiagram() {
  const [selected, setSelected] = useState<TrackKey>('meteo');
  const current = SCENARIOS.find((s) => s.key === selected) ?? SCENARIOS[0];

  // Position Y cible du train sur la voie sélectionnée
  const trainY = selected === 'meteo' ? 50 : selected === 'series' ? 120 : 190;
  // Point d'extrémité de la lame mobile d'aiguillage
  const switchBladeEndY = selected === 'meteo' ? 98 : selected === 'series' ? 120 : 142;

  return (
    <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 shadow-xs space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
            <TrainFront className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
              Comment fonctionne un aiguillage IA ? (Cliquez sur un message)
            </h2>
            <p className="text-xs sm:text-sm text-slate-600">
              Comme un aiguillage ferroviaire, le routeur oriente chaque message vers la bonne voie sans rédiger de texte.
            </p>
          </div>
        </div>

        {/* Boutons de test interactifs */}
        <div className="flex flex-wrap gap-2">
          {SCENARIOS.map((sc) => {
            const active = sc.key === selected;
            return (
              <button
                key={sc.key}
                type="button"
                onClick={() => setSelected(sc.key)}
                className={`px-3.5 py-1.5 rounded-xl text-sm font-bold transition-all cursor-pointer ${
                  active
                    ? sc.key === 'securite'
                      ? 'bg-amber-600 text-white shadow-xs'
                      : 'bg-slate-900 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {sc.prompt}
              </button>
            );
          })}
        </div>
      </div>

      {/* Schéma SVG ferroviaire animé pleine largeur */}
      <div className="rounded-2xl bg-slate-50 border border-slate-200 p-2.5 sm:p-3 overflow-hidden">
        <svg
          viewBox="0 0 960 240"
          className="w-full h-auto max-h-[180px]"
          role="img"
          aria-label="Schéma ferroviaire interactif illustrant l'aiguillage d'un routeur de décision"
        >
          {/* Voie principale d'entrée (gauche -> poste d'aiguillage) */}
          <line x1="30" y1="120" x2="360" y2="120" stroke="#cbd5e1" strokeWidth="14" strokeLinecap="round" />
          <line x1="30" y1="120" x2="360" y2="120" stroke="#475569" strokeWidth="4" strokeDasharray="10 8" />

          {/* Voie 1 : Météo (haut) */}
          <path
            d="M 360 120 C 460 120, 480 50, 580 50 L 920 50"
            fill="none"
            stroke={selected === 'meteo' ? '#10b981' : '#cbd5e1'}
            strokeWidth={selected === 'meteo' ? 12 : 10}
            strokeLinecap="round"
            style={{ transition: 'stroke 300ms ease' }}
          />

          {/* Voie 2 : Séries TV (milieu) */}
          <path
            d="M 360 120 L 920 120"
            fill="none"
            stroke={selected === 'series' ? '#0284c7' : '#cbd5e1'}
            strokeWidth={selected === 'series' ? 12 : 10}
            strokeLinecap="round"
            style={{ transition: 'stroke 300ms ease' }}
          />

          {/* Voie 3 : Voie de sécurité (bas) */}
          <path
            d="M 360 120 C 460 120, 480 190, 580 190 L 920 190"
            fill="none"
            stroke={selected === 'securite' ? '#d97706' : '#cbd5e1'}
            strokeWidth={selected === 'securite' ? 12 : 10}
            strokeLinecap="round"
            strokeDasharray={selected === 'securite' ? undefined : '12 8'}
            style={{ transition: 'stroke 300ms ease' }}
          />

          {/* Boîtier Poste d'aiguillage (Routeur de décision) */}
          <rect x="295" y="76" width="136" height="88" rx="18" fill="#0f172a" />
          <text x="363" y="110" textAnchor="middle" fill="#fbbf24" fontSize="13" fontWeight="800" fontFamily="Plus Jakarta Sans, sans-serif">
            AIGUILLAGE IA
          </text>
          <text x="363" y="131" textAnchor="middle" fill="#f8fafc" fontSize="12" fontWeight="600" fontFamily="JetBrains Mono, monospace">
            gemini-decision-1
          </text>
          <text x="363" y="150" textAnchor="middle" fill="#94a3b8" fontSize="11" fontWeight="600" fontFamily="Plus Jakarta Sans, sans-serif">
            0 token de sortie
          </text>

          {/* Lame mobile d'aiguillage animée */}
          <line
            x1="431"
            y1="120"
            x2="482"
            y2={switchBladeEndY}
            stroke={current.signalColor}
            strokeWidth="7"
            strokeLinecap="round"
            style={{ transition: 'all 320ms cubic-bezier(0.22, 1, 0.36, 1)' }}
          />
          <circle cx="431" cy="120" r="7" fill="#fbbf24" />

          {/* Train / Message entrant à gauche */}
          <rect x="38" y="92" width="215" height="56" rx="14" fill="#2563eb" />
          <text x="145" y="116" textAnchor="middle" fill="#bfdbfe" fontSize="11" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif">
            MESSAGE UTILISATEUR
          </text>
          <text x="145" y="136" textAnchor="middle" fill="#ffffff" fontSize="14" fontWeight="800" fontFamily="Plus Jakarta Sans, sans-serif">
            {current.prompt}
          </text>

          {/* Train orienté sur la voie active */}
          <g style={{ transform: `translateY(${trainY - 120}px)`, transition: 'transform 350ms cubic-bezier(0.22, 1, 0.36, 1)' }}>
            <rect x="575" y="98" width="128" height="44" rx="12" fill={current.signalColor} />
            <text x="639" y="125" textAnchor="middle" fill="#ffffff" fontSize="14" fontWeight="800" fontFamily="Plus Jakarta Sans, sans-serif">
              → Routé !
            </text>
          </g>

          {/* Gares de destination à droite */}
          <g>
            <rect
              x="730"
              y="22"
              width="205"
              height="54"
              rx="14"
              fill={selected === 'meteo' ? '#ecfdf5' : '#ffffff'}
              stroke={selected === 'meteo' ? '#10b981' : '#cbd5e1'}
              strokeWidth={selected === 'meteo' ? 3 : 1.5}
            />
            <text x="832" y="47" textAnchor="middle" fill="#0f172a" fontSize="15" fontWeight="800" fontFamily="Plus Jakarta Sans, sans-serif">
              Voie 1 · Météo
            </text>
            <text x="832" y="65" textAnchor="middle" fill="#059669" fontSize="12" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif">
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
              fill={selected === 'series' ? '#f0f9ff' : '#ffffff'}
              stroke={selected === 'series' ? '#0284c7' : '#cbd5e1'}
              strokeWidth={selected === 'series' ? 3 : 1.5}
            />
            <text x="832" y="118" textAnchor="middle" fill="#0f172a" fontSize="15" fontWeight="800" fontFamily="Plus Jakarta Sans, sans-serif">
              Voie 2 · Séries TV
            </text>
            <text x="832" y="136" textAnchor="middle" fill="#0284c7" fontSize="12" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif">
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
              fill={selected === 'securite' ? '#fffbeb' : '#ffffff'}
              stroke={selected === 'securite' ? '#d97706' : '#cbd5e1'}
              strokeWidth={selected === 'securite' ? 3 : 1.5}
            />
            <text x="832" y="189" textAnchor="middle" fill="#0f172a" fontSize="15" fontWeight="800" fontFamily="Plus Jakarta Sans, sans-serif">
              Voie de sécurité
            </text>
            <text x="832" y="207" textAnchor="middle" fill="#b45309" fontSize="12" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif">
              Demander une précision
            </text>
          </g>
        </svg>
      </div>

      {/* Légende résultat claire en grand format */}
      <div
        className={`rounded-xl px-4 py-3 border flex flex-wrap items-center justify-between gap-2 text-sm sm:text-base font-semibold ${
          selected === 'securite'
            ? 'bg-amber-50 border-amber-300 text-amber-950'
            : 'bg-emerald-50 border-emerald-200 text-emerald-950'
        }`}
      >
        <div className="flex items-center gap-2.5">
          {selected === 'meteo' && <CloudSun className="w-5 h-5 text-emerald-600 shrink-0" />}
          {selected === 'series' && <Film className="w-5 h-5 text-sky-600 shrink-0" />}
          {selected === 'securite' && <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />}
          <span>{current.explanation}</span>
        </div>
        <span className="inline-flex items-center gap-1.5 font-mono text-sm font-extrabold px-3 py-1 rounded-lg bg-white/90 border border-black/10">
          <CheckCircle2 className="w-4 h-4" />
          {current.score}
        </span>
      </div>
    </div>
  );
}
