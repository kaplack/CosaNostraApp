import { useMemo, useState } from 'react';
import BuilderQrCard from './BuilderQrCard';
import {
  FiAlertCircle,
  FiArrowRight,
  FiCheckCircle,
  FiClock,
  FiDollarSign,
  FiImage,
  FiPieChart,
  FiShoppingBag,
  FiUsers,
} from 'react-icons/fi';
import { Link, redirect, useLoaderData } from 'react-router-dom';
import { getAdminIngredients } from '../../services/apiAdminBuilder';
import {
  getAdminCommunityPhotos,
  getAdminProfilePhotos,
} from '../../services/apiAdminCommunity';
import { getAdminOrders } from '../../services/apiAdminOrders';
import { getAdminPizzas } from '../../services/apiAdminPizzas';
import { clearSession, getCurrentAdmin } from '../../services/apiAuth';
import { getAdminPaymentSettings } from '../../services/apiPaymentSettings';
import { formatCurrency } from '../../utils/helpers';
import { formatDuration, getOrderTimings, summarizeDurations } from '../../utils/orderTiming';

const activeOrderStatuses = ['pending', 'preparing', 'on_the_way'];

const orderStatusLabels = {
  pending: 'Nuevos',
  preparing: 'Preparando',
  on_the_way: 'En camino',
  delivered: 'Entregados',
};

function MetricCard({ icon: Icon, label, value, detail, tone = 'stone' }) {
  const tones = {
    amber: 'bg-amber-50 text-amber-800',
    green: 'bg-green-50 text-green-800',
    red: 'bg-red-50 text-red-700',
    stone: 'bg-stone-100 text-stone-700',
  };

  return (
    <article className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm">
      <div className={`mb-4 grid h-10 w-10 place-items-center rounded-lg text-xl ${tones[tone]}`}>
        <Icon aria-hidden="true" />
      </div>
      <p className="text-sm text-stone-500">{label}</p>
      <p className="mt-1 text-2xl font-bold text-stone-900">{value}</p>
      <p className="mt-1 text-xs text-stone-500">{detail}</p>
    </article>
  );
}

function SectionHeader({ title, description, to, linkLabel }) {
  return (
    <div className="mb-4 flex items-end justify-between gap-4">
      <div>
        <h2 className="text-xl font-semibold text-stone-900">{title}</h2>
        <p className="mt-1 text-sm text-stone-500">{description}</p>
      </div>
      <Link to={to} className="hidden shrink-0 items-center gap-1 text-sm font-semibold text-blue-600 hover:underline sm:flex">
        {linkLabel} <FiArrowRight aria-hidden="true" />
      </Link>
    </div>
  );
}

function AdminDashboard() {
  const { user, orders, pizzas, ingredients, photos, profilePhotos, paymentSettings } = useLoaderData();
  const [timingPeriod, setTimingPeriod] = useState('7');

  const summary = useMemo(() => {
    const activeOrders = orders.filter((order) => activeOrderStatuses.includes(order.status));
    const deliveredOrders = orders.filter((order) => order.status === 'delivered');
    const pendingPayments = orders.filter((order) => order.paymentMethod !== 'cash' && order.paymentStatus === 'pending');
    const pendingApprovals = [
      ...photos.filter((photo) => photo.realPhotoStatus === 'pending'),
      ...profilePhotos.filter((photo) => photo.profilePhotoStatus === 'pending'),
    ];
    const debtors = orders.filter((order) => order.status === 'delivered' && order.paymentStatus !== 'verified');

    return {
      activeOrders,
      deliveredOrders,
      pendingPayments,
      pendingApprovals,
      deliveredSales: deliveredOrders.reduce((total, order) => total + Number(order.orderPrice || 0) + Number(order.priorityPrice || 0), 0),
      availablePizzas: pizzas.filter((pizza) => pizza.isActive && !pizza.soldOut).length,
      unavailableIngredients: ingredients.filter((ingredient) => !ingredient.isAvailable || !ingredient.isActive).length,
      incompletePayments: paymentSettings.filter((setting) => setting.isActive && (!setting.accountHolder?.trim() || (!setting.phone?.trim() && !setting.qrImageKey))).length,
      debtors,
      outstandingDebt: debtors.reduce((total, order) => total + Number(order.orderPrice || 0) + Number(order.priorityPrice || 0), 0),
    };
  }, [ingredients, orders, paymentSettings, photos, pizzas, profilePhotos]);

  const recentOrders = [...orders]
    .filter((order) => activeOrderStatuses.includes(order.status))
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 5);

  const timingSummary = useMemo(() => {
    const now = new Date();
    const cutoff = timingPeriod === 'today'
      ? new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
      : now.getTime() - Number(timingPeriod) * 24 * 60 * 60 * 1000;
    const completed = orders
      .filter((order) => order.status === 'delivered' && new Date(order.createdAt).getTime() >= cutoff)
      .map((order) => getOrderTimings(order));

    return {
      acceptance: summarizeDurations(completed.map((timing) => timing.acceptance)),
      preparation: summarizeDurations(completed.map((timing) => timing.preparation)),
      delivery: summarizeDurations(completed.map((timing) => timing.delivery)),
      total: summarizeDurations(completed.map((timing) => timing.total)),
    };
  }, [orders, timingPeriod]);

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 sm:py-8">
      <header className="mb-7">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-stone-500">Administración</p>
        <h1 className="mt-1 text-3xl font-semibold text-stone-900">Dashboard</h1>
        <p className="mt-1 text-sm text-stone-500">Hola, {user.name}. Esto es lo que requiere atención en Cosa Nostra.</p>
      </header>

      <section className="mb-9" aria-labelledby="operacion-title">
        <SectionHeader title="Operación" description="Pedidos, ventas y disponibilidad del negocio." to="/admin/orders" linkLabel="Ver pedidos" />
        <h2 id="operacion-title" className="sr-only">Resumen de operación</h2>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          <MetricCard icon={FiShoppingBag} label="Pedidos activos" value={summary.activeOrders.length} detail={`${orders.filter((order) => order.status === 'pending').length} nuevos por aceptar`} tone="amber" />
          <MetricCard icon={FiDollarSign} label="Ventas entregadas" value={formatCurrency(summary.deliveredSales)} detail={`${summary.deliveredOrders.length} pedidos completados`} tone="green" />
          <MetricCard icon={FiAlertCircle} label="Pagos por revisar" value={summary.pendingPayments.length} detail={summary.incompletePayments ? `${summary.incompletePayments} métodos incompletos` : 'Métodos de pago configurados'} tone={summary.pendingPayments.length ? 'red' : 'stone'} />
          <MetricCard icon={FiPieChart} label="Carta disponible" value={`${summary.availablePizzas}/${pizzas.length}`} detail={`${summary.unavailableIngredients} insumos no disponibles`} />
          <MetricCard icon={FiAlertCircle} label="Deuda pendiente" value={formatCurrency(summary.outstandingDebt)} detail={`${summary.debtors.length} pedidos entregados sin pago verificado`} tone={summary.debtors.length ? 'red' : 'stone'} />
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-[1.5fr_1fr]">
          <article className="overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm">
            <div className="border-b border-stone-200 px-4 py-3">
              <h3 className="font-semibold">Pedidos que requieren seguimiento</h3>
            </div>
            {recentOrders.length ? (
              <div className="divide-y divide-stone-100">
                {recentOrders.map((order) => (
                  <Link key={order.id} to="/admin/orders" className="grid grid-cols-[1fr_auto] gap-3 px-4 py-3 hover:bg-stone-50 sm:grid-cols-[90px_1fr_120px_auto] sm:items-center">
                    <strong className="text-sm">#{order.id}</strong>
                    <span className="text-sm text-stone-600">{order.customer}</span>
                    <span className="text-xs text-stone-500">{orderStatusLabels[order.status]}</span>
                    <span className="text-right text-sm font-semibold">{formatCurrency(order.orderPrice + order.priorityPrice)}</span>
                  </Link>
                ))}
              </div>
            ) : <p className="px-4 py-8 text-center text-sm text-stone-500">No hay pedidos activos.</p>}
          </article>

          <article className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm">
            <h3 className="font-semibold">Estado de pedidos</h3>
            <div className="mt-4 space-y-3">
              {Object.entries(orderStatusLabels).map(([status, label]) => {
                const count = orders.filter((order) => order.status === status).length;
                return <div key={status} className="flex items-center justify-between"><span className="text-sm text-stone-600">{label}</span><strong className="rounded-full bg-stone-100 px-3 py-1 text-sm">{count}</strong></div>;
              })}
            </div>
          </article>
        </div>

        <article className="mt-4 rounded-xl border border-stone-200 bg-white p-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-semibold">Tiempos operativos</h3>
              <p className="text-xs text-stone-500">Promedio y mediana de pedidos entregados.</p>
            </div>
            <div className="flex rounded-lg border border-stone-200 p-1" aria-label="Periodo de tiempos operativos">
              {[['today', 'Hoy'], ['7', '7 dias'], ['30', '30 dias']].map(([value, label]) => (
                <button key={value} type="button" onClick={() => setTimingPeriod(value)} aria-pressed={timingPeriod === value} className={`rounded-md px-3 py-1.5 text-xs font-semibold ${timingPeriod === value ? 'bg-stone-950 text-white' : 'text-stone-600 hover:bg-stone-100'}`}>{label}</button>
              ))}
            </div>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {[
              ['Aceptacion', timingSummary.acceptance],
              ['Preparacion', timingSummary.preparation],
              ['Reparto', timingSummary.delivery],
              ['Tiempo total', timingSummary.total],
            ].map(([label, metric]) => (
              <div key={label} className="rounded-lg bg-stone-50 p-3">
                <p className="text-xs text-stone-500">{label}</p>
                <p className="mt-1 text-xl font-bold">{formatDuration(metric.average)}</p>
                <p className="text-xs text-stone-500">Mediana: {formatDuration(metric.median)} · {metric.count} pedidos</p>
              </div>
            ))}
          </div>
        </article>
      </section>

      <BuilderQrCard />

      <section aria-labelledby="comunidad-title">
        <SectionHeader title="Comunidad" description="Contenido creado por clientes y moderación pendiente." to="/admin/community" linkLabel="Ver aprobaciones" />
        <h2 id="comunidad-title" className="sr-only">Resumen de comunidad</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <MetricCard icon={FiClock} label="Aprobaciones pendientes" value={summary.pendingApprovals.length} detail="Fotos de pizzas y perfiles" tone={summary.pendingApprovals.length ? 'amber' : 'green'} />
          <MetricCard icon={FiImage} label="Fotos de pizzas" value={photos.length} detail={`${photos.filter((photo) => photo.realPhotoStatus === 'approved').length} aprobadas`} />
          <MetricCard icon={FiUsers} label="Fotos de perfil" value={profilePhotos.length} detail={`${profilePhotos.filter((photo) => photo.profilePhotoStatus === 'approved').length} aprobadas`} />
        </div>

        <Link to="/admin/community" className="mt-4 flex items-center justify-between rounded-xl border border-stone-200 bg-white p-4 shadow-sm hover:bg-stone-50">
          <span className="flex items-center gap-3"><FiCheckCircle className="text-xl text-green-600" aria-hidden="true" /><span><strong className="block text-sm">Cola de aprobaciones</strong><span className="text-xs text-stone-500">Revisa y modera el contenido de la comunidad</span></span></span>
          <FiArrowRight aria-hidden="true" />
        </Link>
      </section>
    </div>
  );
}

export async function loader() {
  try {
    const user = await getCurrentAdmin();
    if (!user) return redirect('/admin/login');
    const [orders, pizzas, ingredients, photos, profilePhotos, paymentSettings] = await Promise.all([
      getAdminOrders(), getAdminPizzas(), getAdminIngredients(), getAdminCommunityPhotos(), getAdminProfilePhotos(), getAdminPaymentSettings(),
    ]);
    return { user, orders, pizzas, ingredients, photos, profilePhotos, paymentSettings };
  } catch {
    clearSession();
    return redirect('/admin/login');
  }
}

export default AdminDashboard;
