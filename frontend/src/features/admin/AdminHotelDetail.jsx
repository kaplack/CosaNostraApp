import { QRCodeSVG } from 'qrcode.react';
import { Link, useLoaderData, useRevalidator } from 'react-router-dom';
import { FiArrowLeft } from 'react-icons/fi';
import {
  createCommissionAdjustment,
  createHotelSettlement,
  getAdminHotelDashboard,
  updateHotelSettlement,
} from '../../services/apiHotels';
import { formatCurrency } from '../../utils/helpers';
export async function loader({ params }) {
  return getAdminHotelDashboard(params.hotelId);
}
export default function AdminHotelDetail() {
  const data = useLoaderData();
  const revalidator = useRevalidator();
  const { hotel, summary, orders, settlements, adjustments } = data;
  const qrUrl = `${window.location.origin}/hotel/${hotel.publicCode}`;
  async function generate() {
    await createHotelSettlement(hotel.id);
    revalidator.revalidate();
  }
  async function markPaid(settlement) {
    const reference = window.prompt(
      'Número de operación del Yape o transferencia',
    );
    if (!reference) return;
    const method = window.prompt(
      'Método de pago',
      hotel.payoutMethod || 'Yape',
    );
    if (!method) return;
    await updateHotelSettlement(hotel.id, settlement.id, {
      status: 'paid',
      paymentMethod: method,
      paymentReference: reference,
    });
    revalidator.revalidate();
  }
  async function adjust(order) {
    const amount = window.prompt('Importe comisionable devuelto o anulado');
    if (!amount) return;
    const reason = window.prompt('Motivo del ajuste');
    if (!reason) return;
    await createCommissionAdjustment(hotel.id, order.id, {
      baseDeduction: Number(amount),
      reason,
    });
    revalidator.revalidate();
  }
  return (
    <div className="p-5 sm:p-8">
      <Link
        to="/admin/hotels"
        className="mb-4 inline-flex items-center gap-2 text-sm font-bold text-stone-600 transition hover:text-stone-950"
      >
        <FiArrowLeft aria-hidden="true" />
        Volver a hoteles
      </Link>
      <h1 className="text-3xl font-bold">{hotel.name}</h1>
      <p className="mt-1 text-stone-500">{hotel.address}</p>
      <div className="mt-6 grid gap-4 sm:grid-cols-4">
        {[
          ['Pedidos', summary.orderCount],
          ['Por confirmar', formatCurrency(summary.pending)],
          ['Por liquidar', formatCurrency(summary.confirmed)],
          ['Pagado', formatCurrency(summary.paid)],
        ].map(([l, v]) => (
          <div key={l} className="rounded-xl border bg-white p-4">
            <p className="text-xs font-bold uppercase text-stone-500">{l}</p>
            <p className="mt-2 text-2xl font-black">{v}</p>
          </div>
        ))}
      </div>
      <div className="mt-8 grid gap-6 lg:grid-cols-[260px_1fr]">
        <div className="rounded-xl border bg-white p-5 text-center">
          <QRCodeSVG value={qrUrl} size={210} />
          <p className="mt-3 break-all text-xs">{qrUrl}</p>
          <button
            onClick={() => navigator.clipboard.writeText(qrUrl)}
            className="mt-3 rounded bg-stone-950 px-4 py-2 text-xs font-bold text-white"
          >
            Copiar enlace
          </button>
        </div>
        <div>
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold">Liquidaciones</h2>
            <button
              onClick={generate}
              disabled={!summary.confirmed}
              className="rounded bg-yellow-400 px-4 py-2 text-sm font-bold disabled:opacity-50"
            >
              Generar liquidación
            </button>
          </div>
          <div className="mt-3 overflow-x-auto rounded-xl border bg-white">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-stone-100 text-left">
                  <th className="p-3">Periodo</th>
                  <th className="p-3">Base</th>
                  <th className="p-3">Comisión</th>
                  <th className="p-3">Estado</th>
                  <th className="p-3"></th>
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
                    <td className="p-3 font-bold">
                      {formatCurrency(s.commissionTotal)}
                    </td>
                    <td className="p-3">{s.status}</td>
                    <td className="p-3">
                      {s.status !== 'paid' && (
                        <button
                          onClick={() => markPaid(s)}
                          className="font-bold underline"
                        >
                          Registrar pago
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      <h2 className="mt-10 text-xl font-bold">Pedidos del hotel</h2>
      <div className="mt-3 overflow-x-auto rounded-xl border bg-white">
        <table className="w-full min-w-[950px] text-sm">
          <thead>
            <tr className="bg-stone-100 text-left">
              {[
                'Pedido',
                'Fecha',
                'Habitación',
                'Total',
                'Base',
                '%',
                'Comisión',
                'Estado',
                'Acción',
              ].map((x) => (
                <th className="p-3" key={x}>
                  {x}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr className="border-t" key={o.id}>
                <td className="p-3 font-bold">#{o.id}</td>
                <td className="p-3">
                  {new Date(o.createdAt).toLocaleString('es-PE')}
                </td>
                <td className="p-3">{o.hotelRoom}</td>
                <td className="p-3">{formatCurrency(o.orderPrice)}</td>
                <td className="p-3">{formatCurrency(o.commissionBase)}</td>
                <td className="p-3">{o.commissionRate}%</td>
                <td className="p-3 font-bold">
                  {formatCurrency(o.commissionAmount)}
                </td>
                <td className="p-3">{o.commissionStatus}</td>
                <td className="p-3">
                  <button
                    onClick={() => adjust(o)}
                    className="font-bold underline"
                  >
                    Ajustar
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {adjustments.length > 0 && (
        <>
          <h2 className="mt-10 text-xl font-bold">Ajustes</h2>
          <div className="mt-3 overflow-x-auto rounded-xl border bg-white">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-stone-100 text-left">
                  <th className="p-3">Pedido</th>
                  <th className="p-3">Motivo</th>
                  <th className="p-3">Base</th>
                  <th className="p-3">Comisión</th>
                  <th className="p-3">Liquidación</th>
                </tr>
              </thead>
              <tbody>
                {adjustments.map((a) => (
                  <tr key={a.id} className="border-t">
                    <td className="p-3">#{a.orderId}</td>
                    <td className="p-3">{a.reason}</td>
                    <td className="p-3">{formatCurrency(a.baseAmount)}</td>
                    <td className="p-3 font-bold">
                      {formatCurrency(a.commissionAmount)}
                    </td>
                    <td className="p-3">{a.settlementId || 'Próxima'}</td>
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
