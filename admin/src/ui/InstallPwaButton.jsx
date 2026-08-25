import { useEffect, useState } from 'react';
import { FiDownload, FiX } from 'react-icons/fi';
import {
  canPromptPwaInstall,
  isIosDevice,
  isPwaInstalled,
  promptPwaInstall,
} from '../services/pwaInstall';

export default function InstallPwaButton() {
  const [canInstall, setCanInstall] = useState(canPromptPwaInstall());
  const [installed, setInstalled] = useState(isPwaInstalled());
  const [showIosHelp, setShowIosHelp] = useState(false);
  const isIos = isIosDevice();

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
        className="fixed right-4 top-4 z-[60] inline-flex items-center gap-2 rounded-full border-2 border-stone-950 bg-[#f9bd16] px-4 py-2 text-xs font-black uppercase text-stone-950 shadow-[3px_3px_0_#111312]"
      >
        <FiDownload aria-hidden="true" />
        Instalar app
      </button>

      {showIosHelp && (
        <div className="fixed inset-0 z-[70] grid place-items-center bg-black/60 p-4" role="dialog" aria-modal="true" aria-label="Cómo instalar la aplicación">
          <div className="w-full max-w-sm border-[3px] border-stone-950 bg-[#fff8e8] p-5 shadow-[7px_7px_0_#f9bd16]">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-lg font-black">Instalar en iPhone</p>
                <p className="mt-2 text-sm">Pulsa el botón Compartir de Safari y elige “Añadir a pantalla de inicio”. Luego abre Cosa Nostra desde el nuevo icono.</p>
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
