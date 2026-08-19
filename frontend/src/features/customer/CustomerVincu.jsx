import { useEffect, useState } from 'react';
import { FiArrowLeft, FiExternalLink, FiGift, FiLink, FiRefreshCw, FiTrash2 } from 'react-icons/fi';
import { Link, redirect, useSearchParams } from 'react-router-dom';
import { getCurrentCustomer } from '../../services/apiCustomerAuth';
import {
  announceVincuStatus,
  beginVincuLink,
  disconnectVincu,
  getVincuBalance,
  getVincuStatus,
  getVincuTransactions,
  refreshVincuLink,
} from '../../services/apiVincu';

function formatDate(value) {
  if (!value) return '';
  return new Intl.DateTimeFormat('es-PE', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
}

function transactionSign(type) {
  return ['redeem', 'reversal'].includes(type) ? '-' : '+';
}

function transactionLabel(type) {
  return {
    earn: 'Puntos ganados',
    redeem: 'Recompensa canjeada',
    refund: 'Puntos devueltos',
    adjust: 'Ajuste de puntos',
    reversal: 'Reversion de puntos',
  }[type] || 'Movimiento Vincu';
}

function CustomerVincu() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [initialVincuResult] = useState(() => searchParams.get('vincu'));
  const [status, setStatus] = useState('loading');
  const [connection, setConnection] = useState(null);
  const [balance, setBalance] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [pagination, setPagination] = useState({ hasMore: false, nextCursor: null });
  const [message, setMessage] = useState('');

  useEffect(() => {
    const result = initialVincuResult;
    if (result === 'connected') setMessage('Tu cuenta Vincu quedo conectada.');
    if (result === 'denied') setMessage('Cancelaste la conexion con Vincu.');
    if (result === 'error') setMessage('No pudimos completar la conexion con Vincu. Intenta nuevamente.');
    if (result) setSearchParams({}, { replace: true });
    loadAccount();
  }, [initialVincuResult, setSearchParams]);

  async function loadAccount() {
    try {
      setStatus('loading');
      const nextConnection = await getVincuStatus();
      setConnection(nextConnection);
      announceVincuStatus(nextConnection.connected);
      if (nextConnection.connected) {
        const [nextBalance, nextTransactions] = await Promise.all([
          getVincuBalance(),
          getVincuTransactions(),
        ]);
        setBalance(nextBalance.balance);
        setTransactions(nextTransactions.data);
        setPagination(nextTransactions.pagination);
      } else {
        setBalance(null);
        setTransactions([]);
      }
      setStatus('idle');
    } catch (err) {
      setMessage(err.message);
      setStatus('error');
    }
  }

  async function connect() {
    try {
      setStatus('connecting');
      setMessage('');
      const result = await beginVincuLink();
      window.location.assign(result.authorizationUrl);
    } catch (err) {
      setMessage(err.message);
      setStatus('error');
    }
  }

  async function refresh() {
    try {
      setStatus('refreshing');
      await refreshVincuLink();
      await loadAccount();
    } catch (err) {
      setMessage(err.message);
      setStatus('error');
    }
  }

  async function disconnect() {
    if (!window.confirm('¿Quieres desconectar tu cuenta Vincu de Cosa Nostra?')) return;
    try {
      setStatus('disconnecting');
      await disconnectVincu();
      setMessage('Tu cuenta Vincu fue desconectada.');
      await loadAccount();
    } catch (err) {
      setMessage(err.message);
      setStatus('error');
    }
  }

  async function loadMore() {
    try {
      setStatus('more');
      const next = await getVincuTransactions({ cursor: pagination.nextCursor });
      setTransactions((current) => [...current, ...next.data]);
      setPagination(next.pagination);
      setStatus('idle');
    } catch (err) {
      setMessage(err.message);
      setStatus('error');
    }
  }

  const connected = connection?.connected;

  return (
    <div className="cn-paper min-h-full px-4 py-8">
      <div className="mx-auto max-w-3xl">
        <Link to="/account/orders" className="inline-flex items-center gap-2 text-xs font-black uppercase text-[#1779a8] underline"><FiArrowLeft /> Mi cuenta</Link>
        <div className="mt-3">
          <p className="text-xs font-black uppercase tracking-[0.18em] text-[#7c3aed]">Programa de puntos</p>
          <h1 className="cn-display mt-1 text-5xl uppercase italic leading-none">Mis puntos</h1>
          <p className="mt-2 max-w-2xl text-sm font-semibold text-stone-500">Conecta tu cuenta para consultar tu saldo oficial y tus movimientos sin salir de Cosa Nostra.</p>
        </div>

        {message && <p className={`mt-5 border-2 p-3 text-sm font-bold ${status === 'error' ? 'border-red-700 bg-red-100 text-red-700' : 'border-stone-950 bg-white'}`} role={status === 'error' ? 'alert' : 'status'}>{message}</p>}

        {status === 'loading' ? <p className="mt-8 text-sm font-semibold text-stone-500">Cargando Vincu...</p> : !connected ? (
          <section className="mt-7 border-[3px] border-stone-950 bg-[#fff8e8] p-6 shadow-[6px_6px_0_#111312] sm:p-8">
            <div className="grid h-16 w-16 place-items-center border-[3px] border-stone-950 bg-[#7c3aed] text-3xl text-white shadow-[3px_3px_0_#111312]"><FiLink /></div>
            <h2 className="cn-display mt-5 text-4xl uppercase italic">Conecta tu cuenta</h2>
            <p className="mt-2 max-w-xl text-sm font-semibold text-stone-600">Vincu te mostrara la informacion que Cosa Nostra solicita y te pedira autorizacion antes de conectar ambas cuentas.</p>
            <button type="button" onClick={connect} disabled={!connection?.configured || status === 'connecting'} className="mt-6 inline-flex items-center gap-2 border-[3px] border-stone-950 bg-[#f9bd16] px-5 py-3 text-xs font-black uppercase shadow-[3px_3px_0_#111312] disabled:opacity-50">
              <FiExternalLink /> {status === 'connecting' ? 'Abriendo Vincu...' : 'Conectar con Vincu'}
            </button>
            {!connection?.configured && <p className="mt-3 text-xs font-bold text-red-700">La integracion aun no esta disponible.</p>}
          </section>
        ) : (
          <>
            <section className="mt-7 border-[3px] border-stone-950 bg-[#7c3aed] p-6 text-white shadow-[6px_6px_0_#111312] sm:p-8">
              <p className="text-xs font-black uppercase tracking-[0.18em] text-[#f9bd16]">Saldo disponible</p>
              <p className="cn-display mt-2 text-6xl italic">{balance?.availablePoints ?? 0}</p>
              <p className="text-sm font-black uppercase">puntos Vincu</p>
              {balance?.reservedPoints > 0 && <p className="mt-3 text-xs font-semibold">{balance.reservedPoints} puntos reservados</p>}
              <p className="mt-2 text-[10px] font-semibold text-purple-200">Actualizado {formatDate(balance?.asOf)}</p>
            </section>

            <div className="mt-5 flex flex-wrap gap-3">
              <Link to="/account/catalogo" className="inline-flex items-center gap-2 border-2 border-stone-950 bg-[#f9bd16] px-4 py-2 text-xs font-black uppercase"><FiGift /> Ver catálogo</Link>
              <button type="button" onClick={refresh} disabled={status === 'refreshing'} className="inline-flex items-center gap-2 border-2 border-stone-950 bg-white px-4 py-2 text-xs font-black uppercase"><FiRefreshCw /> Actualizar</button>
              <button type="button" onClick={disconnect} disabled={status === 'disconnecting'} className="inline-flex items-center gap-2 border-2 border-stone-950 bg-white px-4 py-2 text-xs font-black uppercase text-[#d7261e]"><FiTrash2 /> Desconectar</button>
            </div>

            <section className="mt-8">
              <p className="text-xs font-black uppercase tracking-[0.18em] text-[#d7261e]">Historial oficial</p>
              <h2 className="cn-display mt-1 text-4xl uppercase italic">Movimientos</h2>
              {transactions.length === 0 ? <div className="mt-5 border-[3px] border-stone-950 bg-white p-5 text-sm font-semibold">Todavia no tienes movimientos Vincu.</div> : (
                <div className="mt-5 border-[3px] border-stone-950 bg-white">
                  {transactions.map((transaction) => (
                    <article key={transaction.id} className="flex items-center justify-between gap-4 border-b-2 border-stone-200 p-4 last:border-b-0">
                      <div className="min-w-0"><p className="font-black uppercase">{transaction.note || transactionLabel(transaction.type)}</p><p className="mt-1 text-xs font-semibold text-stone-500">{formatDate(transaction.createdAt)}</p>{transaction.externalReference && <p className="mt-1 truncate text-[10px] text-stone-400">Ref. {transaction.externalReference}</p>}</div>
                      <p className={`text-xl font-black ${transactionSign(transaction.type) === '-' ? 'text-[#d7261e]' : 'text-green-700'}`}>{transactionSign(transaction.type)}{transaction.points}</p>
                    </article>
                  ))}
                </div>
              )}
              {pagination.hasMore && <button type="button" onClick={loadMore} disabled={status === 'more'} className="mt-4 border-[3px] border-stone-950 bg-[#f9bd16] px-4 py-3 text-xs font-black uppercase shadow-[3px_3px_0_#111312]">{status === 'more' ? 'Cargando...' : 'Ver mas movimientos'}</button>}
            </section>
          </>
        )}
      </div>
    </div>
  );
}

export async function loader() {
  try {
    const customer = await getCurrentCustomer();
    if (!customer) return redirect('/login');
    return null;
  } catch {
    return redirect('/login');
  }
}

export default CustomerVincu;
