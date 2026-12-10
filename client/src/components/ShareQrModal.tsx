import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  Check,
  Copy,
  ExternalLink,
  QrCode,
  Smartphone,
  X,
} from 'lucide-react';

interface ShareQrModalProps {
  open: boolean;
  botName: string;
  author: string;
  shareUrl: string | null;
  loading?: boolean;
  error?: string | null;
  onClose: () => void;
}

/**
 * Modale affichant un QR Code haute lisibilité généré localement (sans service tiers)
 * pour scanner et tester un bot directement sur smartphone (/play/:id).
 */
export function ShareQrModal({
  open,
  botName,
  author,
  shareUrl,
  loading = false,
  error = null,
  onClose,
}: ShareQrModalProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open || !shareUrl) {
      setQrDataUrl(null);
      return;
    }
    let cancelled = false;
    void QRCode.toDataURL(shareUrl, {
      width: 280,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#0f172a',
        light: '#ffffff',
      },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl(null);
      });
    return () => {
      cancelled = true;
    };
  }, [open, shareUrl]);

  if (!open) return null;

  const handleCopy = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // ignore
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* En-tête */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
              <QrCode className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-extrabold text-sm text-slate-900 truncate">
                Jouer avec « {botName} » sur mobile
              </h2>
              <p className="text-xs text-slate-500 truncate">
                Créé par {author}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Corps */}
        <div className="p-6 space-y-5 text-center">
          {loading ? (
            <div className="py-12 space-y-3">
              <div className="w-10 h-10 rounded-full border-2 border-indigo-200 border-t-indigo-600 animate-spin mx-auto" />
              <p className="text-xs font-semibold text-slate-500">
                Préparation du QR Code…
              </p>
            </div>
          ) : error ? (
            <div className="rounded-xl bg-rose-50 border border-rose-200 p-4 text-xs font-semibold text-rose-700">
              {error}
            </div>
          ) : (
            <>
              <div className="inline-flex flex-col items-center p-4 rounded-2xl border-2 border-slate-200 bg-white shadow-xs">
                {qrDataUrl ? (
                  <img
                    src={qrDataUrl}
                    alt={`QR Code pour discuter avec ${botName}`}
                    className="w-56 h-56 sm:w-64 sm:h-64 block"
                  />
                ) : (
                  <div className="w-56 h-56 flex items-center justify-center text-xs text-slate-400">
                    Génération du QR Code…
                  </div>
                )}
              </div>

              <div className="flex items-center justify-center gap-2 text-xs text-slate-600">
                <Smartphone className="w-4 h-4 text-indigo-600 shrink-0" />
                <span>
                  Scanne ce QR code avec l’appareil photo d’un téléphone pour ouvrir le chat mobile.
                </span>
              </div>

              {shareUrl && (
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-left">
                    <span className="text-[11px] font-mono text-slate-700 truncate flex-1 select-all">
                      {shareUrl}
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleCopy()}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-800 text-[11px] font-bold cursor-pointer shrink-0 transition-colors"
                    >
                      {copied ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                          <span className="text-emerald-700">Copié</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copier</span>
                        </>
                      )}
                    </button>
                  </div>

                  <a
                    href={shareUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Ouvrir la version mobile dans un onglet</span>
                  </a>
                </div>
              )}

              <p className="text-[11px] text-slate-400">
                Le lien reste actif pendant toute la session de l’atelier (stocké en mémoire vive).
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
