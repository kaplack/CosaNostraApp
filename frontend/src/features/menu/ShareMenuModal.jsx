import { useEffect, useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { FiCheck, FiCopy, FiDownload, FiShare2, FiX } from 'react-icons/fi';

function getMenuUrl() {
  return new URL('/carta', window.location.origin).toString();
}

function ShareMenuModal({ admin = false, onClose }) {
  const qrRef = useRef(null);
  const [copied, setCopied] = useState(false);
  const [message, setMessage] = useState('');
  const menuUrl = getMenuUrl();

  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(menuUrl);
      setCopied(true);
      setMessage('Enlace copiado');
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setMessage('No pudimos copiar el enlace. Puedes seleccionarlo manualmente.');
    }
  }

  async function shareMenu() {
    if (!navigator.share) {
      await copyLink();
      return;
    }
    try {
      await navigator.share({
        title: 'Carta de Cosa Nostra',
        text: 'Mira la carta de Cosa Nostra y elige tu pizza.',
        url: menuUrl,
      });
    } catch (error) {
      if (error.name !== 'AbortError') await copyLink();
    }
  }

  function downloadQr() {
    const svg = qrRef.current?.querySelector('svg');
    if (!svg) return;
    const source = new XMLSerializer().serializeToString(svg);
    const blob = new Blob([source], { type: 'image/svg+xml;charset=utf-8' });
    const href = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = href;
    link.download = 'qr-carta-cosa-nostra.svg';
    link.click();
    URL.revokeObjectURL(href);
    setMessage('QR descargado');
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-stone-950/75 p-0 backdrop-blur-sm sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-labelledby="share-menu-title" onClick={onClose}>
      <div onClick={(event) => event.stopPropagation()} className={`w-full overflow-hidden bg-[#fff8e8] shadow-2xl sm:max-w-lg ${admin ? 'rounded-t-2xl sm:rounded-xl' : 'border-[3px] border-stone-950 shadow-[8px_8px_0_#d7261e]'}`}>
        <div className={`flex items-start justify-between gap-4 border-b p-5 ${admin ? 'border-stone-200' : 'border-stone-950 bg-[#f9bd16]'}`}>
          <div>
            <p className={`text-xs font-black uppercase tracking-[0.18em] ${admin ? 'text-amber-600' : 'text-[#d7261e]'}`}>Cosa Nostra</p>
            <h2 id="share-menu-title" className={`${admin ? 'text-2xl font-semibold' : 'cn-display text-4xl uppercase italic'}`}>Compartir carta</h2>
            <p className="mt-1 text-sm text-stone-600">Escanea el QR o comparte el enlace directo.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Cerrar" className={`grid h-10 w-10 shrink-0 place-items-center bg-white text-lg ${admin ? 'rounded-full border border-stone-200' : 'border-2 border-stone-950 shadow-[2px_2px_0_#111312]'}`}><FiX /></button>
        </div>

        <div className="p-5 sm:p-6">
          <div ref={qrRef} className="mx-auto w-fit border-[3px] border-stone-950 bg-white p-4 shadow-[5px_5px_0_#f9bd16]">
            <QRCodeSVG value={menuUrl} size={210} level="H" bgColor="#ffffff" fgColor="#111312" title="QR de la carta de Cosa Nostra" />
          </div>
          <p className="mx-auto mt-5 max-w-sm break-all text-center text-xs text-stone-500">{menuUrl}</p>

          <div className={`mt-5 grid gap-3 ${admin ? 'sm:grid-cols-2' : ''}`}>
            {!admin && <button type="button" onClick={shareMenu} className="cn-shadow inline-flex items-center justify-center gap-2 border-[3px] border-stone-950 bg-[#f9bd16] px-5 py-3 text-xs font-black uppercase"><FiShare2 /> Compartir carta</button>}
            <button type="button" onClick={copyLink} className={`inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-bold ${admin ? 'rounded-full bg-yellow-400 hover:bg-yellow-300' : 'border-[3px] border-stone-950 bg-white text-xs font-black uppercase shadow-[3px_3px_0_#111312]'}`}>
              {copied ? <FiCheck /> : <FiCopy />} {copied ? 'Copiado' : 'Copiar enlace'}
            </button>
            {admin && <button type="button" onClick={downloadQr} className="inline-flex items-center justify-center gap-2 rounded-full border border-stone-300 bg-white px-5 py-3 text-sm font-bold hover:bg-stone-50"><FiDownload /> Descargar QR</button>}
          </div>
          {message && <p className="mt-3 text-center text-xs font-semibold text-stone-600" role="status">{message}</p>}
          {admin && <p className="mt-5 rounded-md bg-stone-100 p-3 text-xs leading-5 text-stone-600">El QR apunta siempre a la carta pública. Puedes imprimirlo en mesas, empaques o material promocional.</p>}
        </div>
      </div>
    </div>
  );
}

export default ShareMenuModal;
