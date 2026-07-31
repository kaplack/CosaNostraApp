import { useEffect, useState } from 'react';
import { Link, redirect } from 'react-router-dom';
import { FiEdit2, FiEye, FiEyeOff, FiPlus, FiX } from 'react-icons/fi';
import {
  getAdminPaymentSettings,
  updateAdminPaymentSetting,
  uploadAdminPaymentQr,
} from '../../services/apiPaymentSettings';
import { clearSession, getCurrentAdmin } from '../../services/apiAuth';

function settingToForm(setting) {
  return {
    displayName: setting.displayName || '',
    phone: setting.phone || '',
    accountHolder: setting.accountHolder || '',
    isActive: setting.isActive,
  };
}

function getPaymentSettingIssues(setting) {
  const issues = [];

  if (!setting.accountHolder?.trim()) issues.push('Agrega el titular.');
  if (!setting.phone?.trim() && !setting.qrImageKey) {
    issues.push('Agrega un numero o un QR.');
  }

  return issues;
}

function formatPaymentPhone(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  return digits.length === 9 ? `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}` : phone || 'Sin número';
}

function PaymentIconAction({ label, onClick, children, tone = 'neutral' }) {
  const tones = { neutral: 'border-stone-200 text-stone-600 hover:bg-stone-100', blue: 'border-blue-200 text-blue-700 hover:bg-blue-50', green: 'border-green-200 text-green-700 hover:bg-green-50' };
  return <span className="group relative inline-flex"><button type="button" onClick={onClick} aria-label={label} className={`grid h-10 w-10 place-items-center rounded-full border text-lg focus:outline-none focus:ring-2 focus:ring-stone-950 focus:ring-offset-2 ${tones[tone]}`}>{children}</button><span role="tooltip" className="pointer-events-none absolute bottom-full right-0 z-20 mb-2 whitespace-nowrap rounded bg-stone-950 px-2 py-1 text-xs font-semibold text-white opacity-0 shadow-lg group-hover:opacity-100 group-focus-within:opacity-100">{label}</span></span>;
}

function AdminPayments() {
  const [settings, setSettings] = useState([]);
  const [forms, setForms] = useState({});
  const [qrFiles, setQrFiles] = useState({});
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [editingSetting, setEditingSetting] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [qrPreview, setQrPreview] = useState(null);

  useEffect(function () {
    loadSettings();
  }, []);

  async function loadSettings() {
    try {
      setStatus('loading');
      setError('');
      const data = await getAdminPaymentSettings();
      setSettings(data);
      setForms(
        data.reduce(
          (nextForms, setting) => ({
            ...nextForms,
            [setting.method]: settingToForm(setting),
          }),
          {},
        ),
      );
      setStatus('idle');
    } catch (err) {
      setError(err.message);
      setStatus('error');
    }
  }

  function handleChange(method, e) {
    const { name, value, type, checked } = e.target;
    setForms((current) => ({
      ...current,
      [method]: {
        ...current[method],
        [name]: type === 'checkbox' ? checked : value,
      },
    }));
  }

  function startEdit(setting) {
    setEditingSetting(setting);
    setQrFiles((current) => ({ ...current, [setting.method]: null }));
    setError('');
    setIsModalOpen(true);
  }

  function closeModal() {
    setEditingSetting(null);
    setIsModalOpen(false);
    setError('');
  }

  async function handleSubmit(setting, e) {
    e.preventDefault();

    try {
      setStatus('saving');
      setError('');
      await updateAdminPaymentSetting(setting.method, forms[setting.method]);

      if (qrFiles[setting.method]) {
        await uploadAdminPaymentQr(setting.method, qrFiles[setting.method]);
      }

      setQrFiles((current) => ({ ...current, [setting.method]: null }));
      await loadSettings();
      closeModal();
    } catch (err) {
      setError(err.message);
      setStatus('idle');
    }
  }

  async function toggleActive(setting) {
    if (setting.isActive && !window.confirm(`¿Desactivar ${setting.displayName}? Desaparecera del checkout.`)) return;
    try {
      setError('');
      await updateAdminPaymentSetting(setting.method, { isActive: !setting.isActive });
      await loadSettings();
    } catch (err) { setError(err.message); }
  }

  useEffect(function () {
    if (!isModalOpen) return undefined;
    function handleEscape(event) { if (event.key === 'Escape') closeModal(); }
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [isModalOpen]);

  return (
    <div className="px-4 py-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div><Link to="/admin" className="text-sm text-blue-500 hover:underline">&larr; Dashboard</Link><h1 className="mt-2 text-2xl font-semibold">Métodos de pago</h1><p className="text-sm text-stone-500">Configura las opciones digitales que verá el cliente en checkout.</p></div>
        <button type="button" disabled title="Yape y Plin son los métodos digitales soportados actualmente" className="inline-flex cursor-not-allowed items-center gap-2 rounded-full bg-stone-200 px-4 py-3 text-sm font-bold text-stone-500"><FiPlus /> Nuevo método</button>
      </div>

      {error && (
        <p className="mb-4 rounded-md bg-red-100 p-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {status === 'loading' ? (
        <p className="text-sm text-stone-500">Cargando medios de pago...</p>
      ) : (
        <>
          <div className="space-y-3 md:hidden">{settings.map((setting) => { const issues=getPaymentSettingIssues(setting); return <article key={setting.method} className="rounded-md border border-stone-200 bg-white p-4 shadow-sm"><div className="flex items-start justify-between gap-3"><div><h2 className="text-lg font-semibold">{setting.displayName}</h2><p className="text-xs uppercase text-stone-400">{setting.method}</p></div><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${setting.isActive ? 'bg-green-100 text-green-800' : 'bg-stone-200 text-stone-600'}`}>{setting.isActive ? 'Activo' : 'Inactivo'}</span></div><div className="mt-4 flex gap-3">{setting.qrImageUrl ? <button type="button" onClick={() => setQrPreview(setting)}><img src={setting.qrImageUrl} alt={`QR de ${setting.displayName}`} className="h-20 w-20 rounded-md border object-cover" /></button> : <div className="grid h-20 w-20 place-items-center rounded-md bg-stone-100 text-xs text-stone-400">Sin QR</div>}<div className="min-w-0 text-sm"><p><span className="text-stone-400">Número</span><br /><strong>{formatPaymentPhone(setting.phone)}</strong></p><p className="mt-2 truncate"><span className="text-stone-400">Titular</span><br /><strong>{setting.accountHolder || 'Sin titular'}</strong></p></div></div><p className={`my-3 rounded-md px-3 py-2 text-xs font-semibold ${issues.length ? 'bg-amber-100 text-amber-800' : 'bg-green-50 text-green-700'}`}>{issues.length ? `Configuración incompleta: ${issues.join(' ')}` : 'Configuración completa'}</p><div className="grid grid-cols-2 gap-2 border-t pt-3"><button type="button" onClick={() => startEdit(setting)} className="inline-flex items-center justify-center gap-2 rounded-md bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700"><FiEdit2 /> Editar</button><button type="button" onClick={() => toggleActive(setting)} className="inline-flex items-center justify-center gap-2 rounded-md bg-stone-100 px-3 py-2 text-xs font-semibold text-stone-700">{setting.isActive ? <FiEyeOff /> : <FiEye />}{setting.isActive ? 'Desactivar' : 'Activar'}</button></div></article>; })}</div>

          <div className="hidden overflow-x-auto md:block"><table className="w-full min-w-[780px] border-collapse text-sm"><thead><tr className="border-b text-left"><th className="py-3 pr-4">Método</th><th className="py-3 pr-4">Número</th><th className="py-3 pr-4">Titular</th><th className="py-3 pr-4">QR</th><th className="py-3 pr-4">Estado</th><th className="py-3 pr-4">Configuración</th><th className="py-3 text-right">Acciones</th></tr></thead><tbody>{settings.map((setting) => { const issues=getPaymentSettingIssues(setting); return <tr key={setting.method} className="border-b hover:bg-stone-50"><td className="py-4 pr-4"><p className="font-semibold">{setting.displayName}</p><p className="text-xs uppercase text-stone-400">{setting.method}</p></td><td className="py-4 pr-4">{formatPaymentPhone(setting.phone)}</td><td className="py-4 pr-4">{setting.accountHolder || 'Sin titular'}</td><td className="py-4 pr-4">{setting.qrImageUrl ? <button type="button" onClick={() => setQrPreview(setting)} aria-label={`Ver QR de ${setting.displayName}`}><img src={setting.qrImageUrl} alt="" className="h-12 w-12 rounded border object-cover" /></button> : <span className="text-xs text-stone-400">Sin QR</span>}</td><td className="py-4 pr-4"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${setting.isActive ? 'bg-green-100 text-green-800' : 'bg-stone-200 text-stone-600'}`}>{setting.isActive ? 'Activo' : 'Inactivo'}</span></td><td className="py-4 pr-4"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${issues.length ? 'bg-amber-100 text-amber-800' : 'bg-blue-50 text-blue-700'}`}>{issues.length ? 'Incompleta' : 'Completa'}</span></td><td className="py-4"><div className="flex justify-end gap-2"><PaymentIconAction label={`Editar ${setting.displayName}`} onClick={() => startEdit(setting)} tone="blue"><FiEdit2 /></PaymentIconAction><PaymentIconAction label={setting.isActive ? `Desactivar ${setting.displayName}` : `Activar ${setting.displayName}`} onClick={() => toggleActive(setting)} tone={setting.isActive ? 'neutral' : 'green'}>{setting.isActive ? <FiEyeOff /> : <FiEye />}</PaymentIconAction></div></td></tr>; })}</tbody></table></div>
        </>
      )}

      {isModalOpen && editingSetting && (() => { const form=forms[editingSetting.method] || settingToForm(editingSetting); const issues=getPaymentSettingIssues({...editingSetting,...form}); return <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-labelledby="payment-modal-title" onClick={closeModal}><form onSubmit={(event) => handleSubmit(editingSetting,event)} onClick={(event) => event.stopPropagation()} className="max-h-[95vh] w-full overflow-y-auto rounded-t-2xl bg-white p-5 shadow-2xl sm:max-w-xl sm:rounded-xl sm:p-6"><div className="mb-5 flex items-start justify-between gap-4 border-b pb-4"><div><h2 id="payment-modal-title" className="text-xl font-semibold">Editar {editingSetting.displayName}</h2><p className="text-sm text-stone-500">Actualiza los datos mostrados durante el checkout.</p></div><button type="button" onClick={closeModal} aria-label="Cerrar formulario" className="grid h-10 w-10 place-items-center rounded-full border border-stone-200"><FiX /></button></div><div className="grid gap-4 sm:grid-cols-2"><label className="space-y-1"><span className="text-sm font-medium">Nombre visible</span><input name="displayName" value={form.displayName} onChange={(event) => handleChange(editingSetting.method,event)} required className="input w-full" /></label><label className="space-y-1"><span className="text-sm font-medium">Número</span><input name="phone" inputMode="numeric" value={form.phone} onChange={(event) => handleChange(editingSetting.method,event)} pattern="[0-9 ]{9,11}" className="input w-full" /></label><label className="space-y-1 sm:col-span-2"><span className="text-sm font-medium">Titular</span><input name="accountHolder" value={form.accountHolder} onChange={(event) => handleChange(editingSetting.method,event)} className="input w-full" /></label></div><div className="mt-5 grid gap-4 sm:grid-cols-[130px_1fr]"><div>{editingSetting.qrImageUrl ? <img src={editingSetting.qrImageUrl} alt={`QR de ${editingSetting.displayName}`} className="h-32 w-32 rounded-md border object-cover" /> : <div className="grid h-32 w-32 place-items-center rounded-md bg-stone-100 text-xs text-stone-400">Sin QR</div>}</div><div><span className="text-sm font-medium">QR de pago</span><input id="payment-qr-file" type="file" accept="image/png,image/jpeg,image/webp" onChange={(event) => setQrFiles((current) => ({...current,[editingSetting.method]:event.target.files?.[0] || null}))} className="sr-only" /><div className="mt-2 flex min-w-0 items-center gap-3"><label htmlFor="payment-qr-file" className="shrink-0 cursor-pointer rounded-full bg-yellow-400 px-3 py-2 text-xs font-semibold">Elegir imagen</label><span className="min-w-0 truncate text-xs text-stone-500">{qrFiles[editingSetting.method]?.name || 'Ningún archivo seleccionado'}</span></div></div></div><label className="mt-5 flex items-center gap-2 rounded-md bg-stone-50 p-3 text-sm"><input type="checkbox" name="isActive" checked={form.isActive} onChange={(event) => handleChange(editingSetting.method,event)} className="h-5 w-5 accent-yellow-400" /> Activo en checkout</label>{issues.length > 0 && <p className="mt-4 rounded-md bg-amber-100 p-3 text-xs font-semibold text-amber-800">Configuración incompleta: {issues.join(' ')}</p>}{error && <p className="mt-4 rounded-md bg-red-100 p-3 text-sm text-red-700">{error}</p>}<div className="mt-6 flex justify-end gap-3 border-t pt-4"><button type="button" onClick={closeModal} className="rounded-full border border-stone-300 px-4 py-2 text-sm font-semibold">Cancelar</button><button disabled={status==='saving'} className="rounded-full bg-yellow-400 px-5 py-2 text-sm font-bold disabled:opacity-50">{status==='saving' ? 'Guardando...' : 'Guardar cambios'}</button></div></form></div>; })()}

      {qrPreview && <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-4" role="dialog" aria-modal="true" aria-label={`QR de ${qrPreview.displayName}`} onClick={() => setQrPreview(null)}><div className="rounded-xl bg-white p-4" onClick={(event) => event.stopPropagation()}><div className="mb-3 flex items-center justify-between gap-4"><h2 className="font-semibold">QR de {qrPreview.displayName}</h2><button type="button" onClick={() => setQrPreview(null)} aria-label="Cerrar QR" className="grid h-9 w-9 place-items-center rounded-full border"><FiX /></button></div><img src={qrPreview.qrImageUrl} alt={`QR de ${qrPreview.displayName}`} className="max-h-[75vh] max-w-full object-contain" /></div></div>}
    </div>
  );
}

export async function loader() {
  try {
    const user = await getCurrentAdmin();
    if (!user) return redirect('/admin/login');

    return null;
  } catch {
    clearSession();
    return redirect('/admin/login');
  }
}

export default AdminPayments;
