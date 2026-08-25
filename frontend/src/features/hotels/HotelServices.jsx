import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { FaWhatsapp } from 'react-icons/fa';
import { QRCodeSVG } from 'qrcode.react';
import {
  FiCheck,
  FiCopy,
  FiCreditCard,
  FiDownload,
  FiDollarSign,
  FiHome,
  FiLogIn,
  FiMapPin,
  FiPackage,
  FiShare2,
  FiX,
} from 'react-icons/fi';
import { MdQrCode2 } from 'react-icons/md';
import { createHotelLead } from '../../services/apiHotels';
import { getRestaurantSettings } from '../../services/apiRestaurantSettings';
import { fetchAddress } from '../user/userSlice';
import { getStoredCustomer } from '../../services/apiCustomerAuth';

const initial = {
  hotelName: '',
  contactName: '',
  contactRole: '',
  phone: '',
  email: '',
  address: '',
  position: '',
  roomCount: '',
  comment: '',
  acceptTerms: false,
  acceptPrivacy: false,
};

const HOTEL_PROGRAM_URL = 'https://www.cosanostra.pe/servicios/hoteles';

function ShareHotelProgramModal({ onClose }) {
  const qrRef = useRef(null);
  const [message, setMessage] = useState('');

  async function copyLink() {
    await navigator.clipboard.writeText(HOTEL_PROGRAM_URL);
    setMessage('Enlace copiado');
  }

  async function shareProgram() {
    if (!navigator.share) {
      await copyLink();
      return;
    }
    try {
      await navigator.share({
        title: 'Aliados Cosa Nostra',
        text: 'Conoce el programa para hoteles de Cosa Nostra.',
        url: HOTEL_PROGRAM_URL,
      });
    } catch (error) {
      if (error.name !== 'AbortError') setMessage('No pudimos abrir el menú para compartir');
    }
  }

  function downloadQr() {
    const svg = qrRef.current?.querySelector('svg');
    if (!svg) return;
    const source = new XMLSerializer().serializeToString(svg);
    const blob = new Blob([source], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'qr-aliados-cosa-nostra.svg';
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-stone-950/75 p-4" role="dialog" aria-modal="true" aria-labelledby="share-hotel-program-title" onClick={onClose}>
      <div className="w-full max-w-md border-[4px] border-stone-950 bg-[#fff8e8] p-6 text-center shadow-[8px_8px_0_#f9bd16]" onClick={(event) => event.stopPropagation()}>
        <div className="flex items-start justify-between gap-4 text-left">
          <div>
            <p className="text-xs font-black uppercase tracking-[.18em] text-[#d7261e]">Aliados Cosa Nostra</p>
            <h2 id="share-hotel-program-title" className="cn-display mt-1 text-4xl uppercase">Comparte el programa</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Cerrar" className="grid h-10 w-10 shrink-0 place-items-center border-2 border-stone-950 bg-white text-xl">
            <FiX aria-hidden="true" />
          </button>
        </div>
        <p className="mt-3 text-left text-sm font-semibold text-stone-600">Este QR abre la información general para hoteles. Cada hotel aliado recibirá después su propio QR de pedidos.</p>
        <div ref={qrRef} className="mx-auto mt-6 w-fit border-[3px] border-stone-950 bg-white p-4">
          <QRCodeSVG value={HOTEL_PROGRAM_URL} size={220} level="H" includeMargin />
        </div>
        <p className="mx-auto mt-3 max-w-xs break-all text-xs text-stone-500">{HOTEL_PROGRAM_URL}</p>
        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          <button type="button" onClick={shareProgram} className="inline-flex items-center justify-center gap-2 border-2 border-stone-950 bg-[#d7261e] px-3 py-3 text-xs font-black uppercase text-white"><FiShare2 /> Compartir</button>
          <button type="button" onClick={copyLink} className="inline-flex items-center justify-center gap-2 border-2 border-stone-950 bg-white px-3 py-3 text-xs font-black uppercase"><FiCopy /> Copiar</button>
          <button type="button" onClick={downloadQr} className="inline-flex items-center justify-center gap-2 border-2 border-stone-950 bg-[#f9bd16] px-3 py-3 text-xs font-black uppercase"><FiDownload /> Descargar</button>
        </div>
        {message && <p className="mt-4 text-xs font-black uppercase text-green-700" role="status">{message}</p>}
      </div>
    </div>
  );
}

const hotelProcessSteps = [
  { text: 'Registra tu hotel sin costo', Icon: FiHome },
  { text: 'Recibe tu QR personalizado', Icon: MdQrCode2 },
  { text: 'El huésped hace y paga su pedido', Icon: FiCreditCard },
  { text: 'Entregamos en recepción', Icon: FiPackage },
  { text: 'Liquidamos tu comisión los lunes', Icon: FiDollarSign },
];

function HotelProcessCards() {
  return hotelProcessSteps.map(({ text, Icon }, index) => (
    <div
      key={text}
      className="relative min-h-36 overflow-hidden border-[3px] border-stone-950 bg-[#fff8e8] p-5 shadow-[4px_4px_0_#111312]"
    >
      <Icon
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-10 -right-8 h-40 w-40 rotate-[-14deg] text-[#d7261e] opacity-10"
      />
      <div className="relative z-10 max-w-[12rem]">
        <span className="cn-display text-4xl text-[#d7261e]">0{index + 1}</span>
        <p className="mt-2 font-black uppercase">{text}</p>
      </div>
    </div>
  ));
}

export function LegacyHotelServices() {
  const [form, setForm] = useState(initial);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [whatsapp, setWhatsapp] = useState('51901686547');
  const dispatch = useDispatch();
  const {
    position,
    status,
    error: locationError,
  } = useSelector((state) => state.user);
  useEffect(() => {
    getRestaurantSettings()
      .then((s) => setWhatsapp(s.whatsappPhone))
      .catch(() => {});
  }, []);
  useEffect(() => {
    if (position)
      setForm((current) => ({
        ...current,
        position: `https://www.google.com/maps?q=${position.latitude},${position.longitude}`,
      }));
  }, [position]);
  function change(event) {
    const { name, value, checked, type } = event.target;
    setForm((current) => ({
      ...current,
      [name]: type === 'checkbox' ? checked : value,
    }));
  }
  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      const data = await createHotelLead({
        ...form,
        roomCount: form.roomCount ? Number(form.roomCount) : null,
      });
      setResult(data);
      setForm(initial);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }
  const whatsappUrl = result
    ? `https://wa.me/${whatsapp}?text=${encodeURIComponent(`Hola Cosa Nostra, registré la solicitud para que ${result.hotelName} sea hotel aliado. Mi código es ${result.code} y quisiera continuar con el proceso.`)}`
    : '#';
  return (
    <div className="bg-[#f9bd16]">
      <section className="cn-paper border-b-[5px] border-stone-950 px-5 py-10 sm:px-8">
        <div className="mx-auto max-w-6xl">
          <p className="text-xs font-black uppercase tracking-[.2em] text-[#d7261e]">
            Aliados Cosa Nostra · Programa para hoteles
          </p>
          <h1 className="cn-display mt-2 max-w-4xl text-6xl uppercase italic leading-[.9] sm:text-7xl">
            Pizzas para tus huéspedes
          </h1>
          <p className="cn-display mt-4 text-3xl uppercase text-[#d7261e] sm:text-4xl">
            Gana una comisión por cada pedido
          </p>
          <p className="mt-4 max-w-2xl text-lg font-semibold">
            Comparte la carta de Cosa Nostra mediante un QR personalizado.
            Nosotros recibimos el pedido, cobramos y entregamos en recepción.
          </p>
          <a
            href="#alianza"
            className="cn-shadow mt-6 inline-block border-[3px] border-stone-950 bg-[#d7261e] px-6 py-4 text-sm font-black uppercase text-white"
          >
            Quiero ser aliado
          </a>
        </div>
      </section>
      <section className="border-b-[5px] border-stone-950 px-5 py-10 sm:px-8">
        <div className="mx-auto grid max-w-6xl gap-5 sm:grid-cols-2 lg:grid-cols-5">
          <HotelProcessCards />
        </div>
      </section>
      <section id="alianza" className="cn-paper px-5 py-12 sm:px-8">
        <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-[.8fr_1.2fr]">
          <div>
            <p className="text-xs font-black uppercase tracking-[.2em] text-[#d7261e]">
              Sin costo inicial
            </p>
            <h2 className="cn-display mt-2 text-5xl uppercase">
              Ser hotel aliado
            </h2>
            <ul className="mt-6 space-y-3 font-semibold">
              {[
                'Panel con pedidos y comisiones verificables',
                'Porcentaje acordado para tu establecimiento',
                'Pagos semanales cada lunes',
                'Sin cocina, inventario ni cobros a huéspedes',
              ].map((x) => (
                <li key={x} className="flex gap-2">
                  <FiCheck className="mt-1 shrink-0 text-[#d7261e]" />
                  {x}
                </li>
              ))}
            </ul>
          </div>
          <form
            onSubmit={submit}
            className="border-[3px] border-stone-950 bg-[#fff8e8] p-5 shadow-[6px_6px_0_#111312] sm:p-7"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              {[
                ['hotelName', 'Nombre del hotel *'],
                ['contactName', 'Responsable *'],
                ['contactRole', 'Cargo'],
                ['phone', 'WhatsApp *'],
                ['email', 'Correo'],
                ['roomCount', 'Número de habitaciones'],
              ].map(([name, label]) => (
                <label key={name} className="grid gap-1 text-sm font-bold">
                  {label}
                  <input
                    className="input rounded-none border-2 border-stone-950"
                    name={name}
                    type={
                      name === 'email'
                        ? 'email'
                        : name === 'roomCount'
                          ? 'number'
                          : name === 'phone'
                            ? 'tel'
                            : 'text'
                    }
                    min={name === 'roomCount' ? 1 : undefined}
                    required={['hotelName', 'contactName', 'phone'].includes(
                      name,
                    )}
                    value={form[name]}
                    onChange={change}
                  />
                </label>
              ))}
            </div>
            <label className="mt-4 grid gap-1 text-sm font-bold">
              Dirección escrita del hotel *
              <input
                className="input rounded-none border-2 border-stone-950"
                name="address"
                required
                placeholder="Calle, número, distrito y referencia"
                value={form.address}
                onChange={change}
              />
            </label>
            <label className="mt-4 grid gap-1 text-sm font-bold">
              Ubicación exacta *
              <input
                className="input rounded-none border-2 border-stone-950"
                name="position"
                type="url"
                required
                placeholder="https://maps.app.goo.gl/..."
                value={form.position}
                onChange={change}
              />
            </label>
            <button
              type="button"
              onClick={() => dispatch(fetchAddress())}
              disabled={status === 'loading'}
              className="mt-2 inline-flex items-center gap-2 border-2 border-stone-950 bg-[#f9bd16] px-4 py-2 text-xs font-black uppercase"
            >
              <FiMapPin />
              {status === 'loading'
                ? 'Ubicando...'
                : 'Usar mi ubicación actual'}
            </button>
            <p className="mt-2 text-xs text-stone-600">
              Puedes pegar o corregir el enlace si completas el formulario fuera
              del hotel.
            </p>
            {locationError && (
              <p className="mt-2 text-xs font-bold text-red-700">
                {locationError}
              </p>
            )}
            <label className="mt-4 grid gap-1 text-sm font-bold">
              Comentario opcional
              <textarea
                className="min-h-24 border-2 border-stone-950 bg-white p-3"
                name="comment"
                value={form.comment}
                onChange={change}
              />
            </label>
            <label className="mt-5 flex gap-2 text-sm">
              <input
                type="checkbox"
                name="acceptTerms"
                checked={form.acceptTerms}
                onChange={change}
                required
              />
              He leído y acepto los{' '}
              <Link
                className="font-black underline"
                target="_blank"
                to="/servicios/hoteles/terminos"
              >
                términos del servicio
              </Link>
              .
            </label>
            <label className="mt-3 flex gap-2 text-sm">
              <input
                type="checkbox"
                name="acceptPrivacy"
                checked={form.acceptPrivacy}
                onChange={change}
                required
              />
              Autorizo el tratamiento descrito en la{' '}
              <Link
                className="font-black underline"
                target="_blank"
                to="/servicios/hoteles/privacidad"
              >
                política de privacidad
              </Link>
              .
            </label>
            {error && (
              <p className="mt-4 border-2 border-red-800 bg-red-100 p-3 text-sm font-bold text-red-800">
                {error}
              </p>
            )}
            <button
              disabled={saving}
              className="cn-shadow mt-6 w-full border-[3px] border-stone-950 bg-[#d7261e] px-6 py-4 text-sm font-black uppercase text-white disabled:opacity-60"
            >
              {saving ? 'Registrando...' : 'Registrar solicitud'}
            </button>
          </form>
        </div>
      </section>
      {result && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-stone-950/75 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-w-lg border-[4px] border-stone-950 bg-[#fff8e8] p-7 text-center shadow-[8px_8px_0_#f9bd16]">
            <FiCheck className="mx-auto text-5xl text-green-700" />
            <h2 className="cn-display mt-3 text-4xl uppercase">
              ¡Solicitud registrada!
            </h2>
            <p className="mt-3">
              Recibimos los datos de <strong>{result.hotelName}</strong>. Tu
              código es <strong>{result.code}</strong>.
            </p>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-6 inline-flex items-center gap-2 border-[3px] border-stone-950 bg-green-500 px-5 py-3 font-black uppercase text-white"
            >
              <FaWhatsapp /> Iniciar conversación
            </a>
            <button
              onClick={() => setResult(null)}
              className="mt-4 block w-full text-sm font-black underline"
            >
              Cerrar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function HotelServices() {
  const [showShare, setShowShare] = useState(false);
  const customer = getStoredCustomer();
  const registerUrl = customer
    ? '/account/hotels/new'
    : '/login?redirect=/account/hotels/new';
  return (
    <div className="bg-[#f9bd16]">
      <section className="cn-paper border-b-[5px] border-stone-950 px-5 py-10 sm:px-8">
        <div className="mx-auto max-w-6xl">
          <p className="text-xs font-black uppercase tracking-[.2em] text-[#d7261e]">
            Aliados Cosa Nostra · Programa para hoteles
          </p>
          <h1 className="cn-display mt-2 max-w-4xl text-6xl uppercase italic leading-[.9] sm:text-7xl">
            Pizzas para tus huéspedes
          </h1>
          <p className="cn-display mt-4 text-3xl uppercase text-[#d7261e] sm:text-4xl">
            Gana una comisión por cada pedido
          </p>
          <p className="mt-4 max-w-2xl text-lg font-semibold">
            Comparte la carta de Cosa Nostra mediante un QR personalizado.
            Nosotros recibimos el pedido, cobramos y entregamos en recepción.
          </p>
          <div className="mt-6 flex flex-col items-start gap-3 sm:flex-row">
            <Link
              to={registerUrl}
              className="cn-shadow inline-flex items-center gap-2 border-[3px] border-stone-950 bg-[#d7261e] px-6 py-4 text-sm font-black uppercase text-white"
            >
              <FiLogIn /> Tengo un hotel y quiero ser aliado
            </Link>
            <button
              type="button"
              onClick={() => setShowShare(true)}
              className="inline-flex items-center gap-2 border-[3px] border-stone-950 bg-[#fff8e8] px-6 py-4 text-sm font-black uppercase shadow-[4px_4px_0_#111312]"
            >
              <FiShare2 /> Compartir programa
            </button>
          </div>
        </div>
      </section>
      <section className="border-b-[5px] border-stone-950 px-5 py-10 sm:px-8">
        <div className="mx-auto grid max-w-6xl gap-5 sm:grid-cols-2 lg:grid-cols-5">
          <HotelProcessCards />
        </div>
      </section>
      <section className="cn-paper px-5 py-12 sm:px-8">
        <div className="mx-auto grid max-w-6xl gap-8 lg:grid-cols-2">
          <div>
            <p className="text-xs font-black uppercase tracking-[.2em] text-[#d7261e]">
              Sin costo inicial
            </p>
            <h2 className="cn-display mt-2 text-5xl uppercase">
              Todo desde tu cuenta
            </h2>
            <p className="mt-4 max-w-xl font-semibold text-stone-600">
              Usa tu cuenta habitual de Cosa Nostra para registrar el hotel,
              consultar la solicitud y acceder al panel cuando sea aprobado.
            </p>
          </div>
          <div className="border-[3px] border-stone-950 bg-[#fff8e8] p-6 shadow-[5px_5px_0_#111312]">
            <ul className="space-y-4 font-semibold">
              {[
                'Panel con pedidos y comisiones verificables',
                'Porcentaje acordado para tu establecimiento',
                'Pagos semanales cada lunes',
                'Una sola cuenta para comprar y administrar tu hotel',
              ].map((item) => (
                <li key={item} className="flex gap-3">
                  <FiCheck className="mt-1 shrink-0 text-[#d7261e]" />
                  {item}
                </li>
              ))}
            </ul>
            <Link
              to={registerUrl}
              className="mt-7 inline-block font-black uppercase text-[#d7261e] underline"
            >
              {customer
                ? 'Registrar mi hotel'
                : 'Iniciar sesión para continuar'}
            </Link>
            {customer && (
              <Link
                to="/account/hotels"
                className="ml-5 inline-block font-black uppercase underline"
              >
                Mis hoteles
              </Link>
            )}
          </div>
        </div>
      </section>
      {showShare && <ShareHotelProgramModal onClose={() => setShowShare(false)} />}
    </div>
  );
}
