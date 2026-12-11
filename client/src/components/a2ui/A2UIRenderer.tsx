import { validateA2UIPayload, type A2UIBadge, type A2UIComponent } from '@shared/a2ui';
import { ArrowUpRight, ShieldAlert, ShieldCheck } from 'lucide-react';

interface A2UIRendererProps {
  /** Payload JSON brut (inconnu) validé strictement par Zod avant tout rendu */
  payload: unknown;
  /** Callback déclenché quand l'utilisateur clique sur un Bouton d'action ou une carte du Carrousel */
  onAction?: (actionPayload: string) => void;
  /** Affiche un petit badge discret indiquant la validation Zod */
  showSecurityBadge?: boolean;
}

const BADGE_STYLES: Record<A2UIBadge['tone'], string> = {
  neutral: 'bg-slate-100 text-slate-700 border-slate-200',
  info: 'bg-sky-50 text-sky-700 border-sky-200',
  success: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  warning: 'bg-amber-50 text-amber-800 border-amber-200',
  danger: 'bg-rose-50 text-rose-700 border-rose-200',
};

const GAUGE_BAR_STYLES: Record<string, string> = {
  emerald: 'bg-emerald-500',
  amber: 'bg-amber-500',
  rose: 'bg-rose-500',
  sky: 'bg-sky-500',
  indigo: 'bg-indigo-600',
};

const GAUGE_TEXT_STYLES: Record<string, string> = {
  emerald: 'text-emerald-700',
  amber: 'text-amber-700',
  rose: 'text-rose-700',
  sky: 'text-sky-700',
  indigo: 'text-indigo-700',
};

function renderComponent(
  component: A2UIComponent,
  index: number,
  onAction?: (payload: string) => void,
) {
  switch (component.type) {
    case 'text': {
      const toneClass =
        component.tone === 'highlight'
          ? 'bg-blue-50/80 border border-blue-100 text-slate-800 rounded-xl px-3.5 py-2.5 text-sm leading-relaxed'
          : component.tone === 'muted'
            ? 'text-xs text-slate-500 leading-relaxed'
            : 'text-sm text-slate-700 leading-relaxed';
      return (
        <p key={index} className={toneClass}>
          {component.content}
        </p>
      );
    }

    case 'card': {
      return (
        <div
          key={index}
          className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-xs"
        >
          <div className="p-3.5 flex gap-3.5 items-start">
            {component.imageUrl && (
              <img
                src={component.imageUrl}
                alt={component.imageAlt || component.title}
                loading="lazy"
                className="w-20 h-20 rounded-lg object-contain bg-slate-50 border border-slate-100 shrink-0 p-1"
              />
            )}
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <h4 className="font-bold text-slate-900 text-sm leading-snug">
                  {component.title}
                </h4>
              </div>
              {component.subtitle && (
                <p className="text-xs font-medium text-slate-500">
                  {component.subtitle}
                </p>
              )}
              {component.badges && component.badges.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {component.badges.map((b, bi) => (
                    <span
                      key={bi}
                      className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold border ${BADGE_STYLES[b.tone]}`}
                    >
                      {b.label}
                    </span>
                  ))}
                </div>
              )}
              {component.description && (
                <p className="text-xs text-slate-600 leading-relaxed pt-0.5">
                  {component.description}
                </p>
              )}
            </div>
          </div>

          {component.meta && component.meta.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-px bg-slate-100 border-t border-slate-100">
              {component.meta.map((m, mi) => (
                <div key={mi} className="bg-slate-50/70 px-3 py-2">
                  <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                    {m.label}
                  </div>
                  <div className="text-xs font-bold text-slate-800 truncate">
                    {m.value}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      );
    }

    case 'carousel': {
      return (
        <div key={index} className="space-y-2">
          {component.title && (
            <div className="text-xs font-semibold text-slate-600">
              {component.title}
            </div>
          )}
          <div className="flex gap-2.5 overflow-x-auto pb-1.5 snap-x">
            {component.items.map((item, ii) => {
              const clickable = Boolean(item.actionPayload && onAction);
              return (
                <div
                  key={ii}
                  onClick={() => {
                    if (item.actionPayload && onAction) {
                      onAction(item.actionPayload);
                    }
                  }}
                  role={clickable ? 'button' : undefined}
                  tabIndex={clickable ? 0 : undefined}
                  onKeyDown={(e) => {
                    if (clickable && (e.key === 'Enter' || e.key === ' ')) {
                      e.preventDefault();
                      onAction?.(item.actionPayload!);
                    }
                  }}
                  className={`snap-start shrink-0 w-44 rounded-xl border border-slate-200 bg-white p-2.5 flex flex-col gap-1.5 transition-all ${
                    clickable
                      ? 'cursor-pointer hover:border-blue-400 hover:shadow-sm'
                      : ''
                  }`}
                >
                  {item.imageUrl && (
                    <img
                      src={item.imageUrl}
                      alt={item.title}
                      loading="lazy"
                      className="w-full h-24 object-contain bg-slate-50 rounded-lg border border-slate-100 p-1"
                    />
                  )}
                  <div className="font-bold text-xs text-slate-900 line-clamp-1">
                    {item.title}
                  </div>
                  {item.subtitle && (
                    <div className="text-[11px] text-slate-500 line-clamp-1">
                      {item.subtitle}
                    </div>
                  )}
                  {item.badges && item.badges.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {item.badges.map((b, bi) => (
                        <span
                          key={bi}
                          className={`px-1.5 py-0.5 rounded text-[10px] font-semibold border ${BADGE_STYLES[b.tone]}`}
                        >
                          {b.label}
                        </span>
                      ))}
                    </div>
                  )}
                  {item.description && (
                    <p className="text-[11px] text-slate-600 line-clamp-2 leading-snug">
                      {item.description}
                    </p>
                  )}
                  {clickable && (
                    <div className="mt-auto pt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600">
                      Explorer <ArrowUpRight className="w-3 h-3" />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    case 'gauge': {
      const ratio = Math.min(
        1,
        Math.max(0, (component.value - component.min) / (component.max - component.min)),
      );
      const pct = Math.round(ratio * 100);
      const display =
        component.displayValue ||
        `${component.value}${component.unit ? ` ${component.unit}` : ''}`;

      return (
        <div
          key={index}
          className="rounded-xl border border-slate-200 bg-white p-3 space-y-2"
        >
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-xs font-semibold text-slate-700">
              {component.label}
            </span>
            <span
              className={`text-sm font-extrabold font-mono ${GAUGE_TEXT_STYLES[component.tone] || 'text-slate-900'}`}
            >
              {display}
            </span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${GAUGE_BAR_STYLES[component.tone] || 'bg-sky-500'}`}
              style={{ width: `${Math.max(4, pct)}%` }}
            />
          </div>
          {component.subtitle && (
            <div className="text-[11px] text-slate-500">{component.subtitle}</div>
          )}
        </div>
      );
    }

    case 'action_buttons': {
      return (
        <div key={index} className="space-y-1.5 pt-0.5">
          {component.prompt && (
            <div className="text-[11px] font-medium text-slate-500">
              {component.prompt}
            </div>
          )}
          <div className="flex flex-wrap gap-1.5">
            {component.buttons.map((btn, bi) => (
              <button
                key={bi}
                type="button"
                onClick={() => onAction?.(btn.payload)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer active:scale-[0.98] ${
                  btn.variant === 'primary'
                    ? 'bg-blue-600 text-white hover:bg-blue-700 shadow-xs'
                    : 'bg-white text-slate-700 border border-slate-200 hover:border-blue-300 hover:bg-blue-50/60 hover:text-blue-700'
                }`}
              >
                <span>{btn.label}</span>
                <ArrowUpRight className="w-3.5 h-3.5 opacity-75" />
              </button>
            ))}
          </div>
        </div>
      );
    }
  }
}

/**
 * Moteur de rendu A2UI (Agent-to-UI) sécurisé.
 * Valide STRICTEMENT le JSON reçu contre `A2UIPayloadSchema` (Zod) avant tout affichage :
 * aucun HTML/JS arbitraire n'est jamais exécuté ni injecté.
 */
export function A2UIRenderer({
  payload,
  onAction,
  showSecurityBadge = false,
}: A2UIRendererProps) {
  const validation = validateA2UIPayload(payload);

  if (!validation.success) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800 space-y-1">
        <div className="flex items-center gap-1.5 font-bold">
          <ShieldAlert className="w-4 h-4 shrink-0" />
          <span>Interface bloquée par le contrôle de sécurité</span>
        </div>
        <p className="text-rose-700">
          L’agent a envoyé une structure qui ne correspond pas aux composants standardisés autorisés.
        </p>
      </div>
    );
  }

  const safeData = validation.data;

  return (
    <div className="space-y-2.5 w-full">
      {showSecurityBadge && (
        <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-md px-2 py-0.5">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>Composants standardisés · Vérifiés (0 code injecté)</span>
        </div>
      )}
      {safeData.components.map((component, idx) =>
        renderComponent(component, idx, onAction),
      )}
    </div>
  );
}
