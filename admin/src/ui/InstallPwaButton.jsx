import { useEffect, useState } from 'react';
import { FiDownload, FiPlusSquare, FiShare, FiX } from 'react-icons/fi';
import {
  canPromptPwaInstall,
  isIosDevice,
  isPwaInstalled,
  promptPwaInstall,
} from '../services/pwaInstall';

export default function InstallPwaButton({ variant = 'login', compact = false }) {
  const [canInstall, setCanInstall] = useState(canPromptPwaInstall());
  const [installed, setInstalled] = useState(isPwaInstalled());
  const [showIosHelp, setShowIosHelp] = useState(false);
  const isIos = isIosDevice();
  const isIosChrome = isIos && /crios/i.test(window.navigator.userAgent);

  useEffect(() => {
    function refresh() {
      setCanInstall(canPromptPwaInstall());
      setInstalled(isPwaInstalled());
    }
    window.addEventListener('pwa:install-availability', refresh);
    const media = window.matchMedia('(display-mode: standalone)');
    media.addEventListener?.('change', refresh);
    return () => {
      window.removeEventListener('pwa:install-availability', refresh);
      media.removeEventListener?.('change', refresh);
    };
  }, []);

  if (installed || (!canInstall && !isIos)) return null;

  async function handleInstall() {
    if (isIos && !canInstall) {
      setShowIosHelp(true);
      return;
    }
    const accepted = await promptPwaInstall();
    if (accepted) setInstalled(true);
  }

  return (
    <>
      <button
        type="button"
        onClick={handleInstall}
        title={compact ? 'Instalar aplicación' : undefined}
        aria-label="Instalar aplicación"
        className={variant === 'sidebar'
          ? `flex w-full items-center justify-center rounded-full border border-yellow-400 py-2 text-xs font-bold uppercase text-yellow-300 hover:bg-stone-800 ${compact ? 'px-2 text-lg' : 'gap-2 px-4'}`
          : 'mx-auto mt-4 inline-flex items-center gap-2 rounded-full border-2 border-stone-950 bg-[#f9bd16] px-5 py-3 text-xs font-black uppercase text-stone-950 shadow-[3px_3px_0_#111312] transition hover:-translate-y-0.5'}
      >
        <FiDownload aria-hidden="true" />
        {!compact && 'Instalar app'}
      </button>

      {showIosHelp && (
        <div className="fixed inset-0 z-[70] grid place-items-center bg-black/60 p-4" role="dialog" aria-modal="true" aria-label="Cómo instalar la aplicación">
          <div className="w-full max-w-sm border-[3px] border-stone-950 bg-[#fff8e8] p-5 shadow-[7px_7px_0_#f9bd16]">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-lg font-black">Instalar en iPhone</p>
                {isIosChrome && (
                  <p className="mt-2 rounded-md bg-yellow-100 p-3 text-sm font-semibold">
                    Abre esta página en Safari para poder instalarla.
                  </p>
                )}
                <ol className="mt-4 space-y-4 text-sm">
                  <li className="flex gap-3">
                    <FiShare className="mt-0.5 shrink-0 text-xl" aria-hidden="true" />
                    <span><strong>1.</strong> Pulsa el botón <strong>Compartir</strong> de Safari.</span>
                  </li>
                  <li className="flex gap-3">
                    <FiPlusSquare className="mt-0.5 shrink-0 text-xl" aria-hidden="true" />
                    <span><strong>2.</strong> Elige <strong>Añadir a pantalla de inicio</strong>.</span>
                  </li>
                  <li className="flex gap-3">
                    <FiDownload className="mt-0.5 shrink-0 text-xl" aria-hidden="true" />
                    <span><strong>3.</strong> Abre Cosa Nostra desde el nuevo icono e inicia sesión.</span>
                  </li>
                </ol>
                <p className="mt-4 border-t border-stone-300 pt-4 text-xs text-stone-600">
                  Dentro de la app, activa la campana para recibir pedidos con el móvil bloqueado.
                </p>
              </div>
              <button type="button" onClick={() => setShowIosHelp(false)} aria-label="Cerrar" className="grid h-9 w-9 shrink-0 place-items-center rounded-full border-2 border-stone-950 bg-white">
                <FiX aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
