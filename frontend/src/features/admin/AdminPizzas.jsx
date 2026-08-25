import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, redirect } from 'react-router-dom';
import {
  FiCheckCircle,
  FiEdit2,
  FiEye,
  FiEyeOff,
  FiPackage,
  FiPlus,
  FiSearch,
  FiShare2,
  FiX,
} from 'react-icons/fi';
import ShareMenuModal from '../menu/ShareMenuModal';
import {
  createAdminPizza,
  getAdminMenuCategories,
  getAdminPizzas,
  updateAdminPizza,
  uploadAdminPizzaImage,
} from '../../services/apiAdminPizzas';
import { clearSession, getCurrentAdmin } from '../../services/apiAuth';
import { formatCurrency } from '../../utils/helpers';

const emptyForm = {
  name: '',
  unitPrice: '',
  ingredients: '',
  imageUrl: '',
  soldOut: false,
  isActive: true,
  categoryId: '',
  presentation: '',
  isCommissionable: true,
};

function pizzaToForm(pizza) {
  return {
    name: pizza.name,
    unitPrice: String(pizza.unitPrice),
    ingredients: pizza.ingredients.join(', '),
    imageUrl: pizza.imageUrl,
    soldOut: pizza.soldOut,
    isActive: pizza.isActive,
    categoryId: String(pizza.categoryId || ''),
    presentation: pizza.presentation || '',
    isCommissionable: pizza.isCommissionable ?? pizza.category?.productType === 'pizza',
  };
}

function IconAction({ label, onClick, tone = 'neutral', children }) {
  const tones = {
    neutral: 'border-stone-200 text-stone-600 hover:bg-stone-100 hover:text-stone-950',
    blue: 'border-blue-200 text-blue-700 hover:bg-blue-50',
    green: 'border-green-200 text-green-700 hover:bg-green-50',
    amber: 'border-amber-200 text-amber-700 hover:bg-amber-50',
  };

  return (
    <span className="group relative inline-flex">
      <button
        type="button"
        onClick={onClick}
        aria-label={label}
        className={`grid h-10 w-10 place-items-center rounded-full border text-lg transition-colors focus:outline-none focus:ring-2 focus:ring-stone-950 focus:ring-offset-2 ${tones[tone]}`}
      >
        {children}
      </button>
      <span role="tooltip" className="pointer-events-none absolute bottom-full right-0 z-20 mb-2 whitespace-nowrap rounded bg-stone-950 px-2 py-1 text-xs font-semibold text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
        {label}
      </span>
    </span>
  );
}

function PizzaStatus({ pizza }) {
  return (
    <div className="flex flex-wrap gap-2">
      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${pizza.isActive ? 'bg-green-100 text-green-800' : 'bg-stone-200 text-stone-600'}`}>
        {pizza.isActive ? 'Visible' : 'Oculta'}
      </span>
      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${pizza.soldOut ? 'bg-amber-100 text-amber-800' : 'bg-blue-50 text-blue-700'}`}>
        {pizza.soldOut ? 'Agotada' : 'Disponible'}
      </span>
    </div>
  );
}

function PizzaActions({ pizza, onEdit, onToggleActive, onToggleSoldOut, mobile = false }) {
  if (mobile) {
    return (
      <div className="grid grid-cols-3 gap-2 border-t border-stone-200 pt-3">
        <button type="button" onClick={onEdit} className="inline-flex items-center justify-center gap-1 rounded-md bg-blue-50 px-2 py-2 text-xs font-semibold text-blue-700"><FiEdit2 /> Editar</button>
        <button type="button" onClick={onToggleActive} className="inline-flex items-center justify-center gap-1 rounded-md bg-stone-100 px-2 py-2 text-xs font-semibold text-stone-700">{pizza.isActive ? <FiEyeOff /> : <FiEye />}{pizza.isActive ? 'Ocultar' : 'Mostrar'}</button>
        <button type="button" onClick={onToggleSoldOut} className="inline-flex items-center justify-center gap-1 rounded-md bg-amber-50 px-2 py-2 text-xs font-semibold text-amber-800">{pizza.soldOut ? <FiCheckCircle /> : <FiPackage />}{pizza.soldOut ? 'Disponible' : 'Agotar'}</button>
      </div>
    );
  }

  return (
    <div className="flex justify-end gap-2">
      <IconAction label={`Editar ${pizza.name}`} onClick={onEdit} tone="blue"><FiEdit2 /></IconAction>
      <IconAction label={pizza.isActive ? `Ocultar ${pizza.name}` : `Mostrar ${pizza.name}`} onClick={onToggleActive} tone={pizza.isActive ? 'neutral' : 'green'}>
        {pizza.isActive ? <FiEyeOff /> : <FiEye />}
      </IconAction>
      <IconAction label={pizza.soldOut ? `Marcar ${pizza.name} como disponible` : `Marcar ${pizza.name} como agotada`} onClick={onToggleSoldOut} tone={pizza.soldOut ? 'green' : 'amber'}>
        {pizza.soldOut ? <FiCheckCircle /> : <FiPackage />}
      </IconAction>
    </div>
  );
}

function AdminPizzas() {
  const [pizzas, setPizzas] = useState([]);
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingPizza, setEditingPizza] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const imageInputRef = useRef(null);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [isShareOpen, setIsShareOpen] = useState(false);

  const activeCount = useMemo(
    () => pizzas.filter((pizza) => pizza.isActive).length,
    [pizzas],
  );
  const selectedCategory = categories.find((category) => String(category.id) === form.categoryId);
  const isBeverage = selectedCategory?.productType === 'beverage';

  const visiblePizzas = useMemo(() => {
    const query = searchQuery.trim().toLocaleLowerCase();
    return pizzas.filter((pizza) => {
      if (activeFilter === 'visible' && !pizza.isActive) return false;
      if (activeFilter === 'hidden' && pizza.isActive) return false;
      if (activeFilter === 'sold_out' && !pizza.soldOut) return false;
      if (categoryFilter !== 'all' && String(pizza.categoryId) !== categoryFilter) return false;
      if (!query) return true;
      return [pizza.name, ...pizza.ingredients]
        .some((value) => String(value).toLocaleLowerCase().includes(query));
    });
  }, [activeFilter, categoryFilter, pizzas, searchQuery]);

  const imagePreviewUrl = useMemo(
    () => (imageFile ? URL.createObjectURL(imageFile) : form.imageUrl),
    [form.imageUrl, imageFile],
  );

  useEffect(
    function () {
      return () => {
        if (imageFile && imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
      };
    },
    [imageFile, imagePreviewUrl],
  );

  useEffect(
    function () {
      if (!isModalOpen) return undefined;
      function handleEscape(event) {
        if (event.key === 'Escape') resetForm();
      }
      window.addEventListener('keydown', handleEscape);
      return () => window.removeEventListener('keydown', handleEscape);
    },
    [isModalOpen],
  );

  useEffect(function () {
    loadPizzas();
  }, []);

  async function loadPizzas() {
    try {
      setStatus('loading');
      setError('');
      const [nextPizzas, nextCategories] = await Promise.all([
        getAdminPizzas(),
        getAdminMenuCategories(),
      ]);
      setPizzas(nextPizzas);
      setCategories(nextCategories);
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

  function startEdit(pizza) {
    setEditingPizza(pizza);
    setForm(pizzaToForm(pizza));
    setImageFile(null);
    if (imageInputRef.current) imageInputRef.current.value = '';
    setError('');
    setIsModalOpen(true);
  }

  function startCreate() {
    setEditingPizza(null);
    const classicCategory = categories.find((category) => category.slug === 'clasicas');
    setForm({ ...emptyForm, categoryId: String(classicCategory?.id || categories[0]?.id || '') });
    setImageFile(null);
    setError('');
    if (imageInputRef.current) imageInputRef.current.value = '';
    setIsModalOpen(true);
  }

  function resetForm() {
    setEditingPizza(null);
    setForm(emptyForm);
    setImageFile(null);
    if (imageInputRef.current) imageInputRef.current.value = '';
    setError('');
    setIsModalOpen(false);
  }

  async function handleSubmit(e) {
    e.preventDefault();

    const payload = {
      ...form,
      unitPrice: Number(form.unitPrice),
      ingredients: isBeverage ? '' : form.ingredients,
      presentation: isBeverage ? form.presentation : '',
    };

    try {
      setStatus('saving');
      setError('');

      let savedPizza;

      if (editingPizza) {
        savedPizza = await updateAdminPizza(editingPizza.id, payload);
      } else {
        savedPizza = await createAdminPizza(payload);
      }

      if (imageFile) {
        await uploadAdminPizzaImage(savedPizza.id, imageFile);
      }

      resetForm();
      await loadPizzas();
    } catch (err) {
      setError(err.message);
      setStatus('idle');
    }
  }

  async function toggleSoldOut(pizza) {
    try {
      await updateAdminPizza(pizza.id, { soldOut: !pizza.soldOut });
      await loadPizzas();
    } catch (err) {
      setError(err.message);
    }
  }

  async function toggleActive(pizza) {
    try {
      await updateAdminPizza(pizza.id, { isActive: !pizza.isActive });
      await loadPizzas();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="px-4 py-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link to="/admin" className="text-sm text-blue-500 hover:underline">&larr; Dashboard</Link>
          <h1 className="mt-2 text-2xl font-semibold">Carta</h1>
          <p className="text-sm text-stone-500">{pizzas.length} productos registrados, {activeCount} visibles en carta.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setIsShareOpen(true)} className="inline-flex items-center gap-2 rounded-full border border-stone-300 bg-white px-4 py-3 text-sm font-bold text-stone-700 hover:bg-stone-50">
            <FiShare2 aria-hidden="true" /> Compartir carta
          </button>
          <button type="button" onClick={startCreate} className="inline-flex items-center gap-2 rounded-full bg-yellow-400 px-4 py-3 text-sm font-bold text-stone-950 hover:bg-yellow-300">
            <FiPlus aria-hidden="true" /> Nuevo producto
          </button>
        </div>
      </div>

      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <label className="relative min-w-0 flex-1">
          <span className="sr-only">Buscar en la carta</span>
          <FiSearch className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
          <input type="search" value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} placeholder="Buscar por nombre o ingrediente" className="w-full rounded-md border border-stone-300 bg-white py-3 pl-10 pr-4 text-sm focus:border-stone-950 focus:outline-none focus:ring-1 focus:ring-stone-950" />
        </label>
        <label className="sm:w-56">
          <span className="sr-only">Filtrar por categoría</span>
          <select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)} className="w-full rounded-md border border-stone-300 bg-white px-3 py-3 text-sm focus:border-stone-950 focus:outline-none focus:ring-1 focus:ring-stone-950">
            <option value="all">Todas las categorías</option>
            {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
          </select>
        </label>
      </div>

      <div className="mb-6 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {[
          ['all', 'Todos', pizzas.length],
          ['visible', 'Visibles', activeCount],
          ['hidden', 'Ocultos', pizzas.length - activeCount],
          ['sold_out', 'Agotados', pizzas.filter((pizza) => pizza.soldOut).length],
        ].map(([value, label, count]) => (
          <button key={value} type="button" onClick={() => setActiveFilter(value)} className={`whitespace-nowrap rounded-full border px-4 py-2 text-sm font-semibold ${activeFilter === value ? 'border-stone-950 bg-stone-950 text-white' : 'border-stone-200 bg-white text-stone-600'}`}>
            {label} <span className="ml-1 opacity-70">{count}</span>
          </button>
        ))}
      </div>

      {error && !isModalOpen && <p className="mb-4 rounded-md bg-red-100 p-3 text-sm text-red-700">{error}</p>}

      {status === 'loading' ? (
        <p className="text-sm text-stone-500">Cargando carta...</p>
      ) : visiblePizzas.length === 0 ? (
        <p className="rounded-md border border-stone-200 bg-white p-5 text-sm text-stone-500">No encontramos productos con estos criterios.</p>
      ) : (
        <>
          <div className="space-y-3 md:hidden">
            {visiblePizzas.map((pizza) => (
              <article key={pizza.id} className="rounded-md border border-stone-200 bg-white p-4 shadow-sm">
                <div className="flex gap-3">
                  {pizza.imageUrl ? <img src={pizza.imageUrl} alt={pizza.name} className="h-20 w-20 shrink-0 rounded-md object-cover" /> : <div className="grid h-20 w-20 shrink-0 place-items-center rounded-md bg-stone-100 text-xs text-stone-400">Sin foto</div>}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2"><div><h2 className="font-semibold">{pizza.name}</h2><p className="text-xs text-stone-400">{pizza.category?.name || 'Sin categoría'}</p></div><p className="shrink-0 font-bold">{formatCurrency(pizza.unitPrice)}</p></div>
                    <div className="mt-2"><PizzaStatus pizza={pizza} /></div>
                  </div>
                </div>
                <p className="my-3 line-clamp-2 text-sm text-stone-500">{pizza.category?.productType === 'beverage' ? pizza.presentation : pizza.ingredients.join(', ') || 'Sin ingredientes registrados'}</p>
                <PizzaActions pizza={pizza} mobile onEdit={() => startEdit(pizza)} onToggleActive={() => toggleActive(pizza)} onToggleSoldOut={() => toggleSoldOut(pizza)} />
              </article>
            ))}
          </div>

          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[760px] border-collapse text-sm">
              <thead><tr className="border-b text-left"><th className="py-3 pr-4">Producto</th><th className="py-3 pr-4">Precio</th><th className="py-3 pr-4">Estado</th><th className="py-3 pr-4">Detalle</th><th className="py-3 text-right">Acciones</th></tr></thead>
              <tbody>
                {visiblePizzas.map((pizza) => (
                  <tr key={pizza.id} className="border-b align-middle hover:bg-stone-50">
                    <td className="py-3 pr-4"><div className="flex items-center gap-3">{pizza.imageUrl ? <img src={pizza.imageUrl} alt={pizza.name} className="h-16 w-16 rounded-md object-cover" /> : <div className="grid h-16 w-16 place-items-center rounded-md bg-stone-100 text-xs text-stone-400">Sin foto</div>}<div><p className="font-semibold">{pizza.name}</p><p className="text-xs text-stone-400">{pizza.category?.name || 'Sin categoría'} · #{pizza.id}</p></div></div></td>
                    <td className="py-3 pr-4 font-semibold">{formatCurrency(pizza.unitPrice)}</td>
                    <td className="py-3 pr-4"><PizzaStatus pizza={pizza} /></td>
                    <td className="max-w-sm py-3 pr-4 text-stone-600">{pizza.category?.productType === 'beverage' ? pizza.presentation || 'Sin presentación' : pizza.ingredients.join(', ') || 'Sin ingredientes'}</td>
                    <td className="py-3"><PizzaActions pizza={pizza} onEdit={() => startEdit(pizza)} onToggleActive={() => toggleActive(pizza)} onToggleSoldOut={() => toggleSoldOut(pizza)} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-labelledby="pizza-modal-title" onClick={resetForm}>
          <form onSubmit={handleSubmit} onClick={(event) => event.stopPropagation()} className="max-h-[95vh] w-full overflow-y-auto rounded-t-2xl bg-white p-5 shadow-2xl sm:max-w-2xl sm:rounded-xl sm:p-6">
            <div className="mb-5 flex items-start justify-between gap-4 border-b border-stone-200 pb-4">
              <div><h2 id="pizza-modal-title" className="text-xl font-semibold">{editingPizza ? `Editar ${editingPizza.name}` : 'Nuevo producto'}</h2><p className="text-sm text-stone-500">Configura cómo aparecerá en la carta pública.</p></div>
              <button type="button" onClick={resetForm} aria-label="Cerrar formulario" className="grid h-10 w-10 place-items-center rounded-full border border-stone-200 text-stone-600 hover:bg-stone-100"><FiX /></button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="space-y-1"><span className="text-sm font-medium">Nombre</span><input name="name" value={form.name} onChange={handleChange} required className="input w-full" /></label>
              <label className="space-y-1"><span className="text-sm font-medium">Precio</span><input name="unitPrice" type="number" min="0" step="0.01" value={form.unitPrice} onChange={handleChange} required className="input w-full" /></label>
            </div>
            <label className="mt-4 block space-y-1"><span className="text-sm font-medium">Categoría</span><select name="categoryId" value={form.categoryId} onChange={handleChange} required className="input w-full bg-white"><option value="">Selecciona una categoría</option>{categories.filter((category) => category.isActive).map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
            {isBeverage ? (
              <label className="mt-4 block space-y-1"><span className="text-sm font-medium">Presentación</span><input name="presentation" value={form.presentation} onChange={handleChange} placeholder="600 ml" required className="input w-full" /></label>
            ) : <label className="mt-4 block space-y-1"><span className="text-sm font-medium">Ingredientes</span><input name="ingredients" value={form.ingredients} onChange={handleChange} placeholder="tomate, mozzarella, albahaca" className="input w-full" /></label>}

            <div className="mt-4 grid gap-4 sm:grid-cols-[120px_1fr]">
              <div>{imagePreviewUrl ? <img src={imagePreviewUrl} alt="Vista previa" className="h-28 w-full rounded-md object-cover" /> : <div className="grid h-28 place-items-center rounded-md bg-stone-100 text-xs text-stone-400">Sin imagen</div>}</div>
              <div className="space-y-3">
                <div className="space-y-1">
                  <span className="block text-sm font-medium">Subir imagen</span>
                  <input id="admin-pizza-image" ref={imageInputRef} type="file" accept="image/png,image/jpeg,image/webp" onChange={(event) => setImageFile(event.target.files?.[0] || null)} className="sr-only" />
                  <div className="flex min-w-0 items-center gap-3">
                    <label htmlFor="admin-pizza-image" className="shrink-0 cursor-pointer rounded-full bg-yellow-400 px-3 py-2 text-xs font-semibold hover:bg-yellow-300">Elegir imagen</label>
                    <span className="min-w-0 truncate text-xs text-stone-500">{imageFile?.name || 'Ningun archivo seleccionado'}</span>
                  </div>
                </div>
                <label className="block space-y-1"><span className="text-sm font-medium">O usar URL externa</span><input name="imageUrl" type="url" value={form.imageUrl} onChange={handleChange} placeholder="https://..." className="input w-full" /></label>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap gap-5 rounded-md bg-stone-50 p-3">
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="isActive" checked={form.isActive} onChange={handleChange} className="h-5 w-5 accent-yellow-400" /> Visible en carta</label>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="soldOut" checked={form.soldOut} onChange={handleChange} className="h-5 w-5 accent-yellow-400" /> Agotada</label>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="isCommissionable" checked={form.isCommissionable} onChange={handleChange} className="h-5 w-5 accent-yellow-400" /> Genera comisión de hotel</label>
            </div>

            {error && <p className="mt-4 rounded-md bg-red-100 p-3 text-sm text-red-700">{error}</p>}
            <div className="mt-6 flex justify-end gap-3 border-t border-stone-200 pt-4">
              <button type="button" onClick={resetForm} className="rounded-full border border-stone-300 px-4 py-2 text-sm font-semibold">Cancelar</button>
              <button disabled={status === 'saving'} className="rounded-full bg-yellow-400 px-5 py-2 text-sm font-bold text-stone-950 disabled:opacity-50">{status === 'saving' ? 'Guardando...' : editingPizza ? 'Guardar cambios' : 'Crear producto'}</button>
            </div>
          </form>
        </div>
      )}
      {isShareOpen && <ShareMenuModal admin onClose={() => setIsShareOpen(false)} />}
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

export default AdminPizzas;
