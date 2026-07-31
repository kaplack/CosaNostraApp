import { useEffect, useMemo, useState } from 'react';
import { Link, redirect } from 'react-router-dom';
import { FiEdit2, FiEye, FiEyeOff, FiPlus, FiSearch, FiX } from 'react-icons/fi';
import {
  createAdminPizzaSize,
  getAdminPizzaSizes,
  updateAdminPizzaSize,
} from '../../services/apiAdminBuilder';
import { clearSession, getCurrentAdmin } from '../../services/apiAuth';
import Button from '../../ui/Button';
import { formatCurrency } from '../../utils/helpers';

const emptyForm = {
  name: '',
  diameterCm: '',
  slices: '',
  portionMultiplier: '',
  basePrice: '',
  isActive: true,
};

function sizeToForm(size) {
  return {
    name: size.name,
    diameterCm: String(size.diameterCm),
    slices: String(size.slices),
    portionMultiplier: String(size.portionMultiplier),
    basePrice: String(size.basePrice),
    isActive: size.isActive,
  };
}

function SizeIconAction({ label, onClick, children, tone = 'neutral' }) {
  const tones = { neutral: 'border-stone-200 text-stone-600 hover:bg-stone-100', blue: 'border-blue-200 text-blue-700 hover:bg-blue-50', green: 'border-green-200 text-green-700 hover:bg-green-50' };
  return <span className="group relative inline-flex"><button type="button" onClick={onClick} aria-label={label} className={`grid h-10 w-10 place-items-center rounded-full border text-lg focus:outline-none focus:ring-2 focus:ring-stone-950 focus:ring-offset-2 ${tones[tone]}`}>{children}</button><span role="tooltip" className="pointer-events-none absolute bottom-full right-0 z-20 mb-2 whitespace-nowrap rounded bg-stone-950 px-2 py-1 text-xs font-semibold text-white opacity-0 shadow-lg group-hover:opacity-100 group-focus-within:opacity-100">{label}</span></span>;
}

function AdminPizzaSizes() {
  const [sizes, setSizes] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingSize, setEditingSize] = useState(null);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');

  const visibleSizes = useMemo(() => {
    const query = searchQuery.trim().toLocaleLowerCase();
    return sizes.filter((size) => {
      if (activeFilter === 'active' && !size.isActive) return false;
      if (activeFilter === 'inactive' && size.isActive) return false;
      return !query || size.name.toLocaleLowerCase().includes(query);
    });
  }, [activeFilter, searchQuery, sizes]);

  useEffect(function () {
    loadSizes();
  }, []);

  async function loadSizes() {
    try {
      setStatus('loading');
      setError('');
      setSizes(await getAdminPizzaSizes());
      setStatus('idle');
    } catch (err) {
      setError(err.message);
      setStatus('error');
    }
  }

  function handleChange(e) {
    const { name, value, type, checked } = e.target;
    setForm((current) => ({
      ...current,
      [name]: type === 'checkbox' ? checked : value,
    }));
  }

  function startEdit(size) {
    setEditingSize(size);
    setForm(sizeToForm(size));
    setError('');
    setIsModalOpen(true);
  }

  function startCreate() {
    setEditingSize(null);
    setForm(emptyForm);
    setError('');
    setIsModalOpen(true);
  }

  function resetForm() {
    setEditingSize(null);
    setForm(emptyForm);
    setError('');
    setIsModalOpen(false);
  }

  async function toggleActive(size) {
    if (size.isActive && !window.confirm(`¿Desactivar el tamaño ${size.name}? Dejara de mostrarse en el constructor.`)) return;
    try {
      await updateAdminPizzaSize(size.id, { isActive: !size.isActive });
      await loadSizes();
    } catch (err) { setError(err.message); }
  }

  useEffect(function () {
    if (!isModalOpen) return undefined;
    function handleEscape(event) { if (event.key === 'Escape') resetForm(); }
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [isModalOpen]);

  async function handleSubmit(e) {
    e.preventDefault();

    const payload = {
      ...form,
      diameterCm: Number(form.diameterCm),
      slices: Number(form.slices),
      portionMultiplier: Number(form.portionMultiplier),
      basePrice: Number(form.basePrice),
    };

    try {
      setStatus('saving');
      setError('');
      if (editingSize) {
        await updateAdminPizzaSize(editingSize.id, payload);
      } else {
        await createAdminPizzaSize(payload);
      }
      resetForm();
      await loadSizes();
    } catch (err) {
      setError(err.message);
      setStatus('idle');
    }
  }

  return (
    <div className="px-4 py-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div><Link to="/admin" className="text-sm text-blue-500 hover:underline">&larr; Dashboard</Link><h1 className="mt-2 text-2xl font-semibold">Tamaños de pizza</h1><p className="text-sm text-stone-500">{sizes.length} tamaños registrados, {sizes.filter((size) => size.isActive).length} activos en el constructor.</p></div>
        <button type="button" onClick={startCreate} className="inline-flex items-center gap-2 rounded-full bg-yellow-400 px-4 py-3 text-sm font-bold text-stone-950 hover:bg-yellow-300"><FiPlus /> Nuevo tamaño</button>
      </div>

      <div className="mb-4 flex gap-2">
        <label className="relative min-w-0 flex-1"><span className="sr-only">Buscar tamaños</span><FiSearch className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" /><input type="search" value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} placeholder="Buscar tamaño por nombre" className="w-full rounded-md border border-stone-300 bg-white py-3 pl-10 pr-4 text-sm focus:border-stone-950 focus:outline-none focus:ring-1 focus:ring-stone-950" /></label>
      </div>
      <div className="mb-6 flex gap-2 overflow-x-auto pb-1">{[['all','Todos',sizes.length],['active','Activos',sizes.filter((size) => size.isActive).length],['inactive','Inactivos',sizes.filter((size) => !size.isActive).length]].map(([value,label,count]) => <button key={value} type="button" onClick={() => setActiveFilter(value)} className={`rounded-full border px-4 py-2 text-sm font-semibold ${activeFilter === value ? 'border-stone-950 bg-stone-950 text-white' : 'border-stone-200 bg-white text-stone-600'}`}>{label} <span className="ml-1 opacity-70">{count}</span></button>)}</div>

      {error && !isModalOpen && <p className="mb-4 rounded-md bg-red-100 p-3 text-sm text-red-700">{error}</p>}

      {status === 'loading' ? <p className="text-sm text-stone-500">Cargando tamaños...</p> : visibleSizes.length === 0 ? <p className="rounded-md border border-stone-200 bg-white p-5 text-sm text-stone-500">No encontramos tamaños con estos criterios.</p> : <>
        <div className="space-y-3 md:hidden">{visibleSizes.map((size) => <article key={size.id} className="rounded-md border border-stone-200 bg-white p-4 shadow-sm"><div className="flex items-start justify-between gap-3"><div><h2 className="text-lg font-semibold">{size.name}</h2><span className={`mt-1 inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${size.isActive ? 'bg-green-100 text-green-800' : 'bg-stone-200 text-stone-600'}`}>{size.isActive ? 'Activo' : 'Inactivo'}</span></div><p className="font-bold">{formatCurrency(size.basePrice)}</p></div><div className="my-4 grid grid-cols-3 gap-3 rounded-md bg-stone-50 p-3 text-center text-xs"><p><span className="text-stone-400">Diámetro</span><br /><strong>{size.diameterCm} cm</strong></p><p><span className="text-stone-400">Tajadas</span><br /><strong>{size.slices}</strong></p><p><span className="text-stone-400">Multiplicador</span><br /><strong>{size.portionMultiplier}</strong></p></div><div className="grid grid-cols-2 gap-2 border-t border-stone-200 pt-3"><button type="button" onClick={() => startEdit(size)} className="inline-flex items-center justify-center gap-2 rounded-md bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700"><FiEdit2 /> Editar</button><button type="button" onClick={() => toggleActive(size)} className="inline-flex items-center justify-center gap-2 rounded-md bg-stone-100 px-3 py-2 text-xs font-semibold text-stone-700">{size.isActive ? <FiEyeOff /> : <FiEye />}{size.isActive ? 'Desactivar' : 'Activar'}</button></div></article>)}</div>
        <div className="hidden overflow-x-auto md:block"><table className="w-full min-w-[720px] border-collapse text-sm"><thead><tr className="border-b text-left"><th className="py-3 pr-4">Tamaño</th><th className="py-3 pr-4">Diámetro</th><th className="py-3 pr-4">Tajadas</th><th className="py-3 pr-4">Multiplicador</th><th className="py-3 pr-4">Precio base</th><th className="py-3 pr-4">Estado</th><th className="py-3 text-right">Acciones</th></tr></thead><tbody>{visibleSizes.map((size) => <tr key={size.id} className="border-b hover:bg-stone-50"><td className="py-4 pr-4 font-semibold">{size.name}</td><td className="py-4 pr-4">{size.diameterCm} cm</td><td className="py-4 pr-4">{size.slices}</td><td className="py-4 pr-4">{size.portionMultiplier}</td><td className="py-4 pr-4 font-semibold">{formatCurrency(size.basePrice)}</td><td className="py-4 pr-4"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${size.isActive ? 'bg-green-100 text-green-800' : 'bg-stone-200 text-stone-600'}`}>{size.isActive ? 'Activo' : 'Inactivo'}</span></td><td className="py-4"><div className="flex justify-end gap-2"><SizeIconAction label={`Editar ${size.name}`} onClick={() => startEdit(size)} tone="blue"><FiEdit2 /></SizeIconAction><SizeIconAction label={size.isActive ? `Desactivar ${size.name}` : `Activar ${size.name}`} onClick={() => toggleActive(size)} tone={size.isActive ? 'neutral' : 'green'}>{size.isActive ? <FiEyeOff /> : <FiEye />}</SizeIconAction></div></td></tr>)}</tbody></table></div>
      </>}

      {isModalOpen && <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-labelledby="size-modal-title" onClick={resetForm}>
      <form onSubmit={handleSubmit} onClick={(event) => event.stopPropagation()} className="max-h-[95vh] w-full overflow-y-auto rounded-t-2xl bg-white p-5 shadow-2xl sm:max-w-2xl sm:rounded-xl sm:p-6">
        <div className="mb-5 flex items-start justify-between gap-4 border-b border-stone-200 pb-4"><div><h2 id="size-modal-title" className="text-xl font-semibold">{editingSize ? `Editar ${editingSize.name}` : 'Nuevo tamaño'}</h2><p className="text-sm text-stone-500">Define sus dimensiones y efecto sobre las porciones.</p></div><button type="button" onClick={resetForm} aria-label="Cerrar formulario" className="grid h-10 w-10 place-items-center rounded-full border border-stone-200 text-stone-600"><FiX /></button></div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="space-y-1">
            <span className="text-sm font-medium">Nombre</span>
            <input
              name="name"
              value={form.name}
              onChange={handleChange}
              required
              className="input w-full"
            />
          </label>
          <label className="space-y-1">
            <span className="text-sm font-medium">Diametro cm</span>
            <input
              name="diameterCm"
              type="number"
              min="0"
              step="0.01"
              value={form.diameterCm}
              onChange={handleChange}
              required
              className="input w-full"
            />
          </label>
          <label className="space-y-1">
            <span className="text-sm font-medium">Tajadas</span>
            <input
              name="slices"
              type="number"
              min="1"
              step="1"
              value={form.slices}
              onChange={handleChange}
              required
              className="input w-full"
            />
          </label>
          <label className="space-y-1">
            <span className="text-sm font-medium">Multiplicador</span>
            <input
              name="portionMultiplier"
              type="number"
              min="0"
              step="0.01"
              value={form.portionMultiplier}
              onChange={handleChange}
              required
              className="input w-full"
            />
          </label>
          <label className="space-y-1">
            <span className="text-sm font-medium">Precio base</span>
            <input
              name="basePrice"
              type="number"
              min="0"
              step="0.01"
              value={form.basePrice}
              onChange={handleChange}
              required
              className="input w-full"
            />
          </label>
          <label className="flex items-center gap-2 rounded-md bg-stone-50 p-3 text-sm sm:col-span-2">
            <input
              type="checkbox"
              name="isActive"
              checked={form.isActive}
              onChange={handleChange}
              className="h-5 w-5 accent-yellow-400"
            />
            Activo
          </label>
        </div>

        {error && (
          <p className="rounded-md bg-red-100 p-3 text-sm text-red-700">
            {error}
          </p>
        )}

        <div className="mt-6 flex justify-end gap-3 border-t border-stone-200 pt-4">
          <button type="button" onClick={resetForm} className="rounded-full border border-stone-300 px-4 py-2 text-sm font-semibold">Cancelar</button>
          <Button disabled={status === 'saving'} type="small">
            {status === 'saving' ? 'Guardando...' : 'Guardar tamaño'}
          </Button>
        </div>
      </form>
      </div>}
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

export default AdminPizzaSizes;
