import { useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import { FiDownload, FiShare2, FiX } from 'react-icons/fi';
import SharePizzaPoster from './SharePizzaPoster';

function safeFilename(name) {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .toLowerCase();
}

function dataUrlToFile(dataUrl, filename) {
  const [metadata, data] = dataUrl.split(',');
  const mimeType = metadata.match(/:(.*?);/)[1];
  const binary = atob(data);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return new File([bytes], filename, { type: mimeType });
}

async function waitForImages(container) {
  const images = [...container.querySelectorAll('img')];
  await Promise.race([
    Promise.all(images.map((image) => {
      if (image.complete && image.naturalWidth > 0) return Promise.resolve();
      return new Promise((resolve, reject) => {
        image.addEventListener('load', resolve, { once: true });
        image.addEventListener('error', reject, { once: true });
      });
    })),
    new Promise((_, reject) => window.setTimeout(() => reject(new Error('image-timeout')), 12000)),
  ]);
}

function SharePizzaPosterModal({ pizza, shareUrl, onClose }) {
  const posterRef = useRef(null);
  const [status, setStatus] = useState('idle');
  const [error, setError] = useState('');
  const filename = `${safeFilename(pizza.name) || 'mi-pizza'}-cosa-nostra.png`;

  async function generatePoster() {
    setStatus('generating');
    setError('');
    try {
      await document.fonts?.ready;
      await waitForImages(posterRef.current);
      const dataUrl = await toPng(posterRef.current, {
        width: 360,
        height: 640,
        pixelRatio: 3,
        cacheBust: true,
        skipFonts: true,
        style: { width: '360px', height: '640px', maxWidth: 'none' },
      });
      setStatus('idle');
      return dataUrl;
    } catch {
      setStatus('idle');
      setError('No pudimos crear la imagen. Revisa tu conexión e inténtalo otra vez.');
      return null;
    }
  }

  async function downloadPoster() {
    const dataUrl = await generatePoster();
    if (!dataUrl) return;
    const link = document.createElement('a');
    link.download = filename;
    link.href = dataUrl;
    link.click();
  }

  async function sharePoster() {
    const dataUrl = await generatePoster();
    if (!dataUrl) return;
    const file = dataUrlToFile(dataUrl, filename);
    if (!navigator.share || !navigator.canShare?.({ files: [file] })) {
      const link = document.createElement('a');
      link.download = filename;
      link.href = dataUrl;
      link.click();
      setError('Tu navegador no permite compartir imágenes directamente. La descargamos para ti.');
      return;
    }
    try {
      await navigator.share({
        files: [file],
        title: pizza.name,
        text: `Mira ${pizza.name}, creada por ${pizza.creator.publicName} en Cosa Nostra.`,
      });
    } catch (shareError) {
      if (shareError.name !== 'AbortError') setError('No se pudo abrir el menú para compartir.');
    }
  }

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-950/80 p-3 backdrop-blur-sm sm:p-6" role="dialog" aria-modal="true" aria-label="Imagen para compartir">
      <div className="mx-auto flex min-h-full max-w-4xl items-center justify-center">
        <div className="w-full border-[3px] border-stone-950 bg-[#fff8e8] p-4 shadow-[8px_8px_0_#d7261e] sm:p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-black uppercase tracking-[0.18em] text-[#d7261e]">Tu creación merece su afiche</p>
              <h2 className="cn-display mt-1 text-3xl uppercase italic sm:text-4xl">Lista para compartir</h2>
              <p className="mt-2 max-w-xl text-xs font-semibold text-stone-600">Se descargará en formato vertical 1080 × 1920, ideal para Stories, TikTok y estados.</p>
            </div>
            <button type="button" onClick={onClose} className="border-2 border-stone-950 bg-white p-2 text-xl shadow-[2px_2px_0_#111312]" aria-label="Cerrar"><FiX /></button>
          </div>

          <div className="mt-5 grid gap-5 lg:grid-cols-[360px_1fr] lg:items-center">
            <div className="mx-auto w-full max-w-[360px]">
              <SharePizzaPoster ref={posterRef} pizza={pizza} shareUrl={shareUrl} />
            </div>
            <div>
              <p className="text-sm font-bold">La imagen incluye la foto aprobada, el nombre público del creador y un QR directo a esta pizza.</p>
              <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
                <button type="button" disabled={status === 'generating'} onClick={sharePoster} className="cn-shadow inline-flex items-center justify-center gap-2 border-[3px] border-stone-950 bg-[#f9bd16] px-5 py-3 text-xs font-black uppercase disabled:opacity-60"><FiShare2 /> {status === 'generating' ? 'Creando imagen...' : 'Compartir imagen'}</button>
                <button type="button" disabled={status === 'generating'} onClick={downloadPoster} className="inline-flex items-center justify-center gap-2 border-[3px] border-stone-950 bg-white px-5 py-3 text-xs font-black uppercase shadow-[3px_3px_0_#111312] disabled:opacity-60"><FiDownload /> Descargar PNG</button>
              </div>
              {error && <p className="mt-4 text-xs font-bold text-[#d7261e]" role="status">{error}</p>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default SharePizzaPosterModal;
