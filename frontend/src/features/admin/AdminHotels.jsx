import { useState } from 'react';
import { Link, useLoaderData, useRevalidator } from 'react-router-dom';
import { FiEdit2, FiEye, FiPlus } from 'react-icons/fi';
import {
  createAdminHotel,
  getAdminHotelLeads,
  getAdminHotels,
  updateAdminHotel,
  updateAdminHotelLead,
} from '../../services/apiHotels';

const labels = {
  new: 'Nueva',
  contacted: 'Contactada',
  evaluating: 'En evaluación',
  approved: 'Aprobada',
  rejected: 'Rechazada',
};
export async function loader() {
  const [leads, hotels] = await Promise.all([
    getAdminHotelLeads(),
    getAdminHotels(),
  ]);
  return { leads, hotels };
}
export default function AdminHotels() {
  const { leads, hotels } = useLoaderData();
  const revalidator = useRevalidator();
  const [selected, setSelected] = useState(null);
  const [editingHotel, setEditingHotel] = useState(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  async function setStatus(id, status) {
    await updateAdminHotelLead(id, status);
    revalidator.revalidate();
  }
  async function create(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    const data = Object.fromEntries(new FormData(event.currentTarget));
    try {
      await createAdminHotel({
        ...data,
        leadId: selected.id,
        commissionRate: Number(data.commissionRate),
      });
      setSelected(null);
      revalidator.revalidate();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function update(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    const data = Object.fromEntries(new FormData(event.currentTarget));
    try {
      await updateAdminHotel(editingHotel.id, {
        ...data,
        commissionRate: Number(data.commissionRate),
        isActive: data.isActive === 'on',
        leadId: editingHotel.leadId || null,
      });
      setEditingHotel(null);
      revalidator.revalidate();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  function findAffiliatedHotel(lead) {
    return hotels.find(
      (hotel) =>
        hotel.leadId === lead.id ||
        (!hotel.leadId &&
          (hotel.name.trim().toLowerCase() ===
            lead.hotelName.trim().toLowerCase() ||
            hotel.address.trim().toLowerCase() ===
              lead.address.trim().toLowerCase())),
    );
  }

  function editHotel(hotel, lead) {
    setError('');
    setEditingHotel({ ...hotel, leadId: hotel.leadId || lead.id });
  }
  return (
    <div className="p-5 sm:p-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.2em] text-stone-500">
            Canal comercial
          </p>
          <h1 className="text-3xl font-bold">Hoteles</h1>
        </div>
        <span className="rounded-full bg-yellow-100 px-4 py-2 text-sm font-bold">
          {leads.filter((x) => x.status === 'new').length} solicitudes nuevas
        </span>
      </div>
      <section className="mt-8">
        <h2 className="text-lg font-bold">Solicitudes</h2>
        <div className="mt-3 hidden overflow-x-auto rounded-xl border border-stone-200 bg-white sm:block">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="bg-stone-100 text-xs uppercase text-stone-600">
              <tr>
                {[
                  'Código',
                  'Hotel',
                  'Responsable',
                  'Ubicación',
                  'Habitaciones',
                  'Estado',
                  'Acciones',
                ].map((x) => (
                  <th key={x} className="px-4 py-3">
                    {x}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {leads.map((lead) => {
                const affiliatedHotel = findAffiliatedHotel(lead);

                return (
                  <tr key={lead.id} className="border-t border-stone-100">
                    <td className="px-4 py-3 font-bold">{lead.code}</td>
                    <td className="px-4 py-3">
                      <p className="font-semibold">{lead.hotelName}</p>
                      <p className="text-xs text-stone-500">{lead.address}</p>
                    </td>
                    <td className="px-4 py-3">
                      {lead.contactName}
                      <br />
                      <a
                        className="text-xs font-bold underline"
                        href={`https://wa.me/${lead.phone.replace(/\D/g, '')}`}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {lead.phone}
                      </a>
                    </td>
                    <td className="px-4 py-3">
                      <a
                        href={lead.position}
                        target="_blank"
                        rel="noreferrer"
                        className="font-bold underline"
                      >
                        Ver mapa
                      </a>
                    </td>
                    <td className="px-4 py-3">{lead.roomCount || '—'}</td>
                    <td className="px-4 py-3">
                      <select
                        value={lead.status}
                        onChange={(e) => setStatus(lead.id, e.target.value)}
                        className="rounded border p-2"
                      >
                        {Object.entries(labels).map(([v, l]) => (
                          <option key={v} value={v}>
                            {l}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      {affiliatedHotel ? (
                        <div className="flex items-center gap-2">
                          <Link
                            to={`/admin/hotels/${affiliatedHotel.id}`}
                            title="Ver detalle"
                            aria-label={`Ver detalle de ${affiliatedHotel.name}`}
                            className="grid h-9 w-9 place-items-center rounded-md border border-stone-300 text-stone-700 transition hover:border-stone-950 hover:bg-stone-950 hover:text-white"
                          >
                            <FiEye aria-hidden="true" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => editHotel(affiliatedHotel, lead)}
                            title="Editar hotel"
                            aria-label={`Editar ${affiliatedHotel.name}`}
                            className="grid h-9 w-9 place-items-center rounded-md border border-stone-300 text-stone-700 transition hover:border-yellow-500 hover:bg-yellow-400 hover:text-stone-950"
                          >
                            <FiEdit2 aria-hidden="true" />
                          </button>
                        </div>
                      ) : lead.status !== 'approved' ? (
                        <button
                          onClick={() => setSelected(lead)}
                          className="rounded bg-stone-950 px-3 py-2 text-xs font-bold text-white"
                        >
                          Crear hotel
                        </button>
                      ) : (
                        <span className="text-xs text-stone-400">
                          Sin hotel vinculado
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!leads.length && (
            <p className="p-5 text-stone-500">Todavía no hay solicitudes.</p>
          )}
        </div>
        <div className="mt-3 grid gap-4 sm:hidden">
          {leads.map((lead) => {
            const affiliatedHotel = findAffiliatedHotel(lead);
            return (
              <article
                key={lead.id}
                className="overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm"
              >
                <div className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold uppercase tracking-[.15em] text-stone-400">
                        {lead.code}
                      </p>
                      <h3 className="mt-1 truncate text-lg font-bold">
                        {lead.hotelName}
                      </h3>
                    </div>
                    <select
                      value={lead.status}
                      onChange={(event) =>
                        setStatus(lead.id, event.target.value)
                      }
                      aria-label={`Estado de ${lead.hotelName}`}
                      className="max-w-[135px] rounded-md border border-stone-300 bg-white px-2 py-1.5 text-xs font-semibold"
                    >
                      {Object.entries(labels).map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <dl className="mt-4 grid grid-cols-2 gap-x-3 gap-y-4 text-sm">
                    <div className="col-span-2">
                      <dt className="text-[10px] font-bold uppercase text-stone-400">
                        Dirección
                      </dt>
                      <dd className="mt-1 text-stone-700">{lead.address}</dd>
                    </div>
                    <div>
                      <dt className="text-[10px] font-bold uppercase text-stone-400">
                        Responsable
                      </dt>
                      <dd className="mt-1 font-semibold">{lead.contactName}</dd>
                      <a
                        href={`https://wa.me/${lead.phone.replace(/\D/g, '')}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs font-bold underline"
                      >
                        {lead.phone}
                      </a>
                    </div>
                    <div>
                      <dt className="text-[10px] font-bold uppercase text-stone-400">
                        Habitaciones
                      </dt>
                      <dd className="mt-1 font-semibold">
                        {lead.roomCount || '—'}
                      </dd>
                    </div>
                  </dl>
                  <a
                    href={lead.position}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-4 inline-block text-xs font-bold underline"
                  >
                    Ver ubicación en mapa
                  </a>
                </div>
                <div className="flex items-center justify-end gap-2 border-t border-stone-200 bg-stone-50 px-4 py-3">
                  {affiliatedHotel ? (
                    <>
                      <Link
                        to={`/admin/hotels/${affiliatedHotel.id}`}
                        title="Ver detalle"
                        aria-label={`Ver detalle de ${affiliatedHotel.name}`}
                        className="grid h-10 w-10 place-items-center rounded-md border border-stone-300 bg-white text-stone-700"
                      >
                        <FiEye aria-hidden="true" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => editHotel(affiliatedHotel, lead)}
                        title="Editar hotel"
                        aria-label={`Editar ${affiliatedHotel.name}`}
                        className="grid h-10 w-10 place-items-center rounded-md border border-stone-300 bg-yellow-400 text-stone-950"
                      >
                        <FiEdit2 aria-hidden="true" />
                      </button>
                    </>
                  ) : lead.status !== 'approved' ? (
                    <button
                      type="button"
                      onClick={() => setSelected(lead)}
                      title="Crear hotel"
                      aria-label={`Crear hotel ${lead.hotelName}`}
                      className="grid h-10 w-10 place-items-center rounded-md bg-stone-950 text-white"
                    >
                      <FiPlus aria-hidden="true" />
                    </button>
                  ) : (
                    <span className="text-xs text-stone-400">
                      Sin hotel vinculado
                    </span>
                  )}
                </div>
              </article>
            );
          })}
          {!leads.length && (
            <p className="rounded-xl border bg-white p-5 text-stone-500">
              Todavía no hay solicitudes.
            </p>
          )}
        </div>
      </section>
      {selected && (
        <div className="fixed inset-0 z-50 grid place-items-center overflow-auto bg-black/60 p-4">
          <form
            onSubmit={create}
            className="w-full max-w-xl rounded-xl bg-white p-6 shadow-2xl"
          >
            <h2 className="text-xl font-bold">Activar {selected.hotelName}</h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              {[
                ['name', 'Nombre', selected.hotelName],
                ['email', 'Cuenta de cliente vinculada', selected.email || ''],
                ['commissionRate', 'Comisión (%)', '10'],
                ['payoutMethod', 'Pago al hotel', 'Yape'],
                ['payoutAccount', 'Cuenta o teléfono', ''],
              ].map(([name, label, value]) => (
                <label key={name} className="grid gap-1 text-sm font-semibold">
                  {label}
                  <input
                    required={!['payoutAccount'].includes(name)}
                    type={
                      name === 'commissionRate'
                        ? 'number'
                        : name === 'email'
                          ? 'email'
                          : 'text'
                    }
                    name={name}
                    defaultValue={value}
                    min={name === 'commissionRate' ? 0 : undefined}
                    max={name === 'commissionRate' ? 100 : undefined}
                    step={name === 'commissionRate' ? '.01' : undefined}
                    className="rounded border p-2"
                  />
                </label>
              ))}
            </div>
            <input type="hidden" name="address" value={selected.address} />
            <input type="hidden" name="position" value={selected.position} />
            {error && (
              <p className="mt-4 text-sm font-bold text-red-700">{error}</p>
            )}
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="px-4 py-2 font-bold"
              >
                Cancelar
              </button>
              <button
                disabled={saving}
                className="rounded bg-stone-950 px-4 py-2 font-bold text-white"
              >
                {saving ? 'Creando...' : 'Crear hotel y QR'}
              </button>
            </div>
          </form>
        </div>
      )}
      {editingHotel && (
        <div className="fixed inset-0 z-50 grid place-items-center overflow-auto bg-black/60 p-4">
          <form
            onSubmit={update}
            className="w-full max-w-2xl rounded-xl bg-white p-6 shadow-2xl"
          >
            <h2 className="text-xl font-bold">Editar {editingHotel.name}</h2>
            <p className="mt-1 text-sm text-stone-500">
              El porcentaje nuevo se aplicará únicamente a pedidos futuros.
            </p>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <label className="grid gap-1 text-sm font-semibold">
                Nombre
                <input
                  name="name"
                  defaultValue={editingHotel.name}
                  required
                  className="rounded border p-2"
                />
              </label>
              <label className="grid gap-1 text-sm font-semibold">
                Comisión (%)
                <input
                  name="commissionRate"
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  defaultValue={editingHotel.commissionRate}
                  required
                  className="rounded border p-2"
                />
              </label>
              <label className="grid gap-1 text-sm font-semibold sm:col-span-2">
                Dirección
                <input
                  name="address"
                  defaultValue={editingHotel.address}
                  required
                  className="rounded border p-2"
                />
              </label>
              <label className="grid gap-1 text-sm font-semibold sm:col-span-2">
                Ubicación en Maps
                <input
                  name="position"
                  type="url"
                  defaultValue={editingHotel.position || ''}
                  className="rounded border p-2"
                />
              </label>
              <label className="grid gap-1 text-sm font-semibold">
                Método de liquidación
                <input
                  name="payoutMethod"
                  defaultValue={editingHotel.payoutMethod || ''}
                  placeholder="Yape o transferencia"
                  className="rounded border p-2"
                />
              </label>
              <label className="grid gap-1 text-sm font-semibold sm:col-span-2">
                Cuenta propietaria
                <input
                  name="ownerEmail"
                  type="email"
                  defaultValue={editingHotel.ownerEmail || ''}
                  placeholder="correo de una cuenta cliente existente"
                  className="rounded border p-2"
                />
              </label>
              <label className="grid gap-1 text-sm font-semibold">
                Cuenta o teléfono
                <input
                  name="payoutAccount"
                  defaultValue={editingHotel.payoutAccount || ''}
                  className="rounded border p-2"
                />
              </label>
            </div>
            <label className="mt-5 flex items-center gap-2 rounded bg-stone-50 p-3 text-sm font-semibold">
              <input
                type="checkbox"
                name="isActive"
                defaultChecked={editingHotel.isActive}
                className="h-5 w-5 accent-yellow-400"
              />
              Hotel activo y QR habilitado
            </label>
            {error && (
              <p className="mt-4 text-sm font-bold text-red-700">{error}</p>
            )}
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setEditingHotel(null)}
                className="px-4 py-2 font-bold"
              >
                Cancelar
              </button>
              <button
                disabled={saving}
                className="rounded bg-stone-950 px-4 py-2 font-bold text-white"
              >
                {saving ? 'Guardando...' : 'Guardar cambios'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
