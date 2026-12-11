import { computeArchitectScore, type BotFlow } from '@shared/bot';
import {
  Award,
  Download,
  Share2,
  Star,
  Upload,
  X,
} from 'lucide-react';
import { useRef } from 'react';

interface ArchitectScoreCardProps {
  flow: BotFlow;
  open: boolean;
  sharing: boolean;
  shareStatus: string | null;
  onClose: () => void;
  onExportJson: () => void;
  onImportJson: (rawJson: string) => void;
  onShareToBoard: () => void;
}

function StarRow({ label, stars, desc }: { label: string; stars: number; desc: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 flex items-center justify-between gap-3">
      <div>
        <div className="font-bold text-xs text-slate-900">{label}</div>
        <div className="text-[11px] text-slate-500">{desc}</div>
      </div>
      <div className="flex items-center gap-0.5 shrink-0">
        {Array.from({ length: 5 }).map((_, i) => (
          <Star
            key={i}
            className={`w-4 h-4 ${
              i < stars ? 'text-amber-400 fill-amber-400' : 'text-slate-300'
            }`}
          />
        ))}
      </div>
    </div>
  );
}

export function ArchitectScoreCard({
  flow,
  open,
  sharing,
  shareStatus,
  onClose,
  onExportJson,
  onImportJson,
  onShareToBoard,
}: ArchitectScoreCardProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!open) return null;

  const score = computeArchitectScore(flow);

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div className="w-full max-w-lg rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-extrabold text-base text-slate-900">
                Score d’Architecte Solution
              </h2>
              <p className="text-xs text-slate-500">
                Bot « {flow.name} » · {score.totalStars} / {score.maxStars} étoiles
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="space-y-2">
            <StarRow
              label="Expérience & Interface"
              stars={score.ux}
              desc="Cartes, jauges, médias et boutons réutilisables plutôt que des murs de texte"
            />
            <StarRow
              label="Fiabilité"
              stars={score.reliability}
              desc="Seuil de confiance pour éviter d’inventer + vraies API connectées"
            />
            <StarRow
              label="Sobriété & Coût"
              stars={score.sobriety}
              desc="Aiguillage sans texte généré + rédaction IA rapide"
            />
            <StarRow
              label="Créativité"
              stars={score.creativity}
              desc="Plusieurs branches, variété des API, médias et ton du bot"
            />
          </div>

          {score.badges.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {score.badges.map((b) => (
                <span
                  key={b}
                  className="px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200 text-xs font-bold"
                >
                  ★ {b}
                </span>
              ))}
            </div>
          )}

          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-1">
            <div className="text-xs font-bold text-slate-700">
              Conseils d’Architecte :
            </div>
            {score.tips.map((tip, idx) => (
              <p key={idx} className="text-xs text-slate-600">
                • {tip}
              </p>
            ))}
          </div>

          {shareStatus && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs font-bold text-emerald-800">
              {shareStatus}
            </div>
          )}

          {/* Actions Export / Import / Partage au tableau */}
          <div className="grid sm:grid-cols-3 gap-2 pt-1">
            <button
              id="btn-export-bot"
              type="button"
              onClick={onExportJson}
              className="py-2.5 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Exporter (.json)</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="py-2.5 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              <span>Importer (.json)</span>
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

            <button
              id="btn-share-board"
              type="button"
              disabled={sharing}
              onClick={onShareToBoard}
              className="py-2.5 px-3 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Share2 className="w-4 h-4" />
              <span>{sharing ? 'Envoi…' : 'Partager au tableau'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
