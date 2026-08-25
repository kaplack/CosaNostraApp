import { useState } from 'react';
import { useLoaderData } from 'react-router-dom';
import { getAdminRestaurantSettings, updateAdminRestaurantSettings } from '../../services/apiRestaurantSettings';

export default function AdminSchedule() {
  const initial = useLoaderData();
  const [form, setForm] = useState(initial);
  const [status, setStatus] = useState('idle');
  const [message, setMessage] = useState('');

  async function submit(event) {
    event.preventDefault();
    setStatus('saving'); setMessage('');
    try {
      const saved = await updateAdminRestaurantSettings(form);
      setForm(saved); setStatus('saved'); setMessage('Horario guardado correctamente.');
    } catch (error) { setStatus('error'); setMessage(error.message); }
  }

  return <div className="p-4 sm:p-6 lg:p-10">
    <p className="text-sm text-blue-600">Configuracion</p>
    <h1 className="text-3xl font-semibold">Horario de atención</h1>
    <p className="mt-1 text-sm text-stone-500">Los pedidos inmediatos dentro de este horario siguen el flujo normal.</p>
    <form onSubmit={submit} className="mt-8 max-w-2xl rounded-xl border border-stone-200 bg-white p-6 shadow-sm">
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="space-y-2"><span className="text-sm font-semibold">Hora de apertura</span><input type="time" required value={form.openingTime} onChange={(e) => setForm({...form, openingTime:e.target.value})} className="input w-full" /></label>
        <label className="space-y-2"><span className="text-sm font-semibold">Hora de cierre</span><input type="time" required value={form.closingTime} onChange={(e) => setForm({...form, closingTime:e.target.value})} className="input w-full" /></label>
        <label className="space-y-2 sm:col-span-2"><span className="text-sm font-semibold">WhatsApp para solicitudes especiales</span><input type="tel" required value={form.whatsappPhone} onChange={(e) => setForm({...form, whatsappPhone:e.target.value})} className="input w-full" /><span className="block text-xs text-stone-500">Incluye el código de país, por ejemplo 51901686547.</span></label>
      </div>
      <div className="mt-6 rounded-md bg-amber-50 p-4 text-sm text-amber-900">Zona horaria: Lima. Fuera del horario se ofrecerá contactar por WhatsApp; la solicitud quedará sujeta a confirmación.</div>
      {message && <p className={`mt-4 text-sm font-semibold ${status === 'error' ? 'text-red-700' : 'text-green-700'}`}>{message}</p>}
      <button disabled={status === 'saving'} className="mt-6 rounded-full bg-yellow-400 px-6 py-3 text-sm font-bold disabled:opacity-50">{status === 'saving' ? 'Guardando...' : 'Guardar horario'}</button>
    </form>
  </div>;
}

export const loader = getAdminRestaurantSettings;
