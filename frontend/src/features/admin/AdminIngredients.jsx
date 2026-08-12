import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, redirect } from 'react-router-dom';
import { FiCheckCircle, FiEdit2, FiEye, FiEyeOff, FiPackage, FiPlus, FiSearch, FiX } from 'react-icons/fi';
import {
  createAdminIngredient,
  getAdminIngredients,
  updateAdminIngredient,
  uploadAdminIngredientImage,
  uploadAdminIngredientSelectorImage,
} from '../../services/apiAdminBuilder';
import { clearSession, getCurrentAdmin } from '../../services/apiAuth';
import Button from '../../ui/Button';
import { formatCurrency } from '../../utils/helpers';

const categories = [
  ['base', 'Masa/base'],
  ['sauce', 'Salsa'],
  ['cheese', 'Queso'],
  ['protein', 'Proteina'],
  ['vegetable', 'Vegetal'],
  ['fruit', 'Fruta'],
  ['extra', 'Extra'],
];
const units = ['gr', 'ml', 'unit'];
const visualModes = [
  ['layer', 'Capa'],
  ['scatter', 'Disperso'],
];

const emptyForm = {
  name: '',
  category: 'protein',
  unit: 'gr',
  portionQuantity: '',
  costPerPortion: '',
  pricePerPortion: '',
  maxPortions: '3',
  visualMode: 'scatter',
  spritesPerPortion: '1',
  visualSizeCm: '4.5',
  supportsPartialArea: true,
  imageUrl: '',
  selectorImageUrl: '',
  isAvailable: true,
  isActive: true,
};

function ingredientToForm(ingredient) {
  return {
    name: ingredient.name,
    category: ingredient.category,
    unit: ingredient.unit,
    portionQuantity: String(ingredient.portionQuantity),
    costPerPortion: String(ingredient.costPerPortion),
    pricePerPortion: String(ingredient.pricePerPortion),
    maxPortions: String(ingredient.maxPortions),
    visualMode: ingredient.visualMode,
    spritesPerPortion: String(ingredient.spritesPerPortion),
    visualSizeCm:
      ingredient.visualSizeCm === null || ingredient.visualSizeCm === undefined
        ? ''
        : String(ingredient.visualSizeCm),
    supportsPartialArea: ingredient.supportsPartialArea,
    imageUrl: ingredient.imageUrl || '',
    selectorImageUrl: ingredient.selectorImageUrl || '',
    isAvailable: ingredient.isAvailable,
    isActive: ingredient.isActive,
  };
}

function formatCategory(category) {
  return categories.find(([value]) => value === category)?.[1] || category;
}

function IngredientStatus({ ingredient }) {
  return (
    <div className="flex flex-wrap gap-2">
      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${ingredient.isAvailable ? 'bg-blue-50 text-blue-700' : 'bg-amber-100 text-amber-800'}`}>{ingredient.isAvailable ? 'Disponible' : 'Agotado'}</span>
      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${ingredient.isActive ? 'bg-green-100 text-green-800' : 'bg-stone-200 text-stone-600'}`}>{ingredient.isActive ? 'Activo' : 'Inactivo'}</span>
    </div>
  );
}

function IngredientIconAction({ label, onClick, tone = 'neutral', children }) {
  const tones = { neutral: 'border-stone-200 text-stone-600 hover:bg-stone-100', blue: 'border-blue-200 text-blue-700 hover:bg-blue-50', green: 'border-green-200 text-green-700 hover:bg-green-50', amber: 'border-amber-200 text-amber-700 hover:bg-amber-50' };
  return (
    <span className="group relative inline-flex">
      <button type="button" onClick={onClick} aria-label={label} className={`grid h-10 w-10 place-items-center rounded-full border text-lg focus:outline-none focus:ring-2 focus:ring-stone-950 focus:ring-offset-2 ${tones[tone]}`}>{children}</button>
      <span role="tooltip" className="pointer-events-none absolute bottom-full right-0 z-20 mb-2 whitespace-nowrap rounded bg-stone-950 px-2 py-1 text-xs font-semibold text-white opacity-0 shadow-lg group-hover:opacity-100 group-focus-within:opacity-100">{label}</span>
    </span>
  );
}

function AdminIngredients() {
  const [ingredients, setIngredients] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [filters, setFilters] = useState({ category: '', status: 'all' });
  const [editingIngredient, setEditingIngredient] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [selectorImageFile, setSelectorImageFile] = useState(null);
  const imageInputRef = useRef(null);
  const selectorImageInputRef = useRef(null);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const currentMargin = useMemo(() => {
    const price = Number(form.pricePerPortion);
    const cost = Number(form.costPerPortion);
    if (!Number.isFinite(price) || !Number.isFinite(cost)) return null;

    return {
      value: price - cost,
      percent: price > 0 ? (price - cost) / price : 0,
    };
  }, [form.costPerPortion, form.pricePerPortion]);

  const visibleIngredients = useMemo(() => {
    const query = searchQuery.trim().toLocaleLowerCase();
    return ingredients.filter((ingredient) => {
      if (filters.category && ingredient.category !== filters.category) return false;
      if (filters.status === 'available' && !ingredient.isAvailable) return false;
      if (filters.status === 'unavailable' && ingredient.isAvailable) return false;
      if (filters.status === 'inactive' && ingredient.isActive) return false;
      if (query && !ingredient.name.toLocaleLowerCase().includes(query)) return false;
      return true;
    });
  }, [filters, ingredients, searchQuery]);

  const renderPreviewUrl = useMemo(() => imageFile ? URL.createObjectURL(imageFile) : form.imageUrl, [form.imageUrl, imageFile]);
  const selectorPreviewUrl = useMemo(() => selectorImageFile ? URL.createObjectURL(selectorImageFile) : (form.selectorImageUrl || form.imageUrl), [form.imageUrl, form.selectorImageUrl, selectorImageFile]);

  useEffect(() => () => { if (imageFile && renderPreviewUrl) URL.revokeObjectURL(renderPreviewUrl); }, [imageFile, renderPreviewUrl]);
  useEffect(() => () => { if (selectorImageFile && selectorPreviewUrl) URL.revokeObjectURL(selectorPreviewUrl); }, [selectorImageFile, selectorPreviewUrl]);

  useEffect(function () {
    if (!isModalOpen) return undefined;
    function handleEscape(event) { if (event.key === 'Escape') resetForm(); }
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [isModalOpen]);

  const loadIngredients = useCallback(async function () {
    try {
      setStatus('loading');
      setError('');
      setIngredients(await getAdminIngredients());
      setStatus('idle');
    } catch (err) {
      setError(err.message);
      setStatus('error');
    }
  }, []);

  useEffect(
    function () {
      loadIngredients();
    },
    [loadIngredients],
  );

  function handleChange(e) {
    const { name, value, type, checked } = e.target;
    setForm((current) => ({
      ...current,
      [name]: type === 'checkbox' ? checked : value,
    }));
  }

  function handleFilterChange(e) {
    const { name, value } = e.target;
    setFilters((current) => ({ ...current, [name]: value }));
  }

  function startEdit(ingredient) {
    setEditingIngredient(ingredient);
    setForm(ingredientToForm(ingredient));
    setImageFile(null);
    setSelectorImageFile(null);
    if (imageInputRef.current) imageInputRef.current.value = '';
    if (selectorImageInputRef.current) selectorImageInputRef.current.value = '';
    setError('');
    setIsModalOpen(true);
  }

  function startCreate() {
    setEditingIngredient(null);
    setForm(emptyForm);
    setImageFile(null);
    setSelectorImageFile(null);
    setError('');
    setIsModalOpen(true);
  }

  function resetForm() {
    setEditingIngredient(null);
    setForm(emptyForm);
    setImageFile(null);
    setSelectorImageFile(null);
    if (imageInputRef.current) imageInputRef.current.value = '';
    if (selectorImageInputRef.current) selectorImageInputRef.current.value = '';
    setError('');
    setIsModalOpen(false);
  }

  async function toggleAvailability(ingredient) {
    try {
      await updateAdminIngredient(ingredient.id, { isAvailable: !ingredient.isAvailable });
      await loadIngredients();
    } catch (err) { setError(err.message); }
  }

  async function toggleActive(ingredient) {
    if (ingredient.isActive && !window.confirm(`¿Desactivar ${ingredient.name}? Dejara de estar disponible en el constructor.`)) return;
    try {
      await updateAdminIngredient(ingredient.id, { isActive: !ingredient.isActive });
      await loadIngredients();
    } catch (err) { setError(err.message); }
  }

  async function handleSubmit(e) {
    e.preventDefault();

    const payload = {
      ...form,
      portionQuantity: Number(form.portionQuantity),
      costPerPortion: Number(form.costPerPortion),
      pricePerPortion: Number(form.pricePerPortion),
      maxPortions: Number(form.maxPortions),
      spritesPerPortion: Number(form.spritesPerPortion),
      visualSizeCm:
        form.visualSizeCm === '' || form.visualMode === 'layer'
          ? null
          : Number(form.visualSizeCm),
    };

    try {
      setStatus('saving');
      setError('');
      let savedIngredient;

      if (editingIngredient) {
        savedIngredient = await updateAdminIngredient(editingIngredient.id, payload);
      } else {
        savedIngredient = await createAdminIngredient(payload);
      }

      if (imageFile) {
        await uploadAdminIngredientImage(savedIngredient.id, imageFile);
      }
      if (selectorImageFile) {
        await uploadAdminIngredientSelectorImage(
          savedIngredient.id,
          selectorImageFile,
        );
      }
      resetForm();
      await loadIngredients();
    } catch (err) {
      setError(err.message);
      setStatus('idle');
    }
  }

  return (
    <div className="px-4 py-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link to="/admin" className="text-sm text-blue-500 hover:underline">&larr; Dashboard</Link>
          <h1 className="mt-2 text-2xl font-semibold">Insumos</h1>
          <p className="text-sm text-stone-500">{ingredients.length} registrados, {ingredients.filter((item) => item.isAvailable && item.isActive).length} disponibles para el constructor.</p>
        </div>
        <button type="button" onClick={startCreate} className="inline-flex items-center gap-2 rounded-full bg-yellow-400 px-4 py-3 text-sm font-bold text-stone-950 hover:bg-yellow-300"><FiPlus /> Nuevo insumo</button>
      </div>

      {isModalOpen && (
      <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-labelledby="ingredient-modal-title" onClick={resetForm}>
      <form
        onSubmit={handleSubmit}
        onClick={(event) => event.stopPropagation()}
        className="max-h-[96vh] w-full overflow-y-auto rounded-t-2xl bg-white p-5 shadow-2xl sm:max-w-5xl sm:rounded-xl sm:p-6"
      >
        <div className="flex items-start justify-between gap-4 border-b border-stone-200 pb-4">
          <div><h2 id="ingredient-modal-title" className="text-xl font-semibold">{editingIngredient ? `Editar ${editingIngredient.name}` : 'Nuevo insumo'}</h2><p className="text-sm text-stone-500">Configura precio, comportamiento visual e imágenes.</p></div>
          <button type="button" onClick={resetForm} aria-label="Cerrar formulario" className="grid h-10 w-10 place-items-center rounded-full border border-stone-200 text-stone-600 hover:bg-stone-100"><FiX /></button>
        </div>

        <h3 className="mt-2 text-sm font-bold uppercase tracking-wide text-stone-500">Información básica y precio</h3>

        <div className="grid gap-4 md:grid-cols-3">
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
            <span className="text-sm font-medium">Categoria</span>
            <select
              name="category"
              value={form.category}
              onChange={handleChange}
              className="input w-full"
            >
              {categories.map(([value, label]) => (
                <option value={value} key={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-sm font-medium">Unidad</span>
            <select
              name="unit"
              value={form.unit}
              onChange={handleChange}
              className="input w-full"
            >
              {units.map((unit) => (
                <option value={unit} key={unit}>
                  {unit}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-sm font-medium">Cantidad por porcion</span>
            <input
              name="portionQuantity"
              type="number"
              min="0"
              step="0.01"
              value={form.portionQuantity}
              onChange={handleChange}
              required
              className="input w-full"
            />
          </label>
          <label className="space-y-1">
            <span className="text-sm font-medium">Costo por porcion</span>
            <input
              name="costPerPortion"
              type="number"
              min="0"
              step="0.01"
              value={form.costPerPortion}
              onChange={handleChange}
              required
              className="input w-full"
            />
          </label>
          <label className="space-y-1">
            <span className="text-sm font-medium">Precio venta por porcion</span>
            <input
              name="pricePerPortion"
              type="number"
              min="0"
              step="0.01"
              value={form.pricePerPortion}
              onChange={handleChange}
              required
              className="input w-full"
            />
          </label>
          <label className="space-y-1">
            <span className="text-sm font-medium">Maximo porciones</span>
            <input
              name="maxPortions"
              type="number"
              min="1"
              step="1"
              value={form.maxPortions}
              onChange={handleChange}
              required
              className="input w-full"
            />
          </label>
          <h3 className="border-t border-stone-200 pt-4 text-sm font-bold uppercase tracking-wide text-stone-500 md:col-span-3">Comportamiento en el constructor</h3>
          <label className="space-y-1">
            <span className="text-sm font-medium">Modo visual</span>
            <select
              name="visualMode"
              value={form.visualMode}
              onChange={handleChange}
              className="input w-full"
            >
              {visualModes.map(([value, label]) => (
                <option value={value} key={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-sm font-medium">Sprites por porcion</span>
            <input
              name="spritesPerPortion"
              type="number"
              min="0"
              step="1"
              value={form.spritesPerPortion}
              onChange={handleChange}
              required
              className="input w-full"
            />
          </label>
          <label className="space-y-1">
            <span className="text-sm font-medium">Tamano visual cm</span>
            <input
              name="visualSizeCm"
              type="number"
              min="0"
              step="0.1"
              value={form.visualSizeCm}
              onChange={handleChange}
              disabled={form.visualMode === 'layer'}
              className="input w-full disabled:bg-stone-100 disabled:text-stone-400"
            />
          </label>
          <label className="flex items-end gap-2 text-sm">
            <input
              type="checkbox"
              name="supportsPartialArea"
              checked={form.supportsPartialArea}
              onChange={handleChange}
              className="h-5 w-5 accent-yellow-400"
            />
            Permite mitades
          </label>
          <h3 className="border-t border-stone-200 pt-4 text-sm font-bold uppercase tracking-wide text-stone-500 md:col-span-3">Imágenes del insumo</h3>
          <label className="space-y-1 md:col-span-3">
            <span className="text-sm font-medium">URL imagen sobre la pizza</span>
            <input
              name="imageUrl"
              value={form.imageUrl}
              onChange={handleChange}
              className="input w-full"
            />
          </label>
          <label className="space-y-1 md:col-span-3">
            <span className="text-sm font-medium">Imagen sobre la pizza (PNG/WebP transparente)</span>
            <span className="block text-xs text-stone-500">Se usa como capa o como topping distribuido sobre la masa.</span>
            <input
              ref={imageInputRef}
              type="file"
              accept="image/png,image/webp"
              onChange={(e) => setImageFile(e.target.files?.[0] || null)}
              className="block w-full text-sm file:mr-4 file:rounded-full file:border-0 file:bg-yellow-400 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-stone-800 hover:file:bg-yellow-300"
            />
            {imageFile && (
              <p className="text-xs text-stone-500">
                Archivo seleccionado: {imageFile.name}
              </p>
            )}
            {renderPreviewUrl && <img src={renderPreviewUrl} alt="Vista previa sobre la pizza" className="mt-2 h-24 w-24 rounded-md bg-stone-100 object-contain" />}
          </label>
          <label className="space-y-1 md:col-span-3">
            <span className="text-sm font-medium">URL imagen para selector</span>
            <input
              name="selectorImageUrl"
              value={form.selectorImageUrl}
              onChange={handleChange}
              className="input w-full"
            />
          </label>
          <label className="space-y-1 md:col-span-3">
            <span className="text-sm font-medium">Imagen para selector (JPG/PNG/WebP)</span>
            <span className="block text-xs text-stone-500">Debe representar el ingrediente de forma reconocible en los botones. Si falta, se usará la imagen de pizza.</span>
            <input
              ref={selectorImageInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => setSelectorImageFile(e.target.files?.[0] || null)}
              className="block w-full text-sm file:mr-4 file:rounded-full file:border-0 file:bg-yellow-400 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-stone-800 hover:file:bg-yellow-300"
            />
            {selectorImageFile && (
              <p className="text-xs text-stone-500">Archivo seleccionado: {selectorImageFile.name}</p>
            )}
            {selectorPreviewUrl && <img src={selectorPreviewUrl} alt="Vista previa para selector" className="mt-2 h-24 w-24 rounded-md bg-stone-100 object-contain" />}
          </label>
        </div>

        {currentMargin && (
          <p className={`rounded-md p-3 text-sm ${currentMargin.value < 0 ? 'bg-red-100 font-semibold text-red-700' : 'bg-stone-100 text-stone-700'}`}>
            Margen estimado: PEN {currentMargin.value.toFixed(2)} (
            {(currentMargin.percent * 100).toFixed(1)}%)
          </p>
        )}

        <div className="flex flex-wrap gap-6">
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              name="isAvailable"
              checked={form.isAvailable}
              onChange={handleChange}
              className="h-5 w-5 accent-yellow-400"
            />
            Disponible
          </label>
          <label className="flex items-center gap-2 text-sm">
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

        <div className="-mx-5 -mb-5 flex justify-end gap-3 border-t border-stone-200 bg-white px-5 py-4 sm:-mx-6 sm:-mb-6 sm:px-6">
          <Button disabled={status === 'saving'} type="small">
            {status === 'saving' ? 'Guardando...' : 'Guardar insumo'}
          </Button>
          <button type="button" onClick={resetForm} className="rounded-full border border-stone-300 px-4 py-2 text-sm font-semibold">Cancelar</button>
        </div>
      </form>
      </div>
      )}

      <div className="mb-4 flex gap-2">
        <label className="relative min-w-0 flex-1">
          <span className="sr-only">Buscar insumos</span>
          <FiSearch className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
          <input type="search" value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} placeholder="Buscar insumo por nombre" className="w-full rounded-md border border-stone-300 bg-white py-3 pl-10 pr-4 text-sm focus:border-stone-950 focus:outline-none focus:ring-1 focus:ring-stone-950" />
        </label>
      </div>

      <div className="mb-5 flex flex-wrap gap-3">
        <select
          name="category"
          value={filters.category}
          onChange={handleFilterChange}
          className="rounded-full border border-stone-200 px-4 py-2 text-sm"
        >
          <option value="">Todas las categorias</option>
          {categories.map(([value, label]) => (
            <option value={value} key={value}>
              {label}
            </option>
          ))}
        </select>
        <select
          name="status"
          value={filters.status}
          onChange={handleFilterChange}
          className="rounded-full border border-stone-200 px-4 py-2 text-sm"
        >
          <option value="all">Todos los estados</option>
          <option value="available">Disponibles</option>
          <option value="unavailable">Agotados</option>
          <option value="inactive">Inactivos</option>
        </select>
      </div>

      {error && !isModalOpen && <p className="mb-4 rounded-md bg-red-100 p-3 text-sm text-red-700">{error}</p>}

      {status === 'loading' ? (
        <p className="text-sm text-stone-500">Cargando insumos...</p>
      ) : visibleIngredients.length === 0 ? (
        <p className="rounded-md border border-stone-200 bg-white p-5 text-sm text-stone-500">No encontramos insumos con estos criterios.</p>
      ) : (
        <>
        <div className="space-y-3 md:hidden">
          {visibleIngredients.map((ingredient) => (
            <article key={ingredient.id} className="rounded-md border border-stone-200 bg-white p-4 shadow-sm">
              <div className="flex gap-3">
                {ingredient.selectorImageUrl || ingredient.imageUrl ? <img src={ingredient.selectorImageUrl || ingredient.imageUrl} alt={ingredient.name} className="h-20 w-20 shrink-0 rounded-md bg-stone-100 object-contain" /> : <div className="grid h-20 w-20 shrink-0 place-items-center rounded-md bg-stone-100 text-xs text-stone-400">Sin img</div>}
                <div className="min-w-0 flex-1"><div className="flex items-start justify-between gap-2"><div><h2 className="font-semibold">{ingredient.name}</h2><p className="text-xs text-stone-500">{formatCategory(ingredient.category)}</p></div><p className="font-bold">{formatCurrency(ingredient.pricePerPortion)}</p></div><div className="mt-2"><IngredientStatus ingredient={ingredient} /></div></div>
              </div>
              <div className="my-3 grid grid-cols-2 gap-2 text-xs"><p><span className="text-stone-400">Porción</span><br /><strong>{ingredient.portionQuantity} {ingredient.unit}</strong></p><p><span className="text-stone-400">Máximo</span><br /><strong>{ingredient.maxPortions}</strong></p><p><span className="text-stone-400">Costo</span><br /><strong>{formatCurrency(ingredient.costPerPortion)}</strong></p><p><span className="text-stone-400">Margen</span><br /><strong className={ingredient.margin < 0 ? 'text-red-600' : 'text-green-700'}>{formatCurrency(ingredient.margin)} · {(ingredient.marginPercent * 100).toFixed(1)}%</strong></p></div>
              <div className="grid grid-cols-3 gap-2 border-t border-stone-200 pt-3">
                <button type="button" onClick={() => startEdit(ingredient)} className="inline-flex items-center justify-center gap-1 rounded-md bg-blue-50 px-2 py-2 text-xs font-semibold text-blue-700"><FiEdit2 /> Editar</button>
                <button type="button" onClick={() => toggleAvailability(ingredient)} className="inline-flex items-center justify-center gap-1 rounded-md bg-amber-50 px-2 py-2 text-xs font-semibold text-amber-800">{ingredient.isAvailable ? <FiPackage /> : <FiCheckCircle />}{ingredient.isAvailable ? 'Agotar' : 'Disponible'}</button>
                <button type="button" onClick={() => toggleActive(ingredient)} className="inline-flex items-center justify-center gap-1 rounded-md bg-stone-100 px-2 py-2 text-xs font-semibold text-stone-700">{ingredient.isActive ? <FiEyeOff /> : <FiEye />}{ingredient.isActive ? 'Desactivar' : 'Activar'}</button>
              </div>
            </article>
          ))}
        </div>

        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[860px] border-collapse text-sm">
            <thead>
              <tr className="border-b text-left">
                <th className="py-3 pr-4">Insumo</th>
                <th className="py-3 pr-4">Categoria</th>
                <th className="py-3 pr-4">Porcion</th>
                <th className="py-3 pr-4">Costo</th>
                <th className="py-3 pr-4">Venta</th>
                <th className="py-3 pr-4">Margen</th>
                <th className="py-3 pr-4">Estado</th>
                <th className="py-3 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {visibleIngredients.map((ingredient) => (
                <tr key={ingredient.id} className="border-b align-top">
                  <td className="py-3 pr-4">
                    <div className="flex items-center gap-3">
                      {ingredient.selectorImageUrl || ingredient.imageUrl ? (
                        <img
                          src={ingredient.selectorImageUrl || ingredient.imageUrl}
                          alt={ingredient.name}
                          className="h-12 w-12 rounded bg-stone-100 object-contain"
                        />
                      ) : (
                        <div className="flex h-12 w-12 items-center justify-center rounded bg-stone-100 text-xs text-stone-500">
                          Sin img
                        </div>
                      )}
                      <div>
                        <p className="font-semibold">{ingredient.name}</p>
                        <p className="text-xs text-stone-500">
                          {ingredient.selectorImageUrl ? 'Selector propio' : 'Selector usa imagen de pizza'}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 pr-4">
                    {formatCategory(ingredient.category)}
                  </td>
                  <td className="py-3 pr-4">
                    {ingredient.portionQuantity} {ingredient.unit}
                  </td>
                  <td className="py-3 pr-4">{formatCurrency(ingredient.costPerPortion)}</td>
                  <td className="py-3 pr-4">{formatCurrency(ingredient.pricePerPortion)}</td>
                  <td className={`py-3 pr-4 font-semibold ${ingredient.margin < 0 ? 'text-red-600' : 'text-green-700'}`}>{formatCurrency(ingredient.margin)} ({(ingredient.marginPercent * 100).toFixed(1)}%)</td>
                  <td className="py-3 pr-4"><IngredientStatus ingredient={ingredient} /></td>
                  <td className="py-3 text-right">
                    <div className="flex justify-end gap-2">
                      <IngredientIconAction label={`Editar ${ingredient.name}`} onClick={() => startEdit(ingredient)} tone="blue"><FiEdit2 /></IngredientIconAction>
                      <IngredientIconAction label={ingredient.isAvailable ? `Marcar ${ingredient.name} como agotado` : `Marcar ${ingredient.name} como disponible`} onClick={() => toggleAvailability(ingredient)} tone={ingredient.isAvailable ? 'amber' : 'green'}>{ingredient.isAvailable ? <FiPackage /> : <FiCheckCircle />}</IngredientIconAction>
                      <IngredientIconAction label={ingredient.isActive ? `Desactivar ${ingredient.name}` : `Activar ${ingredient.name}`} onClick={() => toggleActive(ingredient)}>{ingredient.isActive ? <FiEyeOff /> : <FiEye />}</IngredientIconAction>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        </>
      )}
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

export default AdminIngredients;
