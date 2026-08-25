import { useEffect, useRef, useState } from 'react';
import { Link, redirect, useLoaderData } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  FiArrowLeft,
  FiCheck,
  FiCopy,
  FiDownload,
  FiExternalLink,
  FiMapPin,
  FiPlus,
} from 'react-icons/fi';
import { FaQrcode } from 'react-icons/fa';
import { QRCodeSVG } from 'qrcode.react';
import { createHotelLead, getMyHotels } from '../../services/apiHotels';
import { getCurrentCustomer } from '../../services/apiCustomerAuth';
import { fetchAddress } from '../user/userSlice';

const initialForm = {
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

function IconAction({ label, children, to, onClick, tone = 'default' }) {
  const className = `group relative grid h-11 w-11 place-items-center border-2 border-stone-950 text-lg shadow-[2px_2px_0_#111312] transition hover:-translate-y-0.5 ${tone === 'yellow' ? 'bg-[#f9bd16] text-stone-950' : 'bg-stone-950 text-white'}`;
  const tooltip = (
    <span
      role="tooltip"
      className="pointer-events-none absolute bottom-full right-0 mb-2 whitespace-nowrap bg-stone-950 px-2 py-1 text-[10px] font-black uppercase text-white opacity-0 transition group-hover:opacity-100 group-focus-visible:opacity-100"
    >
      {label}
    </span>
  );
  return to ? (
    <Link to={to} aria-label={label} className={className}>
      {children}
      {tooltip}
    </Link>
  ) : (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={className}
    >
      {children}
      {tooltip}
    </button>
  );
}

export async function loader() {
  const customer = await getCurrentCustomer();
  if (!customer) return redirect('/login?redirect=/account/hotels');
  return { customer, ...(await getMyHotels()) };
}

export default function AccountHotels({ registration = false }) {
  const data = useLoaderData();
  const [form, setForm] = useState(() => ({
    ...initialForm,
    contactName: data.customer.name || '',
    phone: data.customer.phone || '',
    email: data.customer.email || '',
  }));
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [qrHotel, setQrHotel] = useState(null);
  const [copied, setCopied] = useState(false);
  const qrContainerRef = useRef(null);
  const dispatch = useDispatch();
  const location = useSelector((state) => state.user);
  useEffect(() => {
    if (location.position)
      setForm((current) => ({
        ...current,
        position: `https://www.google.com/maps?q=${location.position.latitude},${location.position.longitude}`,
      }));
  }, [location.position]);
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
      const saved = await createHotelLead({
        ...form,
        roomCount: form.roomCount ? Number(form.roomCount) : null,
      });
      setResult(saved);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function copyQrLink() {
    await navigator.clipboard.writeText(
      `${window.location.origin}/hotel/${qrHotel.publicCode}`,
    );
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  function downloadQr() {
    const svg = qrContainerRef.current?.querySelector('svg');
    if (!svg) return;
    const content = new XMLSerializer().serializeToString(svg);
    const url = URL.createObjectURL(
      new Blob([content], { type: 'image/svg+xml;charset=utf-8' }),
    );
    const link = document.createElement('a');
    link.href = url;
    link.download = `qr-${qrHotel.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.svg`;
    link.click();
    URL.revokeObjectURL(url);
  }

  if (!registration) {
    const visibleLeads = data.leads.filter(
      (lead) =>
        !data.hotels.some(
          (hotel) =>
            hotel.leadId === lead.id ||
            (!hotel.leadId &&
              (hotel.name.trim().toLowerCase() ===
                lead.hotelName.trim().toLowerCase() ||
                hotel.address.trim().toLowerCase() ===
                  lead.address.trim().toLowerCase())),
        ),
    );
    const establishmentCount = data.hotels.length + visibleLeads.length;
    const pageTitle = establishmentCount === 1 ? 'Mi hotel' : 'Mis hoteles';
    return (
      <section className="cn-paper min-h-[620px] border-x-[3px] border-stone-950 px-4 py-9 sm:px-8 lg:px-12">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b-[4px] border-stone-950 pb-4">
          <div>
            <p className="text-xs font-black uppercase tracking-[.2em] text-[#d7261e]">
              Mi cuenta
            </p>
            <h1 className="cn-display text-5xl uppercase italic">
              {pageTitle}
            </h1>
          </div>
          <Link
            to="/account/hotels/new"
            className="inline-flex items-center gap-2 border-[3px] border-stone-950 bg-[#f9bd16] px-4 py-3 text-xs font-black uppercase shadow-[3px_3px_0_#111312]"
          >
            <FiPlus />{' '}
            {establishmentCount ? 'Registrar otro hotel' : 'Registrar hotel'}
          </Link>
        </div>
        <div className="mt-7 grid gap-4">
          {visibleLeads.map((lead) => (
            <article
              key={`lead-${lead.id}`}
              className="overflow-hidden border-[3px] border-stone-950 bg-white shadow-[4px_4px_0_#111312]"
            >
              <div className="flex items-start justify-between gap-3 p-5">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-[.18em] text-stone-500">
                    Solicitud {lead.code}
                  </p>
                  <h2 className="mt-1 text-xl font-black">{lead.hotelName}</h2>
                  <p className="mt-1 text-sm text-stone-600">{lead.address}</p>
                </div>
                <span className="bg-yellow-100 px-3 py-1 text-xs font-black uppercase">
                  {{
                    new: 'Nueva',
                    contacted: 'Contactada',
                    evaluating: 'En evaluación',
                    approved: 'Aprobada',
                    rejected: 'Rechazada',
                  }[lead.status] || lead.status}
                </span>
              </div>
            </article>
          ))}
          {data.hotels.map((hotel) => (
            <article
              key={`hotel-${hotel.id}`}
              className="overflow-hidden border-[3px] border-stone-950 bg-white shadow-[4px_4px_0_#111312]"
            >
              <div className="p-5">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-[.18em] text-green-700">
                    Hotel aliado
                  </p>
                  <h2 className="mt-1 text-xl font-black">{hotel.name}</h2>
                  <p className="text-sm text-stone-600">
                    Comisión vigente: {hotel.commissionRate}%
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-end gap-3 border-t-2 border-stone-950 bg-stone-100 px-4 py-3">
                <IconAction
                  label={`Ver QR de ${hotel.name}`}
                  onClick={() => {
                    setCopied(false);
                    setQrHotel(hotel);
                  }}
                  tone="yellow"
                >
                  <FaQrcode aria-hidden="true" />
                </IconAction>
                <IconAction
                  label={`Abrir panel de ${hotel.name}`}
                  to={`/account/hotels/${hotel.id}`}
                >
                  <FiExternalLink aria-hidden="true" />
                </IconAction>
              </div>
            </article>
          ))}
          {!visibleLeads.length && !data.hotels.length && (
            <div className="border-[3px] border-dashed border-stone-400 bg-white p-8 text-center">
              <h2 className="text-xl font-black">Todavía no tienes hoteles</h2>
              <p className="mt-2 text-sm text-stone-600">
                El registro se inicia desde la página del servicio.
              </p>
              <Link
                to="/servicios/hoteles"
                className="mt-5 inline-block font-black underline"
              >
                Conocer el servicio
              </Link>
            </div>
          )}
        </div>
        {qrHotel && (
          <div
            className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4"
            role="dialog"
            aria-modal="true"
            aria-label={`QR de ${qrHotel.name}`}
          >
            <div className="w-full max-w-md border-[4px] border-stone-950 bg-[#fff8e8] p-6 text-center shadow-[8px_8px_0_#f9bd16]">
              <p className="text-xs font-black uppercase tracking-[.18em] text-[#d7261e]">
                QR del hotel
              </p>
              <h2 className="cn-display mt-1 text-4xl uppercase">
                {qrHotel.name}
              </h2>
              <div
                ref={qrContainerRef}
                className="mx-auto mt-5 w-fit border-[3px] border-stone-950 bg-white p-4"
              >
                <QRCodeSVG
                  value={`${window.location.origin}/hotel/${qrHotel.publicCode}`}
                  size={220}
                />
              </div>
              <p className="mt-3 break-all text-xs text-stone-600">
                {window.location.origin}/hotel/{qrHotel.publicCode}
              </p>
              <div className="mt-5 flex justify-center gap-3">
                <IconAction
                  label={copied ? 'Enlace copiado' : 'Copiar enlace'}
                  onClick={copyQrLink}
                  tone="yellow"
                >
                  <FiCopy aria-hidden="true" />
                </IconAction>
                <IconAction label="Descargar QR" onClick={downloadQr}>
                  <FiDownload aria-hidden="true" />
                </IconAction>
              </div>
              <button
                type="button"
                onClick={() => setQrHotel(null)}
                className="mt-5 text-sm font-black uppercase underline"
              >
                Cerrar
              </button>
            </div>
          </div>
        )}
      </section>
    );
  }

  return (
    <section className="cn-paper min-h-[680px] border-x-[3px] border-stone-950 px-4 py-9 sm:px-8 lg:px-12">
      <Link
        to="/account/hotels"
        className="inline-flex items-center gap-2 text-sm font-black"
      >
        <FiArrowLeft /> Volver a mis hoteles
      </Link>
      <div className="mx-auto mt-5 max-w-3xl border-[4px] border-stone-950 bg-[#fff8e8] p-5 shadow-[7px_7px_0_#111312] sm:p-8">
        <p className="text-xs font-black uppercase tracking-[.2em] text-[#d7261e]">
          Solicitud para ser aliado
        </p>
        <h1 className="cn-display mt-2 text-4xl uppercase">Registrar hotel</h1>
        <form onSubmit={submit} className="mt-7">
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
            Dirección escrita *
            <input
              className="input rounded-none border-2 border-stone-950"
              name="address"
              required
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
              value={form.position}
              onChange={change}
              placeholder="https://maps.app.goo.gl/..."
            />
          </label>
          <button
            type="button"
            onClick={() => dispatch(fetchAddress())}
            className="mt-2 inline-flex items-center gap-2 border-2 border-stone-950 bg-[#f9bd16] px-3 py-2 text-xs font-black uppercase"
          >
            <FiMapPin />
            {location.status === 'loading'
              ? 'Ubicando...'
              : 'Usar mi ubicación'}
          </button>
          <label className="mt-4 grid gap-1 text-sm font-bold">
            Comentario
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
            Acepto los{' '}
            <Link
              target="_blank"
              to="/servicios/hoteles/terminos"
              className="font-black underline"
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
            Acepto la{' '}
            <Link
              target="_blank"
              to="/servicios/hoteles/privacidad"
              className="font-black underline"
            >
              política de privacidad
            </Link>
            .
          </label>
          {error && (
            <p className="mt-4 bg-red-100 p-3 text-sm font-bold text-red-800">
              {error}
            </p>
          )}
          <button
            disabled={saving}
            className="cn-shadow mt-6 w-full border-[3px] border-stone-950 bg-[#d7261e] px-5 py-4 text-sm font-black uppercase text-white"
          >
            {saving ? 'Registrando...' : 'Enviar solicitud'}
          </button>
        </form>
      </div>
      {result && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4">
          <div className="max-w-md border-[4px] border-stone-950 bg-[#fff8e8] p-7 text-center shadow-[7px_7px_0_#f9bd16]">
            <FiCheck className="mx-auto text-5xl text-green-700" />
            <h2 className="cn-display mt-2 text-4xl uppercase">
              Solicitud registrada
            </h2>
            <p className="mt-3">
              Tu código es <strong>{result.code}</strong>. Ya puedes seguir su
              estado desde tu cuenta.
            </p>
            <Link
              to="/account/hotels"
              className="mt-6 inline-block border-[3px] border-stone-950 bg-[#f9bd16] px-5 py-3 font-black uppercase"
            >
              Ver mis hoteles
            </Link>
          </div>
        </div>
      )}
    </section>
  );
}
