import { useState } from 'react';
import { Link, redirect, useLoaderData, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { FiArrowRight, FiCreditCard, FiEdit3, FiRefreshCw, FiSave, FiX } from 'react-icons/fi';
import { getCurrentCustomer } from '../../services/apiCustomerAuth';
import { getMyOrders } from '../../services/apiRestaurant';
import { createMySavedPizzaFromOrder, getMySavedPizzas } from '../../services/apiCustomerPizzas';
import { replaceCart } from '../cart/cartSlice';
import { formatCurrency, formatDate, formatOrderStatus, formatPaymentStatus } from '../../utils/helpers';

function orderStatusClass(status) {
  if (status === 'delivered') return 'bg-green-500 text-white';
  if (status === 'cancelled') return 'bg-[#d7261e] text-white';
  if (status === 'preparing' || status === 'ready') return 'bg-[#1779a8] text-white';
  return 'bg-[#f9bd16] text-stone-950';
}

function paymentStatusClass(status) {
  if (status === 'verified' || status === 'paid') return 'bg-green-100 text-green-800';
  if (status === 'rejected') return 'bg-red-100 text-red-800';
  return 'bg-stone-200 text-stone-700';
}

function itemOrigin(item) {
  if (item.sharedPizzaSlug || item.originalCreatorId) return 'Comunidad';
  if (item.isCustom || item.customRecipe) return 'Tu creación';
  return 'Carta';
}

function ingredientNames(recipe) {
  return [...new Set((recipe?.items || []).map((item) => item.name).filter(Boolean))].join(', ') || 'Sin ingredientes registrados';
}

function CustomerOrders() {
  const { orders, savedPizzas: initialSavedPizzas } = useLoaderData();
  const [savedPizzas, setSavedPizzas] = useState(initialSavedPizzas);
  const [draftNames, setDraftNames] = useState({});
  const [savingItemId, setSavingItemId] = useState(null);
  const [message, setMessage] = useState('');
  const [recoveryOrder, setRecoveryOrder] = useState(null);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  function repeatOrder(order) {
    dispatch(replaceCart(order.cart.map((item) => ({
      ...item,
      totalPrice: item.unitPrice * item.quantity,
    }))));
    navigate('/cart');
  }

  function recoverablePizzasForOrder(order) {
    if (order.status !== 'delivered') return [];
    return order.cart
      .filter((item) => item.isCustom && item.customRecipe)
      .map((item) => ({
        order,
        item,
        pizza: savedPizzas.find((pizza) =>
          Number(pizza.id) === Number(item.savedPizzaId) ||
          JSON.stringify(pizza.recipe) === JSON.stringify(item.customRecipe),
        ),
      }))
      .filter((entry) => !entry.pizza);
  }

  function entryKey(entry) {
    return `${entry.order.id}:${entry.item.pizzaId}`;
  }

  async function saveFromOrder(entry) {
    const key = entryKey(entry);
    const name = String(draftNames[key] || entry.item.savedPizzaName || entry.item.name || '').trim();
    try {
      setSavingItemId(key);
      setMessage('');
      const { data: savedPizza, reused } = await createMySavedPizzaFromOrder({
        orderId: entry.order.id,
        itemId: entry.item.pizzaId,
        name,
      });
      setSavedPizzas((current) => current.some((pizza) => pizza.id === savedPizza.id) ? current : [savedPizza, ...current]);
      setMessage(reused ? 'Esta receta ya estaba guardada en Mis pizzas.' : 'Pizza guardada. Ahora puedes gestionar su foto en Mis pizzas.');
    } catch (err) {
      setMessage(err.message);
    } finally {
      setSavingItemId(null);
    }
  }

  function editInBuilder(entry) {
    navigate('/builder', {
      state: {
        recipeFromOrder: entry.item.customRecipe,
        suggestedName: `${entry.item.savedPizzaName || entry.item.name || 'Mi pizza'} mejorada`,
        sourceOrderId: entry.order.id,
      },
    });
  }

  return (
    <div className="cn-paper min-h-full px-4 py-8">
      <div className="mx-auto max-w-5xl">
      <div className="mb-7">
        <p className="text-xs font-black uppercase tracking-[0.18em] text-[#d7261e]">Historial de compras</p>
        <h1 className="cn-display mt-1 text-5xl uppercase italic leading-none">Mis pedidos</h1>
        <p className="mt-2 text-sm font-semibold text-stone-500">Revisa el estado, sigue la entrega o vuelve a pedir tus favoritos.</p>
      </div>

      {orders.length === 0 ? (
        <div className="border-[3px] border-stone-950 bg-[#fff8e8] p-6 shadow-[5px_5px_0_#111312]">
          <p className="text-sm text-stone-600">Aún no tienes pedidos guardados.</p>
          <Link to="/carta" className="mt-4 inline-block border-2 border-stone-950 bg-[#f9bd16] px-4 py-3 text-xs font-black uppercase">Ver carta</Link>
        </div>
      ) : (
        <div className="grid gap-4">
          {message && <p className="border-2 border-stone-950 bg-[#f9bd16] p-3 text-sm font-semibold">{message}</p>}
          {orders.map((order) => {
            const recoverablePizzas = recoverablePizzasForOrder(order);
            return (
            <article key={order.id} className="grid gap-4 border-[3px] border-stone-950 bg-[#fff8e8] p-4 shadow-[5px_5px_0_#111312] sm:grid-cols-[minmax(240px,1.2fr)_minmax(260px,1.2fr)_auto] sm:items-center">
              <div className="min-w-0">
                <p className="text-[9px] font-black uppercase tracking-[0.16em] text-stone-500">Pedido</p>
                <h2 className="cn-display mt-1 text-3xl uppercase leading-none">{order.id}</h2>
                <p className="mt-2 text-[11px] font-semibold text-stone-500">{formatDate(order.createdAt)}</p>
                <ul className="mt-3 space-y-1.5 border-t-2 border-stone-300 pt-3">
                  {order.cart.slice(0, 2).map((item, index) => (
                    <li key={`${item.pizzaId || item.name}-${index}`} className="flex min-w-0 items-center gap-2 text-xs">
                      <span className="shrink-0 font-black">{Math.max(1, Number(item.quantity) || 1)}×</span>
                      <span className="min-w-0 flex-1 truncate font-bold" title={item.savedPizzaName || item.name}>{item.savedPizzaName || item.name}</span>
                      <span className="shrink-0 border border-stone-950 bg-white px-1.5 py-0.5 text-[8px] font-black uppercase">{itemOrigin(item)}</span>
                    </li>
                  ))}
                  {order.cart.length > 2 && <li className="text-[10px] font-black uppercase text-stone-500">+{order.cart.length - 2} {order.cart.length - 2 === 1 ? 'producto más' : 'productos más'}</li>}
                </ul>
              </div>

              <div className="grid grid-cols-2 gap-3 border-y-2 border-stone-300 py-3 sm:border-x-2 sm:border-y-0 sm:px-5 sm:py-0">
                <div>
                  <span className={`inline-flex border-2 border-stone-950 px-2 py-1 text-[9px] font-black uppercase ${orderStatusClass(order.status)}`}>{formatOrderStatus(order.status)}</span>
                </div>
                <div className="text-right sm:text-left">
                  <span className={`inline-flex border-2 border-stone-950 px-2 py-1 text-[9px] font-black uppercase ${paymentStatusClass(order.paymentStatus)}`}>{formatPaymentStatus(order.paymentStatus)}</span>
                  <p className="mt-2 flex items-center justify-end gap-1 text-sm font-black text-[#d7261e] sm:justify-start"><FiCreditCard /> {formatCurrency(order.orderPrice + order.priorityPrice)}</p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 sm:justify-end">
                {recoverablePizzas.length > 0 && (
                  <button type="button" onClick={() => setRecoveryOrder(order)} title="Guardar pizzas personalizadas" aria-label={`Guardar pizzas personalizadas del pedido ${order.id}`} className="saved-pizza-action relative bg-[#1779a8] text-white">
                    <FiSave />
                    <span className="absolute -right-2 -top-2 grid h-5 min-w-5 place-items-center rounded-full border-2 border-stone-950 bg-[#d7261e] px-1 text-[8px] font-black text-white">{recoverablePizzas.length}</span>
                  </button>
                )}
                <button type="button" onClick={() => repeatOrder(order)} title="Repetir pedido" aria-label={`Repetir pedido ${order.id}`} className="saved-pizza-action bg-[#f9bd16]"><FiRefreshCw /></button>
                <Link to={`/order/${order.id}`} title="Ver seguimiento" aria-label={`Ver seguimiento del pedido ${order.id}`} className="saved-pizza-action bg-white"><FiArrowRight /></Link>
              </div>
            </article>
            );
          })}
        </div>
      )}
      </div>

      {recoveryOrder && recoverablePizzasForOrder(recoveryOrder).length > 0 && (
        <div className="fixed inset-0 z-50 flex items-end bg-stone-950/75 backdrop-blur-sm sm:items-center sm:justify-center sm:p-6" role="dialog" aria-modal="true" aria-labelledby="recovery-modal-title" onClick={() => setRecoveryOrder(null)}>
          <div className="flex max-h-[90vh] w-full max-w-4xl flex-col border-[3px] border-stone-950 bg-[#fff8e8] shadow-[8px_8px_0_#d7261e]" onClick={(event) => event.stopPropagation()}>
            <header className="flex items-center justify-between gap-4 border-b-[3px] border-stone-950 bg-[#f9bd16] px-4 py-3">
              <div>
                <p className="text-[9px] font-black uppercase tracking-[0.18em]">Pedido {recoveryOrder.id}</p>
                <h2 id="recovery-modal-title" className="cn-display text-3xl uppercase italic leading-none">Guardar mis pizzas</h2>
              </div>
              <button type="button" onClick={() => setRecoveryOrder(null)} className="grid h-10 w-10 place-items-center border-2 border-stone-950 bg-white text-xl" aria-label="Cerrar"><FiX /></button>
            </header>
            <div className="overflow-y-auto p-4 sm:p-5">
              <p className="text-sm font-semibold text-stone-600">Elige cuáles quieres conservar. Puedes ponerles un nombre y guardarlas una por una.</p>
              <div className="mt-4 overflow-hidden border-[3px] border-stone-950 bg-white">
                <div className="hidden grid-cols-[minmax(0,1.2fr)_minmax(220px,.8fr)_170px] gap-4 border-b-[3px] border-stone-950 bg-stone-950 px-4 py-2 text-[9px] font-black uppercase tracking-[0.14em] text-white md:grid">
                  <span>Creación</span><span>Nombre</span><span>Acciones</span>
                </div>
                <div className="divide-y-[3px] divide-stone-950">
                  {recoverablePizzasForOrder(recoveryOrder).map((entry, index) => (
                    <article key={entryKey(entry)} className="grid gap-4 p-4 md:grid-cols-[minmax(0,1.2fr)_minmax(220px,.8fr)_170px] md:items-center">
                      <div className="min-w-0">
                        <p className="text-[9px] font-black uppercase tracking-[0.14em] text-[#d7261e]">Creación {index + 1}</p>
                        <h3 className="cn-display mt-1 text-2xl uppercase leading-none">{entry.item.savedPizzaName || entry.item.name}</h3>
                        <p className="mt-2 text-xs leading-5 text-stone-600"><strong>Ingredientes:</strong> {ingredientNames(entry.item.customRecipe)}</p>
                      </div>
                      <label className="block text-[10px] font-black uppercase">
                        Nombre en Mis pizzas
                        <input value={draftNames[entryKey(entry)] || ''} onChange={(event) => setDraftNames((current) => ({ ...current, [entryKey(entry)]: event.target.value }))} placeholder={entry.item.savedPizzaName || entry.item.name || 'Mi pizza'} className="mt-2 w-full border-2 border-stone-950 bg-white px-3 py-3 text-sm font-semibold normal-case" />
                      </label>
                      <div className="flex items-center gap-2 md:justify-center">
                        <button type="button" disabled={savingItemId === entryKey(entry)} onClick={() => saveFromOrder(entry)} title={savingItemId === entryKey(entry) ? 'Guardando...' : 'Guardar en Mis pizzas'} aria-label={savingItemId === entryKey(entry) ? 'Guardando pizza' : `Guardar ${entry.item.savedPizzaName || entry.item.name} en Mis pizzas`} className="grid h-11 w-11 place-items-center border-[3px] border-stone-950 bg-[#f9bd16] text-lg shadow-[3px_3px_0_#111312] disabled:opacity-50"><FiSave /></button>
                        <button type="button" onClick={() => editInBuilder(entry)} title="Editar en el constructor" aria-label={`Editar ${entry.item.savedPizzaName || entry.item.name} en el constructor`} className="grid h-11 w-11 place-items-center border-2 border-stone-950 bg-white text-lg"><FiEdit3 /></button>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export async function loader() {
  try {
    const user = await getCurrentCustomer();
    if (!user) return redirect('/login');
    const [orders, savedPizzas] = await Promise.all([getMyOrders(), getMySavedPizzas()]);
    return { orders, savedPizzas };
  } catch {
    return redirect('/login');
  }
}

export default CustomerOrders;
