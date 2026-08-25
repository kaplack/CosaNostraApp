import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FaWhatsapp } from 'react-icons/fa';
import { getRestaurantSettings } from '../services/apiRestaurantSettings';

const DEFAULT_SETTINGS = {
  openingTime: '19:00',
  closingTime: '23:00',
  whatsappPhone: '51901686547',
};

function displayTime(value) {
  const [hour, minute] = value.split(':').map(Number);
  return new Intl.DateTimeFormat('es-PE', {
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(2000, 0, 1, hour, minute));
}

function displayPhone(value) {
  const digits = String(value).replace(/\D/g, '');
  const local = digits.startsWith('51') ? digits.slice(2) : digits;
  return local.replace(/(\d{3})(?=\d)/g, '$1 ').trim();
}

function Footer() {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);

  useEffect(function () {
    getRestaurantSettings()
      .then(setSettings)
      .catch(() => {});
  }, []);

  const whatsappUrl = `https://wa.me/${settings.whatsappPhone}?text=${encodeURIComponent('Hola Cosa Nostra, quisiera hacer una consulta.')}`;
  const phoneLabel = displayPhone(settings.whatsappPhone);

  return (
    <footer className="border-t-[4px] border-[#f9bd16] bg-stone-950 text-stone-200">
      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-9 text-sm sm:px-6 md:grid-cols-[1.2fr_1fr_1fr]">
        <div>
          <Link to="/" className="inline-flex" aria-label="Cosa Nostra">
            <img
              src="/Logotipo-negativo.png"
              alt="Cosa Nostra"
              className="h-7 w-auto"
            />
          </Link>
          <p className="mt-3 max-w-sm text-stone-400">
            Pizzas familiares, personales y personalizadas para armar a tu
            manera.
          </p>
        </div>

        <div>
          <p className="cn-display mb-3 text-xl uppercase text-[#f9bd16]">
            Pide
          </p>
          <div className="grid gap-2 text-stone-400">
            <Link to="/builder" className="hover:text-yellow-300">
              Crea tu pizza
            </Link>
            <Link to="/carta" className="hover:text-yellow-300">
              Carta
            </Link>
            <Link to="/order/track" className="hover:text-yellow-300">
              Seguir pedido
            </Link>
            <Link to="/servicios/hoteles" className="hover:text-yellow-300">
              Aliados Cosa Nostra
            </Link>
          </div>
        </div>

        <div>
          <p className="cn-display mb-3 text-xl uppercase text-[#f9bd16]">
            Local
          </p>
          <div className="space-y-2 text-stone-400">
            <p>
              Horario de atención: {displayTime(settings.openingTime)} a{' '}
              {displayTime(settings.closingTime)}.
            </p>
            <p>Delivery y recojo previa coordinacion.</p>
            <p>Pagos con efectivo, Yape o Plin.</p>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-4 inline-flex items-center gap-2 border-2 border-white bg-green-500 px-4 py-2.5 text-xs font-black uppercase text-white shadow-[3px_3px_0_#f9bd16] transition hover:-translate-y-0.5 hover:bg-green-600"
              aria-label={`Escribir a Cosa Nostra por WhatsApp al ${phoneLabel}`}
            >
              <FaWhatsapp className="text-lg" />
              {phoneLabel}
            </a>
          </div>
        </div>
      </div>
      <div className="border-t border-stone-800 bg-black/30 px-4 py-3 text-center text-[11px] uppercase tracking-[0.18em] text-stone-500">
        Powered by{' '}
        <a
          href="https://alanburga.com"
          target="_blank"
          rel="noreferrer"
          className="font-bold text-stone-300 transition hover:text-[#f9bd16]"
        >
          alanburga.com
        </a>
      </div>
    </footer>
  );
}

export default Footer;
