import type { BotFlow } from '@shared/bot';
import { MISSIONS, type MissionProgressSnapshot } from '@shared/missions';
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Circle,
  Download,
  Lightbulb,
  RotateCcw,
  Trophy,
  Wand2,
} from 'lucide-react';

interface MissionsPanelProps {
  flow: BotFlow;
  progress: MissionProgressSnapshot;
  completedMissionIds: number[];
  activeMissionId: number;
  collapsed: boolean;
  onSelectMission: (missionId: number) => void;
  onToggleCollapse: () => void;
  onResetMission: (missionId: number) => void;
  onLoadSolution: (solution: BotFlow, missionId: number) => void;
  onEnterFreeMode?: () => void;
}

export function MissionsPanel({
  flow,
  progress,
  completedMissionIds,
  activeMissionId,
  collapsed,
  onSelectMission,
  onToggleCollapse,
  onResetMission,
  onLoadSolution,
  onEnterFreeMode,
}: MissionsPanelProps) {
  const missionStatuses = MISSIONS.map((mission) => {
    const items = mission.checklist.map((item) => ({
      ...item,
      done: item.check(flow, progress),
    }));
    const liveCompletedCount = items.filter((i) => i.done).length;
    const isLiveComplete = liveCompletedCount === items.length;
    const isPersistedComplete =
      mission.id !== activeMissionId &&
      completedMissionIds.includes(mission.id);
    const isComplete = isLiveComplete || isPersistedComplete;
    const completedCount = isPersistedComplete
      ? items.length
      : liveCompletedCount;
    return { mission, items, completedCount, isComplete };
  });

  const totalCompletedMissions = missionStatuses.filter((m) => m.isComplete).length;

  if (collapsed) {
    return (
      <aside className="w-12 border-r border-slate-200 bg-white flex flex-col items-center py-3 gap-3 shrink-0">
        <button
          type="button"
          onClick={onToggleCollapse}
          title="Déplier le panneau Missions"
          className="p-2 rounded-lg hover:bg-slate-100 text-slate-600 cursor-pointer"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
        <div className="flex flex-col items-center gap-1.5">
          {missionStatuses.map(({ mission, isComplete }) => (
            <button
              key={mission.id}
              type="button"
              onClick={() => {
                onSelectMission(mission.id);
                onToggleCollapse();
              }}
              title={`Mission ${mission.id} : ${mission.title}`}
              className={`w-7 h-7 rounded-full text-xs font-extrabold flex items-center justify-center cursor-pointer transition-colors ${
                mission.id === activeMissionId
                  ? 'bg-blue-600 text-white ring-2 ring-blue-200'
                  : isComplete
                    ? 'bg-emerald-100 text-emerald-700 border border-emerald-300'
                    : 'bg-slate-100 text-slate-600 hover:bg-blue-50 hover:text-blue-700'
              }`}
            >
              {isComplete ? '✓' : mission.id}
            </button>
          ))}
        </div>
      </aside>
    );
  }

  return (
    <aside className="w-72 xl:w-80 border-r border-slate-200 bg-white flex flex-col shrink-0 overflow-hidden">
      {/* En-tête Missions */}
      <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Trophy className="w-4 h-4 text-amber-500 shrink-0" />
          <h2 className="font-extrabold text-sm text-slate-900 truncate">
            Parcours atelier
          </h2>
          <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
            {totalCompletedMissions}/5
          </span>
        </div>
        <button
          type="button"
          onClick={onToggleCollapse}
          title="Replier le panneau"
          className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
      </div>

      {/* Barre de progression globale */}
      <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200">
        <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
          <div
            className="h-full bg-emerald-500 rounded-full transition-all duration-500"
            style={{ width: `${(totalCompletedMissions / MISSIONS.length) * 100}%` }}
          />
        </div>
      </div>

      {/* Liste accordéon des 5 missions (la mission ouverte pilote les outils actifs) */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
        {missionStatuses.map(({ mission, items, completedCount, isComplete }) => {
          const isOpen = activeMissionId === mission.id;
          const nextMission = MISSIONS.find((m) => m.id === mission.id + 1);
          return (
            <div
              key={mission.id}
              className={`rounded-xl border transition-colors ${
                isOpen
                  ? isComplete
                    ? 'border-emerald-400 bg-emerald-50/40 shadow-xs'
                    : 'border-blue-400 bg-white shadow-xs'
                  : isComplete
                    ? 'border-emerald-200 bg-emerald-50/30'
                    : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <button
                id={`btn-select-mission-${mission.id}`}
                type="button"
                onClick={() => onSelectMission(mission.id)}
                className="w-full px-3 py-2.5 flex items-center justify-between gap-2 text-left cursor-pointer"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`w-6 h-6 rounded-full text-xs font-extrabold flex items-center justify-center shrink-0 ${
                      isComplete
                        ? 'bg-emerald-500 text-white'
                        : isOpen
                          ? 'bg-blue-600 text-white'
                          : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {isComplete ? '✓' : mission.id}
                  </span>
                  <div className="min-w-0">
                    <div className="font-bold text-xs text-slate-900 truncate">
                      {mission.title}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {completedCount}/{items.length} critères · {mission.badge}
                    </div>
                  </div>
                </div>
                <ChevronDown
                  className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${
                    isOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {isOpen && (
                <div className="px-3 pb-3 pt-1.5 space-y-3 border-t border-slate-100">
                  <p className="text-xs text-slate-700 leading-relaxed">
                    {mission.goal}
                  </p>

                  {/* Outils débloqués pour cette étape */}
                  <div className="rounded-lg bg-blue-50/70 border border-blue-100 px-2.5 py-1.5 text-[11px] font-semibold text-blue-900">
                    Outils actifs : {mission.unlockedSummary}
                  </div>

                  {/* Cases à cocher automatiques */}
                  <ul className="space-y-1.5">
                    {items.map((item) => (
                      <li
                        key={item.id}
                        className={`flex items-start gap-2 text-xs ${
                          item.done ? 'text-emerald-800 font-semibold' : 'text-slate-600'
                        }`}
                      >
                        {item.done ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                        ) : (
                          <Circle className="w-4 h-4 text-slate-300 shrink-0 mt-0.5" />
                        )}
                        <span className="leading-snug">{item.label}</span>
                      </li>
                    ))}
                  </ul>

                  {/* Indice pédagogique */}
                  <div className="rounded-lg bg-amber-50 border border-amber-200/80 p-2.5 flex items-start gap-2 text-[11px] text-amber-900">
                    <Lightbulb className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                    <span>{mission.hint}</span>
                  </div>

                  {/* Passage rapide à la mission suivante une fois validée */}
                  {isComplete && nextMission && (
                    <button
                      id={`btn-next-mission-${nextMission.id}`}
                      type="button"
                      onClick={() => onSelectMission(nextMission.id)}
                      className="w-full py-2 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <span>Passer à la Mission {nextMission.id}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}

                  {/* Boutons Recommencer l'étape + Charger l'exemple corrigé */}
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      id={`btn-reset-mission-${mission.id}`}
                      type="button"
                      onClick={() => onResetMission(mission.id)}
                      className="py-2 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Recommencer</span>
                    </button>
                    <button
                      id={`btn-load-mission-${mission.id}`}
                      type="button"
                      onClick={() => onLoadSolution(mission.solutionFlow, mission.id)}
                      className="py-2 px-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Corrigé</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {onEnterFreeMode && (
        <div className="p-3 border-t border-slate-200 bg-slate-50">
          <button
            id="btn-missions-enter-free-mode"
            type="button"
            onClick={onEnterFreeMode}
            className="w-full py-2 px-3 rounded-xl border border-indigo-200 bg-indigo-50/70 hover:bg-indigo-100 text-indigo-800 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
          >
            <Wand2 className="w-3.5 h-3.5" />
            <span>Mode libre · Créer mon bot</span>
          </button>
        </div>
      )}
    </aside>
  );
}
