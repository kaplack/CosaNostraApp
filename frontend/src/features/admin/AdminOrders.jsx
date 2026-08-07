import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, redirect } from 'react-router-dom';
import { FaWhatsapp } from 'react-icons/fa';
import { FiBarChart2, FiCheck, FiDollarSign, FiEye, FiFilter, FiMapPin, FiSearch, FiTruck, FiX } from 'react-icons/fi';
import {
  getAdminOrders,
  updateAdminPaymentStatus,
  updateAdminOrderStatus,
} from '../../services/apiAdminOrders';
import { clearSession, getCurrentAdmin } from '../../services/apiAuth';
import {
  formatCurrency,
  formatDate,
  formatOrderStatus,
  formatPaymentMethod,
  formatPaymentStatus,
} from '../../utils/helpers';
import { formatDuration, getOrderTimings } from '../../utils/orderTiming';

const paymentStatuses = ['pending', 'pending_review', 'verified', 'rejected'];
const orderTabs = [
  { id: 'pending', label: 'Nuevos', statuses: ['pending'] },
  { id: 'preparing', label: 'Preparando', statuses: ['preparing'] },
  { id: 'on_the_way', label: 'En camino', statuses: ['on_the_way'] },
  { id: 'finished', label: 'Finalizados', statuses: ['delivered', 'cancelled'] },
  { id: 'debtors', label: 'Deudores', statuses: ['delivered'], debtorsOnly: true },
  { id: 'all', label: 'Todos', statuses: null },
];
const nextOrderStatus = {
  pending: 'preparing',
  preparing: 'on_the_way',
  on_the_way: 'delivered',
};

const advanceLabels = {
  pending: 'Aceptar pedido',
  preparing: 'Marcar en camino',
  on_the_way: 'Marcar entregado',
};

function canAcceptOrder(order) {
  return order.paymentMethod === 'cash' || order.paymentStatus === 'verified';
}

function needsPaymentReview(order) {
  return order.paymentMethod !== 'cash' && order.paymentStatus === 'pending_review';
}

function canAdvanceOrder(order) {
  if (!nextOrderStatus[order.status]) return false;
  if (order.status === 'pending') return canAcceptOrder(order);
  return true;
}

function needsCashConfirmation(order) {
  return ['preparing', 'on_the_way', 'delivered'].includes(order.status) && order.paymentMethod === 'cash' && order.paymentStatus !== 'verified';
}

function isDebtor(order) {
  return order.status === 'delivered' && order.paymentStatus !== 'verified';
}

function whatsappUrl(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  const internationalPhone = digits.length === 9 ? `51${digits}` : digits;
  return `https://wa.me/${internationalPhone}`;
}

function mapUrl(order) {
  return order.position || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(order.address)}`;
}

function orderItemSummary(item) {
  const base = `${item.quantity}x ${item.customRecipe ? 'Pizza personalizada' : item.name}`;
  if (!item.promotionSelections?.length) return base;
  return `${base}: ${item.promotionSelections.map((selection) => `${selection.name}${selection.presentation ? ` ${selection.presentation}` : ''}`).join(' + ')}`;
}

function IconAction({ label, onClick, disabled = false, tone = 'neutral', children }) {
  const tones = {
    green: 'border-green-200 text-green-700 hover:bg-green-50',
    red: 'border-red-200 text-red-600 hover:bg-red-50',
    blue: 'border-blue-200 text-blue-700 hover:bg-blue-50',
    neutral: 'border-stone-200 text-stone-700 hover:bg-stone-50',
  };
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      disabled={disabled}
      onClick={(event) => { event.stopPropagation(); onClick(); }}
      className={`inline-grid h-11 w-11 place-items-center rounded-full border text-base lg:h-9 lg:w-9 lg:text-sm ${tones[tone]} disabled:cursor-not-allowed disabled:opacity-35`}
    >
      {children}
    </button>
  );
}

function formatRecipeQuantity(recipeItem) {
  const value = Number(recipeItem.totalQuantity);
  const quantity = Number.isInteger(value) ? String(value) : value.toFixed(2);

  return `${quantity} ${recipeItem.unit}`;
}

function markOrderAsViewed(orderId) {
  window.dispatchEvent(
    new CustomEvent('admin:order-viewed', { detail: { orderId } }),
  );
}

function OrderLineItem({ item }) {
  if (item.promotionSelections?.length) {
    return (
      <li className="py-3 text-sm">
        <div className="rounded-md border border-amber-300 bg-amber-50 p-3">
          <div className="flex justify-between gap-4">
            <p className="font-semibold"><strong>{item.quantity}x</strong> {item.name}</p>
            <p className="shrink-0 font-semibold">{formatCurrency(item.totalPrice)}</p>
          </div>
          <div className="mt-3 border-t border-amber-200 pt-3">
            <p className="mb-2 text-xs font-semibold uppercase text-stone-500">Incluye</p>
            <ul className="space-y-1.5">
              {item.promotionSelections.map((selection, index) => (
                <li key={`${selection.id}-${index}`} className="flex items-center gap-2 font-semibold">
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                  {selection.name}{selection.presentation ? ` · ${selection.presentation}` : ''}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </li>
    );
  }

  if (!item.customRecipe) {
    return (
      <li className="flex justify-between gap-4 py-3 text-sm">
        <span>
          <strong>{item.quantity}x</strong> {item.name}
        </span>
        <span>{formatCurrency(item.totalPrice)}</span>
      </li>
    );
  }

  return (
    <li className="py-3 text-sm">
      <div className="rounded-md border border-yellow-200 bg-yellow-50/70 p-3">
        <div className="flex justify-between gap-4">
          <div>
            <p className="font-semibold">
              {item.quantity}x {item.name}
            </p>
            <p className="text-xs text-stone-600">
              {item.customRecipe.size.name} / {item.customRecipe.size.diameterCm} cm /{' '}
              {item.customRecipe.size.slices} tajadas
            </p>
          </div>
          <p className="shrink-0 font-semibold">{formatCurrency(item.totalPrice)}</p>
        </div>

        <div className="mt-3 border-t border-yellow-200 pt-3">
          <p className="mb-2 text-xs font-semibold uppercase text-stone-500">
            Receta personalizada
          </p>
          <ul className="space-y-2">
            {item.customRecipe.items.map((recipeItem) => (
              <li
                key={`${recipeItem.ingredientId}-${recipeItem.area}`}
                className="grid grid-cols-[1fr_auto] gap-3 text-xs"
              >
                <span>
                  <span className="font-semibold text-stone-800">
                    {recipeItem.name} x{recipeItem.portions}
                  </span>
                  <span className="text-stone-500"> - {recipeItem.areaLabel}</span>
                </span>
                <span className="font-semibold text-stone-800">
                  {formatRecipeQuantity(recipeItem)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </li>
  );
}

function MobileOrderCard({
  order,
  isSelected,
  onSelect,
  onAdvance,
  onCancel,
  onVerifyPayment,
  onConfirmCashPayment,
  onRejectPayment,
  onViewProof,
  onViewTimings,
  busy,
}) {
  return (
    <article
      className={`rounded-md border p-4 ${
        isSelected
          ? 'border-yellow-400 bg-yellow-50'
          : isDebtor(order)
            ? 'border-red-200 bg-red-50/70'
          : needsPaymentReview(order)
            ? 'border-amber-200 bg-amber-50/70'
            : 'border-stone-200 bg-white'
      }`}
    >
      <div className="w-full text-left">
        <div className="flex items-start justify-between gap-3">
          <p className="font-semibold">Pedido {order.id}</p>
          <p className="shrink-0 font-semibold">
            {formatCurrency(order.orderPrice + order.priorityPrice)}
          </p>
        </div>
        <div className="mt-1 flex items-center gap-2">
          <p className="text-sm text-stone-600">{order.customer}</p>
          <a href={whatsappUrl(order.phone)} target="_blank" rel="noreferrer" title={`Escribir a ${order.customer} por WhatsApp`} aria-label={`Escribir a ${order.customer} por WhatsApp`} className="grid h-8 w-8 place-items-center rounded-full border border-green-200 text-green-700 hover:bg-green-50"><FaWhatsapp /></a>
          <a href={mapUrl(order)} target="_blank" rel="noreferrer" title={order.position ? 'Abrir ubicacion exacta' : 'Buscar direccion en Google Maps'} aria-label={order.position ? `Abrir ubicacion exacta de ${order.customer}` : `Buscar direccion de ${order.customer} en Google Maps`} className={`grid h-8 w-8 place-items-center rounded-full border ${order.position ? 'border-blue-200 text-blue-700 hover:bg-blue-50' : 'border-amber-200 text-amber-700 hover:bg-amber-50'}`}><FiMapPin /></a>
        </div>
        <p className="mt-1 line-clamp-2 w-full text-[11px] leading-4 text-stone-500"><strong className="text-stone-600">Direccion:</strong> {order.address}</p>

        <div className="mt-3 grid grid-cols-2 gap-3 text-xs">
          <div>
            <p className="text-stone-400">Estado</p>
            <p className="font-semibold">{formatOrderStatus(order.status)}</p>
          </div>
          <div>
            <p className="text-stone-400">Pago</p>
            <p className="font-semibold">
              {formatPaymentMethod(order.paymentMethod)} ·{' '}
              {formatPaymentStatus(order.paymentStatus)}
            </p>
          </div>
        </div>

        <div className="mt-3 border-t border-stone-200 pt-3 text-xs">
          <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-stone-400">Productos</p>
          <ul className="space-y-1 text-stone-700">
            {order.cart.slice(0, 2).map((item, index) => (
              <li key={`${item.pizzaId}-${index}`} className="truncate font-semibold">{orderItemSummary(item)}</li>
            ))}
          </ul>
          {order.cart.length > 2 && <p className="mt-1 text-[11px] font-semibold text-blue-600">+{order.cart.length - 2} productos mas</p>}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          {order.priority && (
            <span className="rounded-full bg-red-100 px-2 py-1 text-[11px] font-semibold uppercase text-red-700">
              Prioridad
            </span>
          )}
          {needsPaymentReview(order) && (
            <span className="rounded-full bg-amber-100 px-2 py-1 text-[11px] font-semibold text-amber-800">
              Revisar comprobante
            </span>
          )}
          <span className="text-[11px] text-stone-400">{formatDate(order.createdAt)}</span>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-2 border-t border-stone-200 pt-3">
        {needsPaymentReview(order) && (
          <>
            <IconAction label={`Ver comprobante del pedido ${order.id}`} onClick={onViewProof} tone="blue"><FiEye /></IconAction>
            <IconAction label={`Verificar pago del pedido ${order.id}`} onClick={onVerifyPayment} disabled={busy} tone="green"><FiCheck /></IconAction>
            <IconAction label={`Rechazar pago del pedido ${order.id}`} onClick={onRejectPayment} disabled={busy} tone="red"><FiX /></IconAction>
          </>
        )}
        {needsCashConfirmation(order) && (
          <IconAction label={`Confirmar cobro del pedido ${order.id}`} onClick={onConfirmCashPayment} disabled={busy} tone="green"><FiDollarSign /></IconAction>
        )}
        {nextOrderStatus[order.status] && (
          <IconAction label={`${advanceLabels[order.status]} ${order.id}`} onClick={onAdvance} disabled={busy || !canAdvanceOrder(order)} tone="green">{order.status === 'preparing' ? <FiTruck /> : <FiCheck />}</IconAction>
        )}
        {['pending', 'preparing', 'on_the_way'].includes(order.status) && (
          <IconAction label={`Cancelar pedido ${order.id}`} onClick={onCancel} disabled={busy} tone="red"><FiX /></IconAction>
        )}
        {order.status === 'delivered' && (
          <IconAction label={`Ver tiempos del pedido ${order.id}`} onClick={onViewTimings} tone="blue"><FiBarChart2 /></IconAction>
        )}
        <span className="ml-auto"><IconAction label={`Ver detalle del pedido ${order.id}`} onClick={onSelect} tone="blue"><FiEye /></IconAction></span>
      </div>
    </article>
  );
}

function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [filters, setFilters] = useState({
    priority: '',
    paymentStatus: '',
  });
  const [activeTab, setActiveTab] = useState('pending');
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [isMobileDetailOpen, setIsMobileDetailOpen] = useState(false);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [paymentProofPreview, setPaymentProofPreview] = useState(null);
  const [timingPreview, setTimingPreview] = useState(null);
  const [busyOrderId, setBusyOrderId] = useState(null);

  const totalPending = useMemo(
    () =>
      orders.filter(
        (order) =>
          order.status === 'pending' ||
          order.status === 'preparing' ||
          order.status === 'on_the_way',
      ).length,
    [orders],
  );

  const totalPaymentReview = useMemo(
    () => orders.filter(needsPaymentReview).length,
    [orders],
  );

  const tabCounts = useMemo(
    () => Object.fromEntries(orderTabs.map((tab) => [
      tab.id,
      tab.debtorsOnly
        ? orders.filter(isDebtor).length
        : tab.statuses
          ? orders.filter((order) => tab.statuses.includes(order.status)).length
          : orders.length,
    ])),
    [orders],
  );

  const visibleOrders = useMemo(() => {
    const tab = orderTabs.find((item) => item.id === activeTab);
    const query = searchQuery.trim().toLocaleLowerCase();

    return orders.filter((order) => {
      if (tab?.statuses && !tab.statuses.includes(order.status)) return false;
      if (tab?.debtorsOnly && !isDebtor(order)) return false;
      if (filters.priority && String(order.priority) !== filters.priority) return false;
      if (filters.paymentStatus && order.paymentStatus !== filters.paymentStatus) return false;
      if (!query) return true;

      return [order.id, order.customer, order.phone, order.address]
        .some((value) => String(value || '').toLocaleLowerCase().includes(query));
    });
  }, [activeTab, filters, orders, searchQuery]);

  useEffect(
    function () {
      setSelectedOrder((current) => {
        if (current && visibleOrders.some((order) => order.id === current.id)) return current;
        return visibleOrders[0] || null;
      });
    },
    [visibleOrders],
  );

  const loadOrders = useCallback(async function (silent = false) {
    try {
      if (!silent) setStatus('loading');
      setError('');
      const nextOrders = await getAdminOrders();
      setOrders(nextOrders);
      setSelectedOrder((current) => {
        if (!current) return nextOrders[0] || null;
        return nextOrders.find((order) => order.id === current.id) || nextOrders[0] || null;
      });
      setStatus('idle');
    } catch (err) {
      setError(err.message);
      setStatus('error');
    }
  }, []);

  useEffect(
    function () {
      loadOrders();
    },
    [loadOrders],
  );

  useEffect(
    function () {
      function handleNewOrders() {
        loadOrders(true);
      }

      window.addEventListener('admin:new-orders', handleNewOrders);
      return () => window.removeEventListener('admin:new-orders', handleNewOrders);
    },
    [loadOrders],
  );

  useEffect(function () {
    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        setPaymentProofPreview(null);
        setTimingPreview(null);
        setIsMobileDetailOpen(false);
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  function handleFilterChange(e) {
    const { name, value } = e.target;
    setFilters((current) => ({ ...current, [name]: value }));
  }

  async function handleStatusChange(order, nextStatus) {
    try {
      setBusyOrderId(order.id);
      setError('');
      const updatedOrder = await updateAdminOrderStatus(order.id, nextStatus);
      setOrders((current) =>
        current.map((item) => (item.id === updatedOrder.id ? updatedOrder : item)),
      );
      setSelectedOrder(updatedOrder);
      markOrderAsViewed(updatedOrder.id);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyOrderId(null);
    }
  }

  async function cancelOrder(order) {
    if (!window.confirm(`¿Cancelar el pedido ${order.id}? Esta accion quedara registrada.`)) return;
    await handleStatusChange(order, 'cancelled');
  }

  async function handlePaymentStatusChange(order, nextPaymentStatus) {
    try {
      setBusyOrderId(order.id);
      setError('');
      const updatedOrder = await updateAdminPaymentStatus(
        order.id,
        nextPaymentStatus,
      );
      setOrders((current) =>
        current.map((item) => (item.id === updatedOrder.id ? updatedOrder : item)),
      );
      setSelectedOrder(updatedOrder);
      return updatedOrder;
    } catch (err) {
      setError(err.message);
      return null;
    } finally {
      setBusyOrderId(null);
    }
  }

  async function verifyPayment(order) {
    return handlePaymentStatusChange(order, 'verified');
  }

  async function rejectPayment(order) {
    if (!window.confirm(`¿Rechazar el pago del pedido ${order.id}?`)) return;
    await handlePaymentStatusChange(order, 'rejected');
  }

  async function advanceOrder(order) {
    const nextStatus = nextOrderStatus[order.status];
    if (!nextStatus) return;

    if (nextStatus === 'delivered' && order.paymentStatus !== 'verified') {
      const proceed = window.confirm('Este pedido todavia no tiene el pago confirmado. Si lo entregas, aparecera en Deudores. ¿Deseas continuar?');
      if (!proceed) return;
    }

    await handleStatusChange(order, nextStatus);
  }

  async function confirmCashPayment(order) {
    const total = formatCurrency(order.orderPrice + order.priorityPrice);
    if (!window.confirm(`¿Confirmas que recibiste ${total} del pedido ${order.id}?`)) return;
    await verifyPayment(order);
  }

  function selectOrder(order) {
    setSelectedOrder(order);
    setIsMobileDetailOpen(true);
    markOrderAsViewed(order.id);
  }

  const selectedTimings = selectedOrder ? getOrderTimings(selectedOrder) : null;
  const timingPreviewValues = timingPreview ? getOrderTimings(timingPreview) : null;

  return (
    <div className="px-4 py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link to="/admin" className="text-sm text-blue-500 hover:underline">
            &larr; Dashboard
          </Link>
          <h1 className="mt-2 text-2xl font-semibold">Pedidos</h1>
          <p className="text-sm text-stone-500">
            {totalPending} pedidos activos en este momento.
          </p>
          {totalPaymentReview > 0 && (
            <button
              type="button"
              onClick={() => {
                setActiveTab('all');
                setFilters((current) => ({ ...current, paymentStatus: 'pending_review' }));
                setShowFilters(true);
              }}
              className="mt-2 inline-flex rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800 hover:bg-amber-200"
            >
              {totalPaymentReview} pagos por revisar antes de aceptar
            </button>
          )}
        </div>
      </div>

      <div className="mb-5 overflow-x-auto border-b border-stone-200 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <div className="flex min-w-max gap-1" role="tablist" aria-label="Estados de pedidos">
          {orderTabs.map((tab) => (
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`border-b-3 px-4 py-3 text-sm font-semibold ${
                activeTab === tab.id
                  ? 'border-yellow-500 text-stone-950'
                  : 'border-transparent text-stone-500 hover:text-stone-800'
              }`}
            >
              {tab.label}
              <span className={`ml-2 rounded-full px-2 py-0.5 text-xs ${activeTab === tab.id ? 'bg-yellow-100' : 'bg-stone-100'}`}>
                {tabCounts[tab.id]}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="mb-4 flex gap-2">
        <label className="relative min-w-0 flex-1">
          <span className="sr-only">Buscar pedidos</span>
          <FiSearch className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" aria-hidden="true" />
          <input
            type="search"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Buscar por codigo, cliente, telefono o direccion"
            className="w-full rounded-md border border-stone-300 bg-white py-3 pl-10 pr-4 text-sm focus:border-stone-950 focus:outline-none focus:ring-1 focus:ring-stone-950"
          />
        </label>
        <button
          type="button"
          onClick={() => setShowFilters((current) => !current)}
          aria-expanded={showFilters}
          aria-label={showFilters ? 'Ocultar filtros de pedidos' : 'Mostrar filtros de pedidos'}
          className={`inline-flex items-center gap-2 rounded-md border px-4 py-3 text-sm font-semibold ${showFilters || filters.priority || filters.paymentStatus ? 'border-yellow-500 bg-yellow-50' : 'border-stone-300 bg-white'}`}
        >
          <FiFilter aria-hidden="true" /> <span className="hidden sm:inline">Filtros</span>
        </button>
      </div>

      {showFilters && (
        <div className="mb-5 flex flex-wrap items-center gap-3 rounded-md border border-stone-200 bg-white p-3">
          <select name="priority" value={filters.priority} onChange={handleFilterChange} className="rounded-full border border-stone-200 px-4 py-2 text-sm">
            <option value="">Toda prioridad</option>
            <option value="true">Prioridad</option>
            <option value="false">Sin prioridad</option>
          </select>
          <select name="paymentStatus" value={filters.paymentStatus} onChange={handleFilterChange} className="rounded-full border border-stone-200 px-4 py-2 text-sm">
            <option value="">Todos los pagos</option>
            {paymentStatuses.map((item) => <option value={item} key={item}>{formatPaymentStatus(item)}</option>)}
          </select>
          {(filters.priority || filters.paymentStatus) && (
            <button type="button" onClick={() => setFilters({ priority: '', paymentStatus: '' })} className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 hover:underline">
              <FiX aria-hidden="true" /> Limpiar filtros
            </button>
          )}
        </div>
      )}

      {error && (
        <p className="mb-4 rounded-md bg-red-100 p-3 text-sm text-red-700">
          {error}
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(320px,0.65fr)]">
        <div className="min-w-0">
          {status === 'loading' ? (
            <p className="text-sm text-stone-500">Cargando pedidos...</p>
          ) : (
            <>
              {visibleOrders.length === 0 && (
                <p className="rounded-md border border-stone-200 bg-white p-4 text-sm text-stone-500">
                  No encontramos pedidos con estos criterios.
                </p>
              )}

              <div className="space-y-3 lg:hidden">
                {visibleOrders.map((order) => (
                  <MobileOrderCard
                    key={order.id}
                    order={order}
                    isSelected={selectedOrder?.id === order.id}
                    onSelect={() => selectOrder(order)}
                    onAdvance={() => advanceOrder(order)}
                    onCancel={() => cancelOrder(order)}
                    onVerifyPayment={() => verifyPayment(order)}
                    onConfirmCashPayment={() => confirmCashPayment(order)}
                    onRejectPayment={() => rejectPayment(order)}
                    onViewProof={() => setPaymentProofPreview({ orderId: order.id, url: order.paymentProofUrl })}
                    onViewTimings={() => setTimingPreview(order)}
                    busy={busyOrderId === order.id}
                  />
                ))}
              </div>

              <div className="hidden overflow-x-auto lg:block">
                <table className="w-full min-w-[680px] border-collapse text-sm">
              <thead>
                <tr className="border-b text-left">
                  <th className="py-3 pr-4">Pedido</th>
                  <th className="py-3 pr-4">Cliente</th>
                  <th className="py-3 pr-4">Estado</th>
                  <th className="py-3 pr-4">Pago</th>
                  <th className="py-3 pr-4">Total</th>
                  <th className="py-3 pr-4">Fecha</th>
                  <th className="py-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {visibleOrders.map((order) => (
                  <tr
                    key={order.id}
                    className={`cursor-pointer border-b align-top ${
                      selectedOrder?.id === order.id
                        ? 'bg-yellow-50'
                        : isDebtor(order)
                          ? 'bg-red-50/70'
                        : needsPaymentReview(order)
                          ? 'bg-amber-50/70'
                          : ''
                    }`}
                    onClick={() => selectOrder(order)}
                  >
                    <td className="py-3 pr-4">
                      <p className="font-semibold">{order.id}</p>
                      {order.priority && (
                        <span className="text-xs font-semibold uppercase text-red-600">
                          Prioridad
                        </span>
                      )}
                    </td>
                    <td className="py-3 pr-4">
                      <p className="font-medium">{order.customer}</p>
                      <p className="text-xs text-stone-500">{order.phone}</p>
                    </td>
                    <td className="py-3 pr-4 font-semibold">
                      <span
                        className={
                          order.status === 'pending'
                            ? 'text-yellow-700'
                            : order.status === 'cancelled'
                              ? 'text-red-600'
                              : 'text-stone-800'
                        }
                      >
                        {formatOrderStatus(order.status)}
                      </span>
                    </td>
                    <td className="py-3 pr-4">
                      <p className="font-medium">
                        {formatPaymentMethod(order.paymentMethod)}
                      </p>
                      <p
                        className={`text-xs ${
                          order.paymentStatus === 'verified'
                            ? 'text-green-700'
                            : order.paymentStatus === 'rejected'
                              ? 'text-red-600'
                              : needsPaymentReview(order)
                                ? 'font-semibold text-amber-700'
                                : 'text-stone-500'
                        }`}
                      >
                        {formatPaymentStatus(order.paymentStatus)}
                      </p>
                      {needsPaymentReview(order) && (
                        <div className="mt-2 flex gap-1">
                          {order.paymentProofUrl && <IconAction label={`Ver comprobante del pedido ${order.id}`} onClick={() => setPaymentProofPreview({ orderId: order.id, url: order.paymentProofUrl })} tone="blue"><FiEye /></IconAction>}
                          <IconAction label={`Verificar pago del pedido ${order.id}`} onClick={() => verifyPayment(order)} disabled={busyOrderId === order.id} tone="green"><FiCheck /></IconAction>
                          <IconAction label={`Rechazar pago del pedido ${order.id}`} onClick={() => rejectPayment(order)} disabled={busyOrderId === order.id} tone="red"><FiX /></IconAction>
                        </div>
                      )}
                    </td>
                    <td className="py-3 pr-4">
                      {formatCurrency(order.orderPrice + order.priorityPrice)}
                    </td>
                    <td className="py-3 pr-4">{formatDate(order.createdAt)}</td>
                    <td className="py-3">
                      <div className="flex justify-end gap-1">
                        {order.status === 'delivered' && (
                          <IconAction label={`Ver tiempos del pedido ${order.id}`} onClick={() => setTimingPreview(order)} tone="blue"><FiBarChart2 /></IconAction>
                        )}
                        {needsCashConfirmation(order) && (
                          <IconAction label={`Confirmar cobro del pedido ${order.id}`} onClick={() => confirmCashPayment(order)} disabled={busyOrderId === order.id} tone="green"><FiDollarSign /></IconAction>
                        )}
                        {nextOrderStatus[order.status] && (
                          <IconAction
                            label={`${advanceLabels[order.status]} ${order.id}`}
                            onClick={() => advanceOrder(order)}
                            disabled={busyOrderId === order.id || !canAdvanceOrder(order)}
                            tone="green"
                          >
                            {order.status === 'preparing' ? <FiTruck /> : <FiCheck />}
                          </IconAction>
                        )}
                        {['pending', 'preparing', 'on_the_way'].includes(order.status) && (
                          <IconAction label={`Cancelar pedido ${order.id}`} onClick={() => cancelOrder(order)} disabled={busyOrderId === order.id} tone="red"><FiX /></IconAction>
                        )}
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

        <aside className={`${isMobileDetailOpen ? 'fixed inset-0 z-50 overflow-y-auto bg-white' : 'hidden'} rounded-md border border-stone-200 p-4 lg:sticky lg:top-4 lg:z-auto lg:block lg:max-h-[calc(100vh-2rem)] lg:self-start lg:overflow-y-auto lg:bg-transparent`}>
          <div className="mb-4 flex items-center justify-between border-b border-stone-200 pb-3 lg:hidden">
            <p className="font-semibold">Detalle del pedido</p>
            <IconAction label="Cerrar detalle del pedido" onClick={() => setIsMobileDetailOpen(false)}><FiX /></IconAction>
          </div>
          {selectedOrder ? (
            <div className="space-y-5">
              <div>
                <div>
                  <div>
                    <h2 className="text-lg font-semibold">Pedido {selectedOrder.id}</h2>
                    <p className="text-sm text-stone-500">
                      {formatOrderStatus(selectedOrder.status)}
                    </p>
                  </div>
                </div>
                {!canAdvanceOrder(selectedOrder) && selectedOrder.status === 'pending' && (
                  <p className="mt-3 rounded-md bg-yellow-100 p-3 text-xs text-yellow-800">
                    {needsPaymentReview(selectedOrder) ? 'Revisa y verifica el comprobante antes de aceptar.' : 'El pago debe quedar verificado antes de aceptar.'}
                  </p>
                )}
                {nextOrderStatus[selectedOrder.status] && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {needsCashConfirmation(selectedOrder) && (
                      <IconAction label={`Confirmar cobro del pedido ${selectedOrder.id}`} onClick={() => confirmCashPayment(selectedOrder)} disabled={busyOrderId === selectedOrder.id} tone="green"><FiDollarSign /></IconAction>
                    )}
                    <IconAction label={`${advanceLabels[selectedOrder.status]} ${selectedOrder.id}`} onClick={() => advanceOrder(selectedOrder)} disabled={busyOrderId === selectedOrder.id || !canAdvanceOrder(selectedOrder)} tone="green">{selectedOrder.status === 'preparing' ? <FiTruck /> : <FiCheck />}</IconAction>
                    <IconAction label={`Cancelar pedido ${selectedOrder.id}`} onClick={() => cancelOrder(selectedOrder)} disabled={busyOrderId === selectedOrder.id} tone="red"><FiX /></IconAction>
                  </div>
                )}
              </div>

              <div className="space-y-1 text-sm">
                <p className="font-semibold">{selectedOrder.customer}</p>
                <p>{selectedOrder.phone}</p>
                <p className="text-stone-600">{selectedOrder.address}</p>
                {selectedOrder.position && (
                  <a
                    href={selectedOrder.position}
                    target="_blank"
                    rel="noreferrer"
                    className="text-blue-600 hover:underline"
                  >
                    Abrir ubicacion
                  </a>
                )}
              </div>

              <ul className="divide-y divide-stone-200 border-y">
                {selectedOrder.cart.map((item) => (
                  <OrderLineItem item={item} key={item.pizzaId} />
                ))}
              </ul>

              <div className="space-y-1 text-sm">
                <p>Pedido: {formatCurrency(selectedOrder.orderPrice)}</p>
                <p>Prioridad: {formatCurrency(selectedOrder.priorityPrice)}</p>
                <p className="font-bold">
                  Total:{' '}
                  {formatCurrency(
                    selectedOrder.orderPrice + selectedOrder.priorityPrice,
                  )}
                </p>
              </div>

              <div className="space-y-2 border-t border-stone-200 pt-4 text-sm">
                <p className="font-semibold">Pago</p>
                <p>Metodo: {formatPaymentMethod(selectedOrder.paymentMethod)}</p>
                <p>Estado: {formatPaymentStatus(selectedOrder.paymentStatus)}</p>
                {selectedOrder.paymentProofUrl && (
                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() =>
                        setPaymentProofPreview({
                          orderId: selectedOrder.id,
                          url: selectedOrder.paymentProofUrl,
                        })
                      }
                      className="block w-full max-w-[180px] overflow-hidden rounded-md border border-stone-200 bg-stone-50 text-left"
                    >
                      <img
                        src={selectedOrder.paymentProofUrl}
                        alt={`Comprobante del pedido ${selectedOrder.id}`}
                        className="h-28 w-full object-cover"
                      />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setPaymentProofPreview({
                          orderId: selectedOrder.id,
                          url: selectedOrder.paymentProofUrl,
                        })
                      }
                      className="text-blue-600 hover:underline"
                    >
                      Ver comprobante
                    </button>
                  </div>
                )}
                {selectedOrder.paymentMethod === 'cash' &&
                  selectedOrder.cashAmount !== null && (
                    <>
                      <p>Paga con: {formatCurrency(selectedOrder.cashAmount)}</p>
                      <p>
                        Vuelto:{' '}
                        {formatCurrency(
                          selectedOrder.cashAmount -
                            (selectedOrder.orderPrice + selectedOrder.priorityPrice),
                        )}
                      </p>
                    </>
                  )}
                {needsPaymentReview(selectedOrder) && (
                  <div className="flex flex-wrap gap-2 pt-2">
                    <IconAction label={`Verificar pago del pedido ${selectedOrder.id}`} onClick={() => verifyPayment(selectedOrder)} disabled={busyOrderId === selectedOrder.id} tone="green"><FiCheck /></IconAction>
                    <IconAction label={`Rechazar pago del pedido ${selectedOrder.id}`} onClick={() => rejectPayment(selectedOrder)} disabled={busyOrderId === selectedOrder.id} tone="red"><FiX /></IconAction>
                  </div>
                )}
                {selectedOrder.status === 'delivered' && needsCashConfirmation(selectedOrder) && (
                  <div className="mt-2"><IconAction label={`Confirmar cobro del pedido ${selectedOrder.id}`} onClick={() => confirmCashPayment(selectedOrder)} disabled={busyOrderId === selectedOrder.id} tone="green"><FiDollarSign /></IconAction></div>
                )}
              </div>

              <div className="border-t border-stone-200 pt-4 text-sm">
                <p className="font-semibold">Tiempos del pedido</p>
                <dl className="mt-3 grid grid-cols-2 gap-3">
                  <div><dt className="text-xs text-stone-500">Aceptacion</dt><dd className="font-semibold">{formatDuration(selectedTimings.acceptance)}</dd></div>
                  <div><dt className="text-xs text-stone-500">Preparacion</dt><dd className="font-semibold">{formatDuration(selectedTimings.preparation)}</dd></div>
                  <div><dt className="text-xs text-stone-500">Reparto</dt><dd className="font-semibold">{formatDuration(selectedTimings.delivery)}</dd></div>
                  <div><dt className="text-xs text-stone-500">Tiempo total</dt><dd className="font-semibold">{formatDuration(selectedTimings.total)}</dd></div>
                  {selectedTimings.paymentReview !== null && <div><dt className="text-xs text-stone-500">Revision de pago</dt><dd className="font-semibold">{formatDuration(selectedTimings.paymentReview)}</dd></div>}
                  {selectedTimings.currentStage !== null && <div><dt className="text-xs text-stone-500">En estado actual</dt><dd className="font-semibold text-amber-700">{formatDuration(selectedTimings.currentStage)}</dd></div>}
                </dl>
              </div>

              <div className="space-y-3 border-t border-stone-200 pt-4 text-sm">
                <p className="font-semibold">Historial</p>
                {selectedOrder.events?.length ? (
                  <ol className="space-y-3">
                    {selectedOrder.events.map((event) => (
                      <li key={event.id} className="flex gap-3">
                        <span className="mt-1 h-2.5 w-2.5 flex-none rounded-full bg-stone-800" />
                        <div className="min-w-0">
                          <p className="font-semibold">{event.title}</p>
                          {event.description && (
                            <p className="text-stone-600">{event.description}</p>
                          )}
                          <p className="text-xs text-stone-400">
                            {formatDate(event.createdAt)}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="text-stone-500">
                    Este pedido todavia no tiene eventos registrados.
                  </p>
                )}
              </div>
            </div>
          ) : (
            <p className="text-sm text-stone-500">Selecciona un pedido.</p>
          )}
        </aside>
      </div>

      {paymentProofPreview && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Comprobante del pedido ${paymentProofPreview.orderId}`}
          onClick={() => setPaymentProofPreview(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-3xl overflow-hidden rounded-md bg-white shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-stone-200 px-4 py-3">
              <h2 className="font-semibold">
                Comprobante {paymentProofPreview.orderId}
              </h2>
              <button
                type="button"
                onClick={() => setPaymentProofPreview(null)}
                className="rounded-full px-3 py-1 text-sm font-semibold text-stone-500 hover:bg-stone-100 hover:text-stone-800"
              >
                Cerrar
              </button>
            </div>
            <div className="max-h-[calc(90vh-56px)] overflow-auto bg-stone-100 p-4">
              <img
                src={paymentProofPreview.url}
                alt={`Comprobante del pedido ${paymentProofPreview.orderId}`}
                className="mx-auto max-h-[75vh] max-w-full rounded object-contain"
              />
            </div>
          </div>
        </div>
      )}

      {timingPreview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" role="dialog" aria-modal="true" aria-labelledby="timing-preview-title" onClick={() => setTimingPreview(null)}>
          <div className="w-full max-w-lg rounded-md bg-white shadow-xl" onClick={(event) => event.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-stone-200 px-5 py-4">
              <div>
                <p className="text-xs font-semibold uppercase text-stone-500">Estadisticas de atencion</p>
                <h2 id="timing-preview-title" className="text-lg font-semibold">Pedido {timingPreview.id}</h2>
              </div>
              <button type="button" onClick={() => setTimingPreview(null)} className="grid h-9 w-9 place-items-center rounded-full border border-stone-200 text-stone-600" aria-label="Cerrar estadisticas"><FiX /></button>
            </div>
            <div className="grid gap-3 p-5 sm:grid-cols-2">
              {[
                ['Aceptacion', timingPreviewValues.acceptance],
                ['Preparacion', timingPreviewValues.preparation],
                ['Reparto', timingPreviewValues.delivery],
                ['Tiempo total', timingPreviewValues.total],
              ].map(([label, value]) => (
                <div key={label} className="rounded-md bg-stone-50 p-4"><p className="text-xs text-stone-500">{label}</p><p className="mt-1 text-xl font-bold">{formatDuration(value)}</p></div>
              ))}
              {timingPreviewValues.paymentReview !== null && (
                <div className="rounded-md bg-amber-50 p-4 sm:col-span-2"><p className="text-xs text-amber-700">Revision del pago</p><p className="mt-1 text-xl font-bold text-amber-900">{formatDuration(timingPreviewValues.paymentReview)}</p></div>
              )}
            </div>
          </div>
        </div>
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

export default AdminOrders;
