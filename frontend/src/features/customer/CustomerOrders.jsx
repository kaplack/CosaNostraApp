import { useState } from 'react';
import { Link, redirect, useLoaderData, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { getCurrentCustomer } from '../../services/apiCustomerAuth';
import { getMyOrders } from '../../services/apiRestaurant';
import { createMySavedPizzaFromOrder, getMySavedPizzas } from '../../services/apiCustomerPizzas';
import { replaceCart } from '../cart/cartSlice';
import { formatCurrency, formatDate, formatOrderStatus, formatPaymentStatus } from '../../utils/helpers';

function CustomerOrders() {
  const { orders, savedPizzas: initialSavedPizzas } = useLoaderData();
  const [savedPizzas, setSavedPizzas] = useState(initialSavedPizzas);
  const [draftNames, setDraftNames] = useState({});
  const [savingItemId, setSavingItemId] = useState(null);
  const [message, setMessage] = useState('');
  const dispatch = useDispatch();
  const navigate = useNavigate();

  function repeatOrder(order) {
    dispatch(replaceCart(order.cart.map((item) => ({
      ...item,
      totalPrice: item.unitPrice * item.quantity,
    }))));
    navigate('/cart');
  }

  const recoverablePizzas = orders.flatMap((order) =>
    order.status === 'delivered'
      ? order.cart
          .filter((item) => item.isCustom && item.customRecipe)
          .map((item) => ({
            order,
            item,
            pizza: savedPizzas.find((pizza) =>
              Number(pizza.id) === Number(item.savedPizzaId) ||
              JSON.stringify(pizza.recipe) === JSON.stringify(item.customRecipe),
            ),
          }))
          .filter((entry) => !entry.pizza)
      : [],
  );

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
    <div className="px-4 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold">Mis pedidos</h1>
        <p className="text-sm text-stone-500">Puedes seguir cada pedido con su código.</p>
        <Link to="/account/addresses" className="mt-3 inline-block text-sm font-semibold text-blue-600 hover:underline">Mis direcciones</Link>
        <Link to="/account/pizzas" className="ml-4 mt-3 inline-block text-sm font-semibold text-blue-600 hover:underline">Mis pizzas</Link>
      </div>

      {orders.length === 0 ? (
        <div className="rounded-md border border-stone-200 p-5">
          <p className="text-sm text-stone-600">Aún no tienes pedidos guardados.</p>
          <Link to="/menu" className="mt-4 inline-block text-sm font-semibold text-blue-600 hover:underline">Ver carta</Link>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] border-collapse text-sm">
            <thead><tr className="border-b text-left"><th className="py-3 pr-4">Código</th><th className="py-3 pr-4">Estado</th><th className="py-3 pr-4">Pago</th><th className="py-3 pr-4">Total</th><th className="py-3 pr-4">Fecha</th><th className="py-3 text-right">Acciones</th></tr></thead>
            <tbody>{orders.map((order) => (
              <tr key={order.id} className="border-b">
                <td className="py-3 pr-4 font-semibold">{order.id}</td><td className="py-3 pr-4">{formatOrderStatus(order.status)}</td><td className="py-3 pr-4">{formatPaymentStatus(order.paymentStatus)}</td><td className="py-3 pr-4">{formatCurrency(order.orderPrice + order.priorityPrice)}</td><td className="py-3 pr-4">{formatDate(order.createdAt)}</td>
                <td className="py-3 text-right"><div className="flex flex-wrap justify-end gap-3"><button type="button" onClick={() => repeatOrder(order)} className="font-semibold text-green-700 hover:underline">Repetir pedido</button><Link to={`/order/${order.id}`} className="font-semibold text-blue-600 hover:underline">Ver seguimiento</Link></div></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}

      {recoverablePizzas.length > 0 && (
        <section className="mt-10 border-t-[4px] border-stone-950 pt-7">
          <p className="text-xs font-black uppercase tracking-[0.18em] text-[#d7261e]">Recetas de pedidos entregados</p>
          <h2 className="cn-display mt-1 text-4xl uppercase italic">Recrea tu pizza</h2>
          <p className="mt-2 max-w-2xl text-sm text-stone-600">Guarda la receta tal como llegó o vuelve al builder para mejorarla.</p>
          {message && <p className="mt-4 border-2 border-stone-950 bg-[#fff8e8] p-3 text-sm font-semibold">{message}</p>}
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {recoverablePizzas.map((entry) => (
              <article key={entryKey(entry)} className="border-[3px] border-stone-950 bg-[#fff8e8] p-4 shadow-[4px_4px_0_#111312]">
                <h3 className="cn-display text-2xl uppercase">{entry.item.name}</h3>
                <p className="text-xs font-semibold text-stone-500">Pedido {entry.order.id}</p>
                <input value={draftNames[entryKey(entry)] || ''} onChange={(event) => setDraftNames((current) => ({ ...current, [entryKey(entry)]: event.target.value }))} placeholder="Nombre para guardar esta pizza" className="mt-4 w-full border-2 border-stone-950 bg-white px-3 py-3 text-sm" />
                <div className="mt-3 flex flex-wrap gap-3">
                  <button type="button" disabled={savingItemId === entryKey(entry)} onClick={() => saveFromOrder(entry)} className="border-2 border-stone-950 bg-[#f9bd16] px-4 py-3 text-xs font-black uppercase shadow-[3px_3px_0_#111312] disabled:opacity-50">{savingItemId === entryKey(entry) ? 'Guardando...' : 'Guardar esta pizza'}</button>
                  <button type="button" onClick={() => editInBuilder(entry)} className="border-2 border-stone-950 bg-white px-4 py-3 text-xs font-black uppercase">Editar y mejorar</button>
                </div>
              </article>
            ))}
          </div>
        </section>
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
