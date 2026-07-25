import { useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { Link, redirect, useNavigate } from 'react-router-dom';
import {
  FiCamera,
  FiEdit3,
  FiGlobe,
  FiList,
  FiMoreVertical,
  FiShoppingCart,
  FiTrash2,
  FiX,
} from 'react-icons/fi';
import {
  deleteMySavedPizza,
  getMySavedPizzas,
  updateMySavedPizzaPublication,
  uploadMyPizzaRealPhoto,
} from '../../services/apiCustomerPizzas';
import { getMyOrders } from '../../services/apiRestaurant';
import { getCurrentCustomer, getStoredCustomer } from '../../services/apiCustomerAuth';
import { formatCurrency } from '../../utils/helpers';
import { addItem } from '../cart/cartSlice';
import PizzaRecipePreview from '../community/PizzaRecipePreview';
import { recipeItemLabel } from '../../utils/recipeDisplay';

function createCartItemFromSavedPizza(pizza) {
  return {
    pizzaId: `custom-${pizza.id}-${Date.now()}`,
    isCustom: true,
    savedPizzaId: pizza.id,
    savedPizzaName: pizza.name,
    name: pizza.name,
    baseName: pizza.baseName,
    quantity: 1,
    unitPrice: pizza.estimatedPrice,
    totalPrice: pizza.estimatedPrice,
    customRecipe: pizza.recipe,
  };
}

function Modal({ title, eyebrow, onClose, children, size = 'max-w-xl' }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end bg-stone-950/75 sm:items-center sm:justify-center sm:p-6" role="dialog" aria-modal="true" aria-label={title}>
      <div className={`flex max-h-[90vh] w-full flex-col border-[3px] border-stone-950 bg-[#fff8e8] shadow-[8px_8px_0_#d7261e] ${size}`}>
        <header className="flex items-center justify-between gap-4 border-b-[3px] border-stone-950 bg-[#f9bd16] px-4 py-3">
          <div><p className="text-[9px] font-black uppercase tracking-[0.18em]">{eyebrow}</p><h2 className="cn-display text-3xl uppercase italic leading-none">{title}</h2></div>
          <button type="button" onClick={onClose} className="grid h-10 w-10 place-items-center border-2 border-stone-950 bg-white text-xl" aria-label="Cerrar"><FiX /></button>
        </header>
        <div className="overflow-y-auto p-4 sm:p-5">{children}</div>
      </div>
    </div>
  );
}

function RecipeModal({ pizza, onClose }) {
  return (
    <Modal title={pizza.name} eyebrow="Receta guardada" onClose={onClose}>
      <div className="grid gap-5 sm:grid-cols-[180px_1fr]">
        <div className="border-[3px] border-stone-950 bg-[#f9bd16] p-3"><PizzaRecipePreview recipe={pizza.recipe} /></div>
        <div>
          <p className="text-xs font-black uppercase">{pizza.recipe.size.name} · {pizza.recipe.size.diameterCm} cm · {pizza.recipe.size.slices} tajadas</p>
          <ul className="mt-3 divide-y-2 divide-stone-300 border-y-2 border-stone-950 text-xs">
            {pizza.recipe.items.map((item) => (
              <li key={`${item.ingredientId}-${item.area}`} className="flex justify-between gap-3 py-2">
                <span><strong>{recipeItemLabel(item)}</strong><span className="block text-stone-500">{item.areaLabel}</span></span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Modal>
  );
}

function PhotoModal({ pizza, deliveredOrder, uploading, onUpload, onClose }) {
  const statusLabel = pizza.realPhotoStatus === 'approved'
    ? 'Foto aprobada'
    : pizza.realPhotoStatus === 'pending'
      ? 'Foto en revisión'
      : pizza.realPhotoStatus === 'rejected'
        ? 'Foto rechazada'
        : 'Sin foto real';
  return (
    <Modal title={pizza.name} eyebrow="Foto real" onClose={onClose}>
      {pizza.realPhotoUrl ? (
        <img src={pizza.realPhotoUrl} alt={`Foto real de ${pizza.name}`} className="aspect-video w-full border-[3px] border-stone-950 object-cover" />
      ) : (
        <div className="grid aspect-video place-items-center border-[3px] border-dashed border-stone-400 bg-white text-5xl text-stone-400"><FiCamera /></div>
      )}
      <p className="mt-4 text-xs font-black uppercase">{statusLabel}</p>
      {deliveredOrder ? (
        <label className="mt-4 inline-flex cursor-pointer items-center gap-2 border-[3px] border-stone-950 bg-[#f9bd16] px-4 py-3 text-xs font-black uppercase shadow-[3px_3px_0_#111312]">
          <FiCamera /> {uploading ? 'Subiendo...' : pizza.realPhotoKey ? 'Cambiar foto' : 'Tomar o elegir foto'}
          <input type="file" accept="image/jpeg,image/png,image/webp" capture="environment" disabled={uploading} onChange={(event) => onUpload(event.target.files?.[0])} className="sr-only" />
        </label>
      ) : (
        <p className="mt-2 text-sm text-stone-500">Podrás subir una foto cuando esta pizza forme parte de un pedido entregado.</p>
      )}
    </Modal>
  );
}

function PublicationModal({ pizza, customer, saving, onSave, onClose }) {
  const [description, setDescription] = useState(pizza.publicDescription || '');
  const hasPublicName = String(customer?.publicName || '').trim().length >= 2;
  const hasApprovedPhoto = Boolean(pizza.realPhotoKey && pizza.realPhotoStatus === 'approved');
  const canPublish = hasPublicName && hasApprovedPhoto;
  return (
    <Modal title={pizza.name} eyebrow={pizza.isPublic ? 'Gestionar publicación' : 'Publicar en comunidad'} onClose={onClose}>
      <div className="grid gap-2 border-2 border-stone-950 bg-white p-3 text-xs font-bold">
        <p className={hasPublicName ? 'text-green-700' : 'text-red-700'}>
          {hasPublicName ? '✓' : '×'} Nombre público: {hasPublicName ? customer.publicName : 'pendiente'}
          {!hasPublicName && <Link to="/account/profile" className="ml-2 font-black uppercase underline">Completar perfil</Link>}
        </p>
        <p className={hasApprovedPhoto ? 'text-green-700' : 'text-red-700'}>
          {hasApprovedPhoto ? '✓ Foto real aprobada' : '× Necesitas una foto real aprobada'}
        </p>
      </div>
      <label className="mt-4 block text-xs font-black uppercase">
        Descripción pública
        <textarea value={description} onChange={(event) => setDescription(event.target.value)} maxLength="280" rows="4" placeholder="Cuenta qué hace especial a tu creación..." className="mt-2 w-full resize-none border-2 border-stone-950 bg-white px-3 py-3 text-sm font-normal normal-case" />
      </label>
      <p className="mt-2 text-right text-[10px] font-bold text-stone-500">{description.length}/280</p>
      <div className="mt-5 flex flex-wrap gap-3">
        <button type="button" disabled={saving || (!pizza.isPublic && !canPublish)} onClick={() => onSave({ isPublic: true, publicDescription: description })} className="border-[3px] border-stone-950 bg-[#f9bd16] px-4 py-3 text-xs font-black uppercase shadow-[3px_3px_0_#111312] disabled:cursor-not-allowed disabled:opacity-40">{saving ? 'Guardando...' : pizza.isPublic ? 'Guardar cambios' : 'Publicar pizza'}</button>
        {pizza.isPublic && <button type="button" disabled={saving} onClick={() => onSave({ isPublic: false })} className="border-2 border-stone-950 bg-white px-4 py-3 text-xs font-black uppercase text-[#d7261e] disabled:opacity-50">Retirar publicación</button>}
      </div>
    </Modal>
  );
}

function SavedPizzaCard({ pizza, photoOrder, menuOpen, onToggleMenu, onAction }) {
  const photoLabel = pizza.realPhotoStatus === 'approved' ? 'Foto aprobada' : pizza.realPhotoStatus === 'pending' ? 'Foto en revisión' : pizza.realPhotoStatus === 'rejected' ? 'Foto rechazada' : 'Sin foto';
  const photoColor = pizza.realPhotoStatus === 'approved' ? 'bg-green-100 text-green-800' : pizza.realPhotoStatus === 'pending' ? 'bg-yellow-100 text-yellow-900' : pizza.realPhotoStatus === 'rejected' ? 'bg-red-100 text-red-800' : 'bg-stone-200 text-stone-700';
  return (
    <article className="relative grid grid-cols-[88px_1fr] items-center gap-3 border-[3px] border-stone-950 bg-[#fff8e8] p-3 shadow-[5px_5px_0_#111312] sm:grid-cols-[116px_1fr_auto] sm:gap-4 sm:p-4">
      <div className="aspect-square overflow-hidden border-[3px] border-stone-950 bg-[#f9bd16]">
        {pizza.realPhotoUrl ? <img src={pizza.realPhotoUrl} alt={pizza.name} className="h-full w-full object-cover" /> : <div className="p-2"><PizzaRecipePreview recipe={pizza.recipe} /></div>}
      </div>
      <div className="min-w-0">
        <div>
          <h2 className="cn-display truncate text-3xl uppercase italic leading-none">{pizza.name}</h2>
          <p className="mt-1 text-xs font-semibold text-stone-500">
            {pizza.recipe.size.name}
            <span className="sm:hidden"> - <span className="font-black text-[#d7261e]">{formatCurrency(pizza.estimatedPrice)}</span></span>
            <span className="hidden sm:inline"> · {pizza.recipe.size.diameterCm} cm · {pizza.recipe.size.slices} tajadas</span>
          </p>
          <p className="mt-2 hidden text-xs font-black text-[#d7261e] sm:block">{formatCurrency(pizza.estimatedPrice)}</p>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <span className={`border-2 border-stone-950 px-2 py-1 text-[9px] font-black uppercase ${pizza.isPublic ? 'bg-green-500 text-white' : 'bg-stone-200'}`}>{pizza.isPublic ? 'Publicada' : 'Privada'}</span>
          <span className={`border-2 border-stone-950 px-2 py-1 text-[9px] font-black uppercase ${photoColor}`}>{photoLabel}</span>
          {!photoOrder && !pizza.realPhotoKey && <span className="hidden px-2 py-1 text-[9px] font-bold text-stone-500 sm:inline">Foto después de la entrega</span>}
        </div>
      </div>
      <div className="col-span-2 flex items-center justify-between border-t-2 border-stone-300 pt-3 sm:col-span-1 sm:justify-end sm:border-l-2 sm:border-t-0 sm:pl-4 sm:pt-0">
        <div className="flex items-center gap-1">
          <button type="button" title="Agregar al carrito" onClick={() => onAction('cart')} className="saved-pizza-action bg-[#f9bd16]" aria-label="Agregar al carrito"><FiShoppingCart /></button>
          <button type="button" title="Crear una variante" onClick={() => onAction('variant')} className="saved-pizza-action bg-white" aria-label={`Crear una variante de ${pizza.name}`}><FiEdit3 /></button>
          <button type="button" title="Ver receta" onClick={() => onAction('recipe')} className="saved-pizza-action bg-white" aria-label="Ver receta"><FiList /></button>
          <button type="button" title="Gestionar foto" onClick={() => onAction('photo')} className="saved-pizza-action bg-white" aria-label="Gestionar foto"><FiCamera /></button>
          <button type="button" title="Gestionar publicación" onClick={() => onAction('publication')} className={`saved-pizza-action ${pizza.isPublic ? 'bg-green-500 text-white' : 'bg-white'}`} aria-label="Gestionar publicación"><FiGlobe /></button>
        </div>
        <div className="relative ml-2">
          <button type="button" title="Más acciones" onClick={onToggleMenu} className="saved-pizza-action bg-white" aria-label="Más acciones" aria-expanded={menuOpen}><FiMoreVertical /></button>
          {menuOpen && <div className="absolute bottom-full right-0 z-20 mb-2 w-40 border-2 border-stone-950 bg-white p-1 shadow-[3px_3px_0_#111312]"><button type="button" onClick={() => onAction('delete')} className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-black uppercase text-[#d7261e] hover:bg-red-50"><FiTrash2 /> Eliminar</button></div>}
        </div>
      </div>
    </article>
  );
}

function CustomerSavedPizzas() {
  const [pizzas, setPizzas] = useState([]);
  const [orders, setOrders] = useState([]);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [activeModal, setActiveModal] = useState(null);
  const [openMenuId, setOpenMenuId] = useState(null);
  const [savingId, setSavingId] = useState(null);
  const [uploadingId, setUploadingId] = useState(null);
  const [customer] = useState(() => getStoredCustomer());
  const dispatch = useDispatch();
  const navigate = useNavigate();

  useEffect(() => { loadPizzas(); }, []);

  async function loadPizzas() {
    try {
      setStatus('loading');
      const [nextPizzas, nextOrders] = await Promise.all([getMySavedPizzas(), getMyOrders()]);
      setPizzas(nextPizzas);
      setOrders(nextOrders);
      setStatus('idle');
    } catch (err) {
      setError(err.message);
      setStatus('error');
    }
  }

  function deliveredOrderForPizza(pizza) {
    return orders.find((order) => order.status === 'delivered' && order.cart.some((item) => Number(item.savedPizzaId) === Number(pizza.id) || (item.isCustom && JSON.stringify(item.customRecipe) === JSON.stringify(pizza.recipe))));
  }

  function addToCart(pizza) {
    dispatch(addItem(createCartItemFromSavedPizza(pizza)));
    setNotice(`${pizza.name} agregada al carrito`);
    window.setTimeout(() => setNotice(''), 1800);
  }

  async function uploadPhoto(pizza, file) {
    if (!file) return;
    const order = deliveredOrderForPizza(pizza);
    if (!order) return setError('La foto se habilita cuando esta pizza forma parte de un pedido entregado.');
    try {
      setUploadingId(pizza.id);
      const updated = await uploadMyPizzaRealPhoto(pizza.id, order.id, file);
      setPizzas((current) => current.map((item) => item.id === updated.id ? updated : item));
      setActiveModal({ type: 'photo', pizza: updated });
    } catch (err) { setError(err.message); } finally { setUploadingId(null); }
  }

  async function savePublication(pizza, payload) {
    try {
      setSavingId(pizza.id);
      const updated = await updateMySavedPizzaPublication(pizza.id, payload);
      setPizzas((current) => current.map((item) => item.id === updated.id ? { ...item, ...updated } : item));
      setActiveModal(null);
      setNotice(payload.isPublic ? 'Publicación actualizada' : 'Pizza retirada de la comunidad');
      window.setTimeout(() => setNotice(''), 1800);
    } catch (err) { setError(err.message); } finally { setSavingId(null); }
  }

  async function removePizza(pizza) {
    try {
      setSavingId(pizza.id);
      await deleteMySavedPizza(pizza.id);
      setPizzas((current) => current.filter((item) => item.id !== pizza.id));
      setActiveModal(null);
    } catch (err) { setError(err.message); } finally { setSavingId(null); }
  }

  function handleAction(type, pizza) {
    setOpenMenuId(null);
    if (type === 'cart') return addToCart(pizza);
    if (type === 'variant') {
      navigate('/builder', {
        state: {
          recipeFromOrder: pizza.recipe,
          suggestedName: `${pizza.name} variante`,
          recipeSourceLabel: pizza.name,
        },
      });
      return;
    }
    setActiveModal({ type, pizza });
  }

  return (
    <div className="cn-paper min-h-full px-4 py-8">
      <div className="mx-auto max-w-5xl">
        <Link to="/account/orders" className="text-xs font-black uppercase text-[#1779a8] underline">← Mis pedidos</Link>
        <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
          <div><h1 className="cn-display text-5xl uppercase italic leading-none">Mis pizzas</h1><p className="mt-2 text-sm font-semibold text-stone-500">Tus creaciones guardadas, listas para pedir o compartir.</p></div>
          <Link to="/builder" className="border-[3px] border-stone-950 bg-[#f9bd16] px-4 py-3 text-xs font-black uppercase shadow-[3px_3px_0_#111312]">Crear otra pizza</Link>
        </div>

        {error && <p className="mt-5 border-2 border-red-700 bg-red-100 p-3 text-sm font-bold text-red-700">{error}</p>}
        {notice && <p className="fixed bottom-5 left-1/2 z-40 -translate-x-1/2 border-[3px] border-stone-950 bg-[#f9bd16] px-5 py-3 text-xs font-black uppercase shadow-[4px_4px_0_#111312]" role="status">{notice}</p>}

        {status === 'loading' ? <p className="mt-8 text-sm font-semibold text-stone-500">Cargando pizzas...</p> : pizzas.length === 0 ? (
          <div className="mt-8 border-[3px] border-stone-950 bg-white p-6 shadow-[5px_5px_0_#111312]"><p className="text-sm font-semibold">Todavía no tienes pizzas guardadas.</p></div>
        ) : (
          <div className="mt-8 grid gap-5">
            {pizzas.map((pizza) => <SavedPizzaCard key={pizza.id} pizza={pizza} photoOrder={deliveredOrderForPizza(pizza)} menuOpen={openMenuId === pizza.id} onToggleMenu={() => setOpenMenuId((current) => current === pizza.id ? null : pizza.id)} onAction={(type) => handleAction(type, pizza)} />)}
          </div>
        )}
      </div>

      {activeModal?.type === 'recipe' && <RecipeModal pizza={activeModal.pizza} onClose={() => setActiveModal(null)} />}
      {activeModal?.type === 'photo' && <PhotoModal pizza={activeModal.pizza} deliveredOrder={deliveredOrderForPizza(activeModal.pizza)} uploading={uploadingId === activeModal.pizza.id} onUpload={(file) => uploadPhoto(activeModal.pizza, file)} onClose={() => setActiveModal(null)} />}
      {activeModal?.type === 'publication' && <PublicationModal pizza={activeModal.pizza} customer={customer} saving={savingId === activeModal.pizza.id} onSave={(payload) => savePublication(activeModal.pizza, payload)} onClose={() => setActiveModal(null)} />}
      {activeModal?.type === 'delete' && <Modal title="Eliminar pizza" eyebrow="Confirmación" onClose={() => setActiveModal(null)}><p className="text-sm font-semibold">¿Quieres eliminar <strong>{activeModal.pizza.name}</strong>? También dejará de aparecer en la comunidad.</p><div className="mt-5 flex gap-3"><button type="button" disabled={savingId === activeModal.pizza.id} onClick={() => removePizza(activeModal.pizza)} className="border-[3px] border-stone-950 bg-[#d7261e] px-4 py-3 text-xs font-black uppercase text-white disabled:opacity-50">Eliminar</button><button type="button" onClick={() => setActiveModal(null)} className="border-2 border-stone-950 bg-white px-4 py-3 text-xs font-black uppercase">Cancelar</button></div></Modal>}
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

export default CustomerSavedPizzas;
