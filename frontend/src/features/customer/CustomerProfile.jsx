import { useState } from 'react';
import { FiCamera, FiCheckCircle, FiMapPin, FiPhone, FiUser } from 'react-icons/fi';
import { Link, redirect, useLoaderData, useSearchParams } from 'react-router-dom';
import {
  getCurrentCustomer,
  updateCustomerProfile,
  uploadCustomerProfilePhoto,
} from '../../services/apiCustomerAuth';
import CustomerAddresses from './CustomerAddresses';

function CustomerProfile() {
  const initialCustomer = useLoaderData();
  const [searchParams] = useSearchParams();
  const activeSection = searchParams.get('section') === 'addresses' ? 'addresses' : 'profile';
  const [customer, setCustomer] = useState(initialCustomer);
  const [publicName, setPublicName] = useState(initialCustomer.publicName || '');
  const [status, setStatus] = useState('idle');
  const [message, setMessage] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();
    try {
      setStatus('saving');
      setMessage('');
      const updated = await updateCustomerProfile({ publicName });
      setCustomer(updated);
      setPublicName(updated.publicName || '');
      setStatus('success');
      setMessage('Tu nombre público quedó actualizado.');
    } catch (err) {
      setStatus('error');
      setMessage(err.message);
    }
  }

  async function handlePhoto(file) {
    if (!file) return;
    try {
      setStatus('saving-photo');
      setMessage('');
      const updated = await uploadCustomerProfilePhoto(file);
      setCustomer(updated);
      setStatus('success');
      setMessage('Foto enviada para revisión.');
    } catch (err) {
      setStatus('error');
      setMessage(err.message);
    }
  }

  return (
    <div className="cn-paper min-h-full px-4 py-8">
      <div className="mx-auto max-w-3xl">
        <Link to="/account/orders" className="text-xs font-black uppercase text-[#1779a8] underline">← Mi cuenta</Link>
        <div className="mt-3">
          <p className="text-xs font-black uppercase tracking-[0.18em] text-[#d7261e]">Identidad del pizzaiolo</p>
          <h1 className="cn-display mt-1 text-5xl uppercase italic leading-none">Mi perfil</h1>
          <p className="mt-2 max-w-2xl text-sm font-semibold text-stone-500">Tu nombre privado se usa en tus pedidos. Tu nombre público identifica tus pizzas y comentarios en la comunidad.</p>
        </div>

        <nav className="mt-6 grid grid-cols-2 border-[3px] border-stone-950 bg-white" aria-label="Secciones de mi cuenta">
          <Link to="/account/profile" className={`flex items-center justify-center gap-2 px-3 py-3 text-xs font-black uppercase ${activeSection === 'profile' ? 'bg-stone-950 text-[#f9bd16]' : 'hover:bg-yellow-50'}`}><FiUser /> Perfil</Link>
          <Link to="/account/profile?section=addresses" className={`flex items-center justify-center gap-2 border-l-[3px] border-stone-950 px-3 py-3 text-xs font-black uppercase ${activeSection === 'addresses' ? 'bg-stone-950 text-[#f9bd16]' : 'hover:bg-yellow-50'}`}><FiMapPin /> Direcciones</Link>
        </nav>

        {activeSection === 'profile' ? <form onSubmit={handleSubmit} className="mt-7 border-[3px] border-stone-950 bg-[#fff8e8] p-5 shadow-[6px_6px_0_#111312] sm:p-7">
          <div className="mb-6 flex items-center gap-4 border-b-2 border-stone-300 pb-6">
            {customer.profilePhotoUrl ? <img src={customer.profilePhotoUrl} alt="" className="h-20 w-20 rounded-full border-[3px] border-stone-950 object-cover" /> : <span className="grid h-20 w-20 place-items-center rounded-full border-[3px] border-stone-950 bg-[#1779a8] text-xl font-black text-white">{(customer.publicName || customer.name).slice(0, 2).toUpperCase()}</span>}
            <div><label className="inline-flex cursor-pointer items-center gap-2 border-[3px] border-stone-950 bg-[#f9bd16] px-3 py-2 text-xs font-black uppercase shadow-[3px_3px_0_#111312]"><FiCamera /> {status === 'saving-photo' ? 'Subiendo...' : 'Cambiar foto'}<input type="file" accept="image/jpeg,image/png,image/webp" disabled={status === 'saving-photo'} onChange={(event) => handlePhoto(event.target.files?.[0])} className="sr-only" /></label><p className="mt-2 text-[10px] font-bold text-stone-500">{customer.profilePhotoStatus === 'pending' ? 'Pendiente de aprobación' : customer.profilePhotoStatus === 'rejected' ? 'Foto rechazada' : customer.profilePhotoStatus === 'approved' ? 'Foto pública aprobada' : 'JPG, PNG o WebP'}</p></div>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <label className="block text-xs font-black uppercase">
              Nombre de la cuenta
              <input value={customer.name} readOnly className="mt-2 w-full border-2 border-stone-300 bg-stone-100 px-3 py-3 text-sm font-semibold normal-case text-stone-500" />
            </label>
            <label className="block text-xs font-black uppercase">
              Email
              <input value={customer.email} readOnly className="mt-2 w-full border-2 border-stone-300 bg-stone-100 px-3 py-3 text-sm font-semibold normal-case text-stone-500" />
            </label>
            <label className="block text-xs font-black uppercase">
              WhatsApp
              <div className="relative mt-2">
                <FiPhone className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" aria-hidden="true" />
                <input value={customer.phone || 'No registrado'} readOnly className="w-full border-2 border-stone-300 bg-stone-100 py-3 pl-10 pr-3 text-sm font-semibold normal-case text-stone-500" />
              </div>
            </label>
          </div>

          <label className="mt-6 block text-xs font-black uppercase">
            Nombre público
            <div className="relative mt-2">
              <FiUser className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-stone-500" />
              <input
                value={publicName}
                onChange={(event) => setPublicName(event.target.value)}
                minLength="2"
                maxLength="40"
                required
                placeholder="Ej. Alan Pizza"
                className="w-full border-[3px] border-stone-950 bg-white py-3 pl-10 pr-3 text-sm font-semibold normal-case shadow-[3px_3px_0_#111312] focus:outline-none focus:ring-2 focus:ring-[#f9bd16]"
              />
            </div>
            <span className="mt-2 block text-[10px] font-semibold normal-case text-stone-500">Será visible en la comunidad. Puedes usar espacios y entre 2 y 40 caracteres.</span>
          </label>

          {message && (
            <p role={status === 'error' ? 'alert' : 'status'} className={`mt-5 flex items-center gap-2 border-2 p-3 text-xs font-bold ${status === 'error' ? 'border-red-700 bg-red-100 text-red-700' : 'border-green-700 bg-green-100 text-green-800'}`}>
              {status === 'success' && <FiCheckCircle />} {message}
            </p>
          )}

          <button disabled={status === 'saving'} type="submit" className="mt-6 border-[3px] border-stone-950 bg-[#f9bd16] px-5 py-3 text-xs font-black uppercase shadow-[3px_3px_0_#111312] disabled:opacity-50">
            {status === 'saving' ? 'Guardando...' : 'Guardar perfil'}
          </button>
        </form> : <section className="mt-7 border-[3px] border-stone-950 bg-[#fff8e8] p-5 shadow-[6px_6px_0_#111312] sm:p-7"><div className="mb-6"><p className="text-xs font-black uppercase tracking-[0.18em] text-[#d7261e]">Entrega</p><h2 className="cn-display mt-1 text-4xl uppercase italic">Mis direcciones</h2><p className="mt-2 text-sm font-semibold text-stone-500">Guarda varias direcciones y elige una al ordenar.</p></div><CustomerAddresses embedded /></section>}
      </div>
    </div>
  );
}

export async function loader() {
  try {
    const customer = await getCurrentCustomer();
    if (!customer) return redirect('/login');
    return customer;
  } catch {
    return redirect('/login');
  }
}

export default CustomerProfile;
