import { useRef } from 'react';
import type { ArchitectScore } from '@shared/bot';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  QrCode,
  RotateCcw,
  Share2,
  Star,
  Upload,
  Wand2,
} from 'lucide-react';

interface FreeModePanelProps {
  score: ArchitectScore;
  collapsed: boolean;
  sharing: boolean;
  onToggleCollapse: () => void;
  onBackToMissions: () => void;
  onResetFreeBot: () => void;
  onCopyFromMissions: () => void;
  onExportJson: () => void;
  onImportJson: (raw: string) => void;
  onShareToBoard: () => void;
  onOpenQrShare: () => void;
}

export function FreeModePanel({
  score,
  collapsed,
  sharing,
  onToggleCollapse,
  onBackToMissions,
  onResetFreeBot,
  onCopyFromMissions,
  onExportJson,
  onImportJson,
  onShareToBoard,
  onOpenQrShare,
}: FreeModePanelProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const criteria = [
    { label: 'Expérience UX', value: score.ux, color: 'bg-blue-500' },
    { label: 'Fiabilité', value: score.reliability, color: 'bg-emerald-500' },
    { label: 'Sobriété', value: score.sobriety, color: 'bg-amber-500' },
    { label: 'Créativité', value: score.creativity, color: 'bg-indigo-500' },
  ];

  if (collapsed) {
    return (
      <aside className="w-12 border-r border-slate-200 bg-white flex flex-col items-center py-3 gap-3 shrink-0">
        <button
          type="button"
          onClick={onToggleCollapse}
          title="Déplier le panneau Mode libre"
          className="p-2 rounded-lg hover:bg-slate-100 text-slate-600 cursor-pointer"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
        <div
          title="Mode libre actif"
          className="w-7 h-7 rounded-full bg-indigo-600 text-white flex items-center justify-center"
        >
          <Wand2 className="w-3.5 h-3.5" />
        </div>
      </aside>
    );
  }

  return (
    <aside className="w-72 xl:w-80 border-r border-slate-200 bg-white flex flex-col shrink-0 overflow-hidden">
      {/* En-tête Mode Libre */}
      <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Wand2 className="w-4 h-4 text-indigo-600 shrink-0" />
          <h2 className="font-extrabold text-sm text-slate-900 truncate">
            Mode libre
          </h2>
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 shrink-0">
            Sans limite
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

      {/* Corps */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-4">
        <div className="rounded-xl bg-indigo-50/70 border border-indigo-200/80 p-3 space-y-1.5">
          <div className="text-xs font-extrabold text-indigo-950">
            Crée ton propre agent IA
          </div>
          <p className="text-[11px] text-indigo-900 leading-relaxed">
            Toutes les briques sont débloquées : Règles ou Modèle de décision, 4 API réelles, Rédacteur IA, Texte, Image, Vidéo et Interface standardisée. Ton bot libre est sauvegardé séparément des 5 missions.
          </p>
        </div>

        {/* Score Architecte en direct */}
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold text-slate-900">
              Score Architecte
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-mono font-extrabold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md">
              <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
              {score.totalStars}/20
            </span>
          </div>

          <div className="space-y-2">
            {criteria.map((c) => (
              <div key={c.label} className="space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-slate-700">{c.label}</span>
                  <span className="font-mono font-bold text-slate-500">
                    {c.value}/5
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-slate-200 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${c.color}`}
                    style={{ width: `${(c.value / 5) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          {score.tips.length > 0 && (
            <p className="text-[11px] text-slate-600 pt-1.5 border-t border-slate-200/80 leading-relaxed">
              Piste : {score.tips[0]}
            </p>
          )}
        </div>

        {/* Actions sur le bot libre */}
        <div className="space-y-2">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-0.5">
            Actions
          </div>

          <button
            id="btn-free-qr-mobile"
            type="button"
            onClick={onOpenQrShare}
            className="w-full py-2.5 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            <QrCode className="w-3.5 h-3.5" />
            <span>QR Code (Jouer sur mobile)</span>
          </button>

          <button
            id="btn-free-share-board"
            type="button"
            disabled={sharing}
            onClick={onShareToBoard}
            className="w-full py-2.5 px-3 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-xs font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>{sharing ? 'Envoi…' : 'Partager au tableau'}</span>
          </button>

          <button
            id="btn-free-copy-missions"
            type="button"
            onClick={onCopyFromMissions}
            className="w-full py-2 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
          >
            <Copy className="w-3.5 h-3.5 text-indigo-600" />
            <span>Partir de mon bot des missions</span>
          </button>

          <div className="grid grid-cols-2 gap-1.5">
            <button
              id="btn-free-export"
              type="button"
              onClick={onExportJson}
              className="py-2 px-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Exporter</span>
            </button>
            <button
              id="btn-free-import"
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="py-2 px-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Importer</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = () => {
                  if (typeof reader.result === 'string') {
                    onImportJson(reader.result);
                  }
                };
                reader.readAsText(file);
                e.target.value = '';
              }}
            />
          </div>

          <button
            id="btn-free-reset"
            type="button"
            onClick={onResetFreeBot}
            className="w-full py-2 px-3 rounded-xl border border-rose-200 bg-rose-50/50 hover:bg-rose-50 text-rose-700 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Nouveau bot vierge</span>
          </button>
        </div>
      </div>

      {/* Pied de panneau : retour au parcours guidé */}
      <div className="p-3 border-t border-slate-200 bg-slate-50">
        <button
          id="btn-back-to-missions"
          type="button"
          onClick={onBackToMissions}
          className="w-full py-2 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Retour au parcours (5 missions)</span>
        </button>
      </div>
    </aside>
  );
}
