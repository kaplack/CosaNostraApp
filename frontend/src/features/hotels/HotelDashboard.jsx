import { useState } from 'react';
import { Link, redirect, useLoaderData } from 'react-router-dom';
import { FiArrowLeft } from 'react-icons/fi';
import { getCurrentCustomer } from '../../services/apiCustomerAuth';
import { getMyHotelDashboard } from '../../services/apiHotels';
import { formatCurrency } from '../../utils/helpers';
export async function loader({ params }) {
  try {
    const customer = await getCurrentCustomer();
    if (!customer)
      return redirect(`/login?redirect=/account/hotels/${params.hotelId}`);
    return await getMyHotelDashboard(params.hotelId);
  } catch {
    return redirect('/account/hotels');
  }
}
const statusLabel = {
  pending: 'Pendiente',
  confirmed: 'Confirmada',
  cancelled: 'Anulada',
  settled: 'Liquidada',
};
export default function HotelDashboard() {
  const { summary, orders, settlements, adjustments } = useLoaderData();
  const [open, setOpen] = useState(null);
  return (
    <div className="min-h-[620px] bg-stone-100">
      <main className="mx-auto max-w-6xl p-5 sm:p-8">
        <Link
          to="/account/hotels"
          className="mb-5 inline-flex items-center gap-2 text-sm font-black text-stone-600 transition hover:text-stone-950"
        >
          <FiArrowLeft aria-hidden="true" />
          Volver a hoteles
        </Link>
        <h1 className="cn-display text-5xl uppercase">Tus comisiones</h1>
        <p className="mt-2 text-sm text-stone-600">
          La comisión se calcula sobre productos comisionables después de
          descuentos. No incluye bebidas, delivery ni recargos.
        </p>
        <div className="mt-6 grid gap-4 sm:grid-cols-4">
          {[
            ['Pedidos', summary.orderCount],
            ['Pendientes', formatCurrency(summary.pending)],
            ['Saldo por pagar', formatCurrency(summary.confirmed)],
            ['Total pagado', formatCurrency(summary.paid)],
          ].map(([l, v]) => (
            <div
              key={l}
              className="border-2 border-stone-950 bg-white p-4 shadow-[3px_3px_0_#111312]"
            >
              <p className="text-xs font-black uppercase text-stone-500">{l}</p>
              <p className="mt-2 text-2xl font-black">{v}</p>
            </div>
          ))}
        </div>
        <h2 className="mt-10 text-xl font-black">Detalle de pedidos</h2>
        <div className="mt-3 overflow-x-auto border-2 border-stone-950 bg-white">
          <table className="w-full min-w-[820px] text-sm">
            <thead>
              <tr className="bg-stone-950 text-left text-white">
                {[
                  'Pedido',
                  'Fecha y hora',
                  'Habitación',
                  'Total',
                  'Base',
                  '%',
                  'Comisión',
                  'Estado',
                ].map((x) => (
                  <th className="p-3" key={x}>
                    {x}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <>
                  <tr
                    key={o.id}
                    onClick={() => setOpen(open === o.id ? null : o.id)}
                    className="cursor-pointer border-t hover:bg-yellow-50"
                  >
                    <td className="p-3 font-bold">#{o.id}</td>
                    <td className="p-3">
                      {new Date(o.createdAt).toLocaleString('es-PE')}
                    </td>
                    <td className="p-3">{o.hotelRoom}</td>
                    <td className="p-3">{formatCurrency(o.orderPrice)}</td>
                    <td className="p-3">{formatCurrency(o.commissionBase)}</td>
                    <td className="p-3">{o.commissionRate}%</td>
                    <td className="p-3 font-black">
                      {formatCurrency(o.commissionAmount)}
                    </td>
                    <td className="p-3">
                      {statusLabel[o.commissionStatus] || o.commissionStatus}
                    </td>
                  </tr>
                  {open === o.id && (
                    <tr key={`${o.id}-detail`}>
                      <td colSpan="8" className="bg-stone-100 p-4">
                        <table className="w-full">
                          <thead>
                            <tr className="text-left text-xs uppercase text-stone-500">
                              <th>Producto</th>
                              <th>Cantidad</th>
                              <th>Importe</th>
                              <th>Comisionable</th>
                              <th>Base</th>
                            </tr>
                          </thead>
                          <tbody>
                            {o.commissionBreakdown.map((item, i) => (
                              <tr key={i} className="border-t">
                                <td className="py-2">{item.name}</td>
                                <td>{item.quantity}</td>
                                <td>{formatCurrency(item.total)}</td>
                                <td>{item.commissionable ? 'Sí' : 'No'}</td>
                                <td>{formatCurrency(item.commissionBase)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </td>
                    </tr>
                  )}
                </>
              ))}
            </tbody>
          </table>
        </div>
        {adjustments.length > 0 && (
          <>
            <h2 className="mt-10 text-xl font-black">Ajustes</h2>
            <div className="mt-3 overflow-x-auto border-2 border-stone-950 bg-white">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-stone-950 text-left text-white">
                    <th className="p-3">Pedido</th>
                    <th className="p-3">Motivo</th>
                    <th className="p-3">Base</th>
                    <th className="p-3">Comisión</th>
                    <th className="p-3">Liquidación</th>
                  </tr>
                </thead>
                <tbody>
                  {adjustments.map((item) => (
                    <tr key={item.id} className="border-t">
                      <td className="p-3">#{item.orderId}</td>
                      <td className="p-3">{item.reason}</td>
                      <td className="p-3">{formatCurrency(item.baseAmount)}</td>
                      <td className="p-3 font-black">
                        {formatCurrency(item.commissionAmount)}
                      </td>
                      <td className="p-3">{item.settlementId || 'Próxima'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
        <h2 className="mt-10 text-xl font-black">Liquidaciones</h2>
        <div className="mt-3 overflow-x-auto border-2 border-stone-950 bg-white">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-stone-950 text-left text-white">
                <th className="p-3">Periodo</th>
                <th className="p-3">Base</th>
                <th className="p-3">Comisión</th>
                <th className="p-3">Estado</th>
                <th className="p-3">Operación</th>
              </tr>
            </thead>
            <tbody>
              {settlements.map((s) => (
                <tr key={s.id} className="border-t">
                  <td className="p-3">
                    {new Date(s.periodStart).toLocaleDateString('es-PE')} –{' '}
                    {new Date(s.periodEnd).toLocaleDateString('es-PE')}
                  </td>
                  <td className="p-3">{formatCurrency(s.commissionBase)}</td>
                  <td className="p-3 font-black">
                    {formatCurrency(s.commissionTotal)}
                  </td>
                  <td className="p-3">
                    {s.status === 'paid' ? 'Pagada' : 'Pendiente'}
                  </td>
                  <td className="p-3">{s.paymentReference || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}
