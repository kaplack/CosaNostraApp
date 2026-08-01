import { useEffect, useState } from 'react';
import { FiEdit2, FiEye, FiEyeOff, FiPlus, FiX } from 'react-icons/fi';
import { redirect } from 'react-router-dom';
import { archiveAdminMenuCategory, createAdminMenuCategory, getAdminMenuCategories, updateAdminMenuCategory } from '../../services/apiAdminPizzas';
import { clearSession, getCurrentAdmin } from '../../services/apiAuth';

const emptyForm = { name: '', slug: '', displayOrder: '0', productType: 'pizza', isActive: true };
const typeLabels = { pizza: 'Pizza', beverage: 'Bebida', other: 'Otro producto' };

function AdminMenuCategories() {
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState(null);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [isOpen, setIsOpen] = useState(false);

  async function loadCategories() {
    try {
      setStatus('loading');
      setCategories(await getAdminMenuCategories());
      setStatus('idle');
    } catch (err) { setError(err.message); setStatus('error'); }
  }

  useEffect(() => { loadCategories(); }, []);

  function openCreate() {
    const nextOrder = categories.reduce((max, item) => Math.max(max, item.displayOrder), 0) + 1;
    setEditing(null); setForm({ ...emptyForm, displayOrder: String(nextOrder) }); setError(''); setIsOpen(true);
  }

  function openEdit(category) {
    setEditing(category);
    setForm({ name: category.name, slug: category.slug, displayOrder: String(category.displayOrder), productType: category.productType, isActive: category.isActive });
    setError(''); setIsOpen(true);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    try {
      setStatus('saving'); setError('');
      const payload = { ...form, displayOrder: Number(form.displayOrder) };
      if (editing) await updateAdminMenuCategory(editing.id, payload);
      else await createAdminMenuCategory(payload);
      setIsOpen(false); setForm(emptyForm); await loadCategories();
    } catch (err) { setError(err.message); setStatus('idle'); }
  }

  async function toggleCategory(category) {
    try {
      setError('');
      if (category.isActive) await archiveAdminMenuCategory(category.id);
      else await updateAdminMenuCategory(category.id, { isActive: true });
      await loadCategories();
    } catch (err) { setError(err.message); }
  }

  return (
    <div className="px-4 py-8">
      <div className="mb-6 flex items-end justify-between gap-4">
        <div><p className="text-sm text-blue-500">Administración de carta</p><h1 className="mt-2 text-2xl font-semibold">Categorías</h1><p className="text-sm text-stone-500">Define cómo se agrupan y comportan los productos.</p></div>
        <button type="button" onClick={openCreate} className="inline-flex items-center gap-2 rounded-full bg-yellow-400 px-4 py-3 text-sm font-bold"><FiPlus /> Nueva categoría</button>
      </div>
      {error && !isOpen && <p className="mb-4 rounded-md bg-red-100 p-3 text-sm text-red-700">{error}</p>}
      {status === 'loading' ? <p className="text-sm text-stone-500">Cargando categorías...</p> : (
        <div className="overflow-x-auto rounded-lg border border-stone-200 bg-white">
          <table className="w-full min-w-[650px] text-left text-sm">
            <thead className="border-b bg-stone-50"><tr><th className="p-4">Orden</th><th className="p-4">Categoría</th><th className="p-4">Tipo</th><th className="p-4">Estado</th><th className="p-4 text-right">Acciones</th></tr></thead>
            <tbody>{categories.map((category) => <tr key={category.id} className="border-b last:border-0"><td className="p-4 font-bold">{category.displayOrder}</td><td className="p-4"><p className="font-semibold">{category.name}</p><p className="text-xs text-stone-400">/{category.slug}</p></td><td className="p-4"><span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">{typeLabels[category.productType] || category.productType}</span></td><td className="p-4">{category.isActive ? 'Visible' : 'Oculta'}</td><td className="p-4"><div className="flex justify-end gap-2"><button type="button" onClick={() => openEdit(category)} aria-label={`Editar ${category.name}`} className="grid h-10 w-10 place-items-center rounded-full border text-blue-700"><FiEdit2 /></button><button type="button" onClick={() => toggleCategory(category)} aria-label={category.isActive ? `Ocultar ${category.name}` : `Mostrar ${category.name}`} className="grid h-10 w-10 place-items-center rounded-full border text-stone-700">{category.isActive ? <FiEyeOff /> : <FiEye />}</button></div></td></tr>)}</tbody>
          </table>
        </div>
      )}
      {isOpen && <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 sm:items-center sm:p-4" onClick={() => setIsOpen(false)}><form onSubmit={handleSubmit} onClick={(event) => event.stopPropagation()} className="w-full rounded-t-2xl bg-white p-5 sm:max-w-lg sm:rounded-xl"><div className="mb-5 flex justify-between border-b pb-4"><div><h2 className="text-xl font-semibold">{editing ? 'Editar categoría' : 'Nueva categoría'}</h2><p className="text-sm text-stone-500">El tipo controla la información y precios de sus productos.</p></div><button type="button" onClick={() => setIsOpen(false)} className="grid h-10 w-10 place-items-center rounded-full border"><FiX /></button></div><div className="grid gap-4 sm:grid-cols-2"><label className="space-y-1"><span className="text-sm font-medium">Nombre</span><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required className="input w-full" /></label><label className="space-y-1"><span className="text-sm font-medium">Slug (opcional)</span><input value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} placeholder="Se genera del nombre" className="input w-full" /></label><label className="space-y-1"><span className="text-sm font-medium">Tipo</span><select value={form.productType} onChange={(e) => setForm({ ...form, productType: e.target.value })} className="input w-full bg-white"><option value="pizza">Pizza</option><option value="beverage">Bebida</option><option value="other">Otro producto</option></select></label><label className="space-y-1"><span className="text-sm font-medium">Orden</span><input type="number" min="0" value={form.displayOrder} onChange={(e) => setForm({ ...form, displayOrder: e.target.value })} required className="input w-full" /></label></div><label className="mt-4 flex items-center gap-2 text-sm"><input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} className="h-5 w-5 accent-yellow-400" /> Visible en carta</label>{error && <p className="mt-4 rounded-md bg-red-100 p-3 text-sm text-red-700">{error}</p>}<div className="mt-6 flex justify-end gap-3 border-t pt-4"><button type="button" onClick={() => setIsOpen(false)} className="rounded-full border px-4 py-2 text-sm font-semibold">Cancelar</button><button disabled={status === 'saving'} className="rounded-full bg-yellow-400 px-5 py-2 text-sm font-bold disabled:opacity-50">Guardar</button></div></form></div>}
    </div>
  );
}

export async function loader() {
  try { const user = await getCurrentAdmin(); return user ? null : redirect('/admin/login'); }
  catch { clearSession(); return redirect('/admin/login'); }
}

export default AdminMenuCategories;
