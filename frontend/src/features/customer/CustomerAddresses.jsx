import { useEffect, useState } from 'react';
import { FiCrosshair, FiEdit2, FiExternalLink, FiMapPin, FiPlus, FiStar, FiTrash2, FiX } from 'react-icons/fi';
import { redirect } from 'react-router-dom';
import {
  createMyAddress,
  deleteMyAddress,
  getMyAddresses,
  updateMyAddress,
} from '../../services/apiCustomerAddresses';
import { getCurrentCustomer } from '../../services/apiCustomerAuth';
import { getAddress } from '../../services/apiGeocoding';

const emptyForm = {
  label: '',
  address: '',
  position: '',
  isDefault: false,
};

function addressToForm(address) {
  return {
    label: address.label,
    address: address.address,
    position: address.position || '',
    isDefault: address.isDefault,
  };
}

function AddressModal({ address, status, error, onSave, onClose }) {
  const [form, setForm] = useState(address ? addressToForm(address) : emptyForm);
  const [locationStatus, setLocationStatus] = useState('idle');
  const [locationError, setLocationError] = useState('');

  function handleChange(event) {
    const { name, value, type, checked } = event.target;
    setForm((current) => ({
      ...current,
      [name]: type === 'checkbox' ? checked : value,
    }));
  }

  function requestPosition() {
    return new Promise((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(resolve, reject, {
        enableHighAccuracy: true,
        timeout: 12000,
        maximumAge: 60000,
      });
    });
  }

  async function useCurrentLocation() {
    if (!navigator.geolocation) {
      setLocationError('Este navegador no permite obtener tu ubicación.');
      return;
    }

    try {
      setLocationStatus('loading');
      setLocationError('');
      const { coords } = await requestPosition();
      const latitude = Number(coords.latitude.toFixed(6));
      const longitude = Number(coords.longitude.toFixed(6));
      const mapUrl = `https://www.google.com/maps?q=${latitude},${longitude}`;

      let suggestedAddress = '';
      try {
        const location = await getAddress({ latitude, longitude });
        suggestedAddress = [
          location.locality || location.city,
          location.principalSubdivision,
          location.postcode,
          location.countryName,
        ].filter(Boolean).filter((value, index, values) => values.indexOf(value) === index).join(', ');
      } catch {
        // The coordinates are still useful when reverse geocoding is unavailable.
      }

      setForm((current) => ({
        ...current,
        position: mapUrl,
        address: suggestedAddress || current.address,
      }));
      setLocationStatus('success');
    } catch (locationFailure) {
      const messages = {
        1: 'Necesitamos permiso para usar tu ubicación.',
        2: 'No pudimos detectar tu ubicación. Revisa la señal e inténtalo otra vez.',
        3: 'La ubicación tardó demasiado. Inténtalo nuevamente.',
      };
      setLocationError(messages[locationFailure.code] || 'No pudimos obtener tu ubicación.');
      setLocationStatus('idle');
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end bg-stone-950/75 sm:items-center sm:justify-center sm:p-6" role="dialog" aria-modal="true" aria-label={address ? 'Editar dirección' : 'Nueva dirección'}>
      <div className="flex max-h-[90vh] w-full max-w-xl flex-col border-[3px] border-stone-950 bg-[#fff8e8] shadow-[8px_8px_0_#d7261e]">
        <header className="flex items-center justify-between gap-4 border-b-[3px] border-stone-950 bg-[#f9bd16] px-4 py-3">
          <div><p className="text-[9px] font-black uppercase tracking-[0.18em]">Entrega</p><h2 className="cn-display text-3xl uppercase italic leading-none">{address ? 'Editar dirección' : 'Nueva dirección'}</h2></div>
          <button type="button" onClick={onClose} className="grid h-10 w-10 place-items-center border-2 border-stone-950 bg-white text-xl" aria-label="Cerrar"><FiX /></button>
        </header>

        <form onSubmit={(event) => { event.preventDefault(); onSave(form); }} className="overflow-y-auto p-4 sm:p-5">
          <button type="button" onClick={useCurrentLocation} disabled={locationStatus === 'loading'} className="mb-4 inline-flex w-full items-center justify-center gap-2 border-[3px] border-stone-950 bg-[#1779a8] px-4 py-3 text-xs font-black uppercase text-white shadow-[3px_3px_0_#111312] transition hover:-translate-y-0.5 disabled:cursor-wait disabled:opacity-60">
            <FiCrosshair className={locationStatus === 'loading' ? 'animate-spin' : ''} />
            {locationStatus === 'loading' ? 'Ubicando...' : locationStatus === 'success' ? 'Ubicación obtenida' : 'Usar mi ubicación'}
          </button>
          {locationError && <p role="alert" className="mb-4 border-2 border-red-700 bg-red-100 p-3 text-xs font-bold text-red-700">{locationError}</p>}
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-xs font-black uppercase">
              Nombre
              <input name="label" value={form.label} onChange={handleChange} placeholder="Casa, trabajo, etc." required className="mt-2 w-full border-2 border-stone-950 bg-white px-3 py-3 text-sm font-semibold normal-case" />
            </label>
            <label className="text-xs font-black uppercase">
              Link de mapa
              <input name="position" value={form.position} onChange={handleChange} type="url" placeholder="https://maps.google.com/..." className="mt-2 w-full border-2 border-stone-950 bg-white px-3 py-3 text-sm font-semibold normal-case" />
            </label>
          </div>
          <label className="mt-4 block text-xs font-black uppercase">
            Dirección
            <input name="address" value={form.address} onChange={handleChange} required className="mt-2 w-full border-2 border-stone-950 bg-white px-3 py-3 text-sm font-semibold normal-case" />
          </label>
          <label className="mt-4 flex items-center gap-2 text-xs font-bold">
            <input type="checkbox" name="isDefault" checked={form.isDefault} onChange={handleChange} className="h-5 w-5 accent-[#f9bd16]" />
            Usar como dirección predeterminada
          </label>
          {error && <p role="alert" className="mt-4 border-2 border-red-700 bg-red-100 p-3 text-xs font-bold text-red-700">{error}</p>}
          <button disabled={status === 'saving'} type="submit" className="mt-5 border-[3px] border-stone-950 bg-[#f9bd16] px-4 py-3 text-xs font-black uppercase shadow-[3px_3px_0_#111312] disabled:opacity-50">{status === 'saving' ? 'Guardando...' : address ? 'Guardar cambios' : 'Guardar dirección'}</button>
        </form>
      </div>
    </div>
  );
}

function DeleteAddressModal({ address, status, onConfirm, onClose }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end bg-stone-950/75 sm:items-center sm:justify-center sm:p-6" role="dialog" aria-modal="true" aria-label="Eliminar dirección">
      <div className="w-full max-w-md border-[3px] border-stone-950 bg-[#fff8e8] p-5 shadow-[8px_8px_0_#d7261e]">
        <h2 className="cn-display text-3xl uppercase italic">Eliminar dirección</h2>
        <p className="mt-3 text-sm font-semibold">¿Quieres eliminar <strong>{address.label}</strong>?</p>
        <div className="mt-5 flex gap-3">
          <button type="button" disabled={status === 'saving'} onClick={onConfirm} className="border-[3px] border-stone-950 bg-[#d7261e] px-4 py-3 text-xs font-black uppercase text-white disabled:opacity-50">Eliminar</button>
          <button type="button" onClick={onClose} className="border-2 border-stone-950 bg-white px-4 py-3 text-xs font-black uppercase">Cancelar</button>
        </div>
      </div>
    </div>
  );
}

function CustomerAddresses({ embedded = false }) {
  const [addresses, setAddresses] = useState([]);
  const [activeModal, setActiveModal] = useState(null);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');

  useEffect(function () {
    loadAddresses();
  }, []);

  async function loadAddresses() {
    try {
      setStatus('loading');
      setError('');
      setAddresses(await getMyAddresses());
      setStatus('idle');
    } catch (err) {
      setError(err.message);
      setStatus('error');
    }
  }

  async function saveAddress(form) {
    try {
      setStatus('saving');
      setError('');
      if (activeModal.address) await updateMyAddress(activeModal.address.id, form);
      else await createMyAddress(form);
      setActiveModal(null);
      await loadAddresses();
    } catch (err) {
      setError(err.message);
      setStatus('idle');
    }
  }

  async function markDefault(address) {
    try {
      setStatus('saving');
      setError('');
      await updateMyAddress(address.id, { isDefault: true });
      await loadAddresses();
    } catch (err) {
      setError(err.message);
      setStatus('idle');
    }
  }

  async function removeAddress(address) {
    try {
      setStatus('saving');
      await deleteMyAddress(address.id);
      setActiveModal(null);
      await loadAddresses();
    } catch (err) {
      setError(err.message);
      setStatus('idle');
    }
  }

  return (
    <div className={embedded ? '' : 'px-4 py-8'}>
      <div className="flex items-center justify-between gap-4">
        <p className="text-xs font-semibold text-stone-500">{addresses.length} {addresses.length === 1 ? 'dirección guardada' : 'direcciones guardadas'}</p>
        <button type="button" onClick={() => { setError(''); setActiveModal({ type: 'form', address: null }); }} className="inline-flex items-center gap-1 border-[3px] border-stone-950 bg-[#f9bd16] px-3 py-2 text-xs font-black uppercase shadow-[3px_3px_0_#111312] sm:gap-2" aria-label="Nueva dirección"><FiPlus /><span className="sm:hidden">Nueva</span><span className="hidden sm:inline">Nueva dirección</span></button>
      </div>

      {error && !activeModal && <p className="mt-4 border-2 border-red-700 bg-red-100 p-3 text-xs font-bold text-red-700">{error}</p>}

      {status === 'loading' ? (
        <p className="mt-5 text-sm font-semibold text-stone-500">Cargando direcciones...</p>
      ) : addresses.length === 0 ? (
        <div className="mt-5 border-2 border-dashed border-stone-400 bg-white p-5 text-center"><FiMapPin className="mx-auto text-3xl text-stone-400" /><p className="mt-2 text-sm font-semibold text-stone-500">Todavía no tienes direcciones guardadas.</p></div>
      ) : (
        <div className="mt-5 grid gap-4">
          {addresses.map((address) => (
            <article key={address.id} className="grid gap-4 border-[3px] border-stone-950 bg-white p-4 shadow-[4px_4px_0_#111312] sm:grid-cols-[1fr_auto] sm:items-center">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2"><h3 className="cn-display text-2xl uppercase leading-none">{address.label}</h3>{address.isDefault && <span className="border-2 border-stone-950 bg-green-500 px-2 py-1 text-[8px] font-black uppercase text-white">Predeterminada</span>}</div>
                <p className="mt-2 flex items-start gap-2 text-sm font-semibold text-stone-600"><FiMapPin className="mt-0.5 shrink-0" /> {address.address}</p>
                {address.position && <a href={address.position} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-[10px] font-black uppercase text-[#1779a8] underline">Abrir mapa <FiExternalLink /></a>}
              </div>
              <div className="flex items-center gap-1 border-t-2 border-stone-300 pt-3 sm:border-l-2 sm:border-t-0 sm:pl-4 sm:pt-0">
                <button type="button" onClick={() => { setError(''); setActiveModal({ type: 'form', address }); }} title="Editar dirección" aria-label={`Editar ${address.label}`} className="saved-pizza-action bg-white"><FiEdit2 /></button>
                {!address.isDefault && <button type="button" disabled={status === 'saving'} onClick={() => markDefault(address)} title="Usar como predeterminada" aria-label={`Usar ${address.label} como predeterminada`} className="saved-pizza-action bg-[#f9bd16] disabled:opacity-50"><FiStar /></button>}
                <button type="button" onClick={() => setActiveModal({ type: 'delete', address })} title="Eliminar dirección" aria-label={`Eliminar ${address.label}`} className="saved-pizza-action bg-white text-[#d7261e]"><FiTrash2 /></button>
              </div>
            </article>
          ))}
        </div>
      )}

      {activeModal?.type === 'form' && <AddressModal address={activeModal.address} status={status} error={error} onSave={saveAddress} onClose={() => { setError(''); setActiveModal(null); }} />}
      {activeModal?.type === 'delete' && <DeleteAddressModal address={activeModal.address} status={status} onConfirm={() => removeAddress(activeModal.address)} onClose={() => setActiveModal(null)} />}
    </div>
  );
}

export async function loader() {
  try {
    const user = await getCurrentCustomer();
    if (!user) return redirect('/login');
    return null;
  } catch {
    return redirect('/login');
  }
}

export default CustomerAddresses;
