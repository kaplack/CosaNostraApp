import { Link } from 'react-router-dom';
import { FaWhatsapp } from 'react-icons/fa';

const WHATSAPP_URL = 'https://wa.me/51901686547?text=Hola%20Cosa%20Nostra%2C%20quisiera%20hacer%20una%20consulta.';

function Footer() {
  return (
    <footer className="border-t-[4px] border-[#f9bd16] bg-stone-950 px-4 py-9 text-stone-200 sm:px-6">
      <div className="mx-auto grid max-w-6xl gap-6 text-sm md:grid-cols-[1.2fr_1fr_1fr]">
        <div>
          <Link
            to="/"
            className="inline-flex"
            aria-label="Cosa Nostra"
          >
            <img
              src="/Logotipo-negativo.png"
              alt="Cosa Nostra"
              className="h-7 w-auto"
            />
          </Link>
          <p className="mt-3 max-w-sm text-stone-400">
            Pizzas familiares, personales y personalizadas para armar a tu manera.
          </p>
        </div>

        <div>
          <p className="cn-display mb-3 text-xl uppercase text-[#f9bd16]">Pide</p>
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
          </div>
        </div>

        <div>
          <p className="cn-display mb-3 text-xl uppercase text-[#f9bd16]">Local</p>
          <div className="space-y-2 text-stone-400">
            <p>Delivery y recojo previa coordinacion.</p>
            <p>Pagos con efectivo, Yape o Plin.</p>
            <a
              href={WHATSAPP_URL}
              target="_blank"
              rel="noreferrer"
              className="mt-4 inline-flex items-center gap-2 border-2 border-white bg-green-500 px-4 py-2.5 text-xs font-black uppercase text-white shadow-[3px_3px_0_#f9bd16] transition hover:-translate-y-0.5 hover:bg-green-600"
              aria-label="Escribir a Cosa Nostra por WhatsApp al 901 686 547"
            >
              <FaWhatsapp className="text-lg" />
              901 686 547
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
