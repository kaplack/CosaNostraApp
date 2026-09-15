import { useRef, useState } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import { FiCopy, FiDownload, FiExternalLink } from 'react-icons/fi';

const builderUrl = 'https://www.cosanostra.pe/builder';
const actionClass = 'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-stone-300 px-4 py-2 text-sm font-semibold hover:bg-stone-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stone-900';

function BuilderQrCard() {
  const qrRef = useRef(null);
  const [message, setMessage] = useState('');

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(builderUrl);
      setMessage('Enlace copiado.');
    } catch {
      setMessage('No se pudo copiar. Selecciona y copia el enlace que aparece arriba.');
    }
  }

  function downloadQr() {
    try {
      const canvas = qrRef.current?.querySelector('canvas');
      if (!canvas) throw new Error('QR no disponible');
      const link = document.createElement('a');
      link.href = canvas.toDataURL('image/png');
      link.download = 'qr-arma-tu-pizza-cosa-nostra.png';
      document.body.appendChild(link);
      link.click();
      link.remove();
      setMessage('Descarga del QR iniciada.');
    } catch {
      setMessage('No se pudo descargar el QR. Intenta nuevamente.');
    }
  }

  return (
    <section aria-labelledby="builder-qr-title" className="mb-9 rounded-xl border border-stone-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-start">
        <div ref={qrRef} className="shrink-0 rounded-lg border border-stone-200 bg-white p-2">
          <QRCodeCanvas
            value={builderUrl}
            size={1024}
            level="H"
            marginSize={4}
            bgColor="#ffffff"
            fgColor="#000000"
            style={{ width: 192, height: 192 }}
            role="img"
            aria-label="QR para abrir Arma tu pizza en Cosa Nostra"
          />
        </div>
        <div className="min-w-0 flex-1">
          <h2 id="builder-qr-title" className="text-xl font-semibold text-stone-900">QR · Arma tu pizza</h2>
          <p className="mt-2 text-sm text-stone-600">Tus clientes pueden escanear este QR para crear su pizza. Descárgalo para colocarlo en mesas, volantes o el mostrador.</p>
          <a href={builderUrl} target="_blank" rel="noopener noreferrer" className="mt-3 block break-all text-sm text-blue-600 underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2">{builderUrl}</a>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" onClick={downloadQr} className={actionClass}><FiDownload aria-hidden="true" /> Descargar QR en PNG</button>
            <button type="button" onClick={copyLink} className={actionClass}><FiCopy aria-hidden="true" /> Copiar enlace</button>
            <a href={builderUrl} target="_blank" rel="noopener noreferrer" className={actionClass}><FiExternalLink aria-hidden="true" /> Abrir Arma tu pizza<span className="sr-only"> (nueva pestaña)</span></a>
          </div>
          <p role="status" className="mt-3 text-sm text-stone-600">{message}</p>
        </div>
      </div>
    </section>
  );
}

export default BuilderQrCard;

