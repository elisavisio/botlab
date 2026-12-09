import { useState } from 'react';
import type { BotFlow } from '@shared/bot';
import { MISSIONS, type MissionProgressSnapshot } from '@shared/missions';
import {
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Circle,
  Download,
  Lightbulb,
  Trophy,
} from 'lucide-react';

interface MissionsPanelProps {
  flow: BotFlow;
  progress: MissionProgressSnapshot;
  collapsed: boolean;
  onToggleCollapse: () => void;
  onLoadSolution: (solution: BotFlow, missionId: number) => void;
}

export function MissionsPanel({
  flow,
  progress,
  collapsed,
  onToggleCollapse,
  onLoadSolution,
}: MissionsPanelProps) {
  const [openMissionId, setOpenMissionId] = useState<number>(1);

  const missionStatuses = MISSIONS.map((mission) => {
    const items = mission.checklist.map((item) => ({
      ...item,
      done: item.check(flow, progress),
    }));
    const completedCount = items.filter((i) => i.done).length;
    const isComplete = completedCount === items.length;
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
                setOpenMissionId(mission.id);
                onToggleCollapse();
              }}
              title={`Mission ${mission.id} : ${mission.title}`}
              className={`w-7 h-7 rounded-full text-xs font-extrabold flex items-center justify-center cursor-pointer transition-colors ${
                isComplete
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
            Missions guidées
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

      {/* Liste accordéon des 5 missions */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
        {missionStatuses.map(({ mission, items, completedCount, isComplete }) => {
          const isOpen = openMissionId === mission.id;
          return (
            <div
              key={mission.id}
              className={`rounded-xl border transition-colors ${
                isComplete
                  ? 'border-emerald-200 bg-emerald-50/40'
                  : isOpen
                    ? 'border-blue-300 bg-white shadow-xs'
                    : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <button
                type="button"
                onClick={() => setOpenMissionId(isOpen ? 0 : mission.id)}
                className="w-full px-3 py-2.5 flex items-center justify-between gap-2 text-left cursor-pointer"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`w-6 h-6 rounded-full text-xs font-extrabold flex items-center justify-center shrink-0 ${
                      isComplete
                        ? 'bg-emerald-500 text-white'
                        : 'bg-blue-100 text-blue-700'
                    }`}
                  >
                    {isComplete ? '✓' : mission.id}
                  </span>
                  <div className="min-w-0">
                    <div className="font-bold text-xs text-slate-900 truncate">
                      {mission.title}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {completedCount}/{items.length} étapes · {mission.badge}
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
                <div className="px-3 pb-3 pt-1 space-y-3 border-t border-slate-100">
                  <p className="text-xs text-slate-700 leading-relaxed">
                    {mission.goal}
                  </p>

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

                  {/* Bouton Charger l'exemple corrigé */}
                  <button
                    id={`btn-load-mission-${mission.id}`}
                    type="button"
                    onClick={() => onLoadSolution(mission.solutionFlow, mission.id)}
                    className="w-full py-2 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Charger l’exemple corrigé</span>
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </aside>
  );
}
