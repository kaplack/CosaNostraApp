import { useEffect, useState } from 'react';
import { FiArrowLeft, FiAward, FiRefreshCw } from 'react-icons/fi';
import { Link, redirect } from 'react-router-dom';
import { getCurrentCustomer } from '../../services/apiCustomerAuth';
import {
  getVincuBalance,
  getVincuRewards,
  getVincuStatus,
} from '../../services/apiVincu';

function availability(reward, availablePoints) {
  if (!reward.available) return { label: 'No disponible', className: 'bg-stone-300 text-stone-700' };
  const missing = Math.max(0, reward.pointsRequired - availablePoints);
  if (missing > 0) return { label: `Te faltan ${missing} puntos`, className: 'bg-[#f9bd16] text-stone-950' };
  return { label: 'Puedes canjear', className: 'bg-green-700 text-white' };
}

function CustomerVincuCatalog() {
  const [status, setStatus] = useState('loading');
  const [balance, setBalance] = useState(null);
  const [rewards, setRewards] = useState([]);
  const [pagination, setPagination] = useState({ hasMore: false, nextCursor: null });
  const [message, setMessage] = useState('');

  useEffect(() => { loadCatalog(); }, []);

  async function loadCatalog() {
    try {
      setStatus('loading');
      setMessage('');
      const connection = await getVincuStatus();
      if (!connection.connected) {
        setStatus('not-connected');
        return;
      }
      const [nextBalance, nextRewards] = await Promise.all([
        getVincuBalance(),
        getVincuRewards(),
      ]);
      setBalance(nextBalance.balance);
      setRewards(nextRewards.data || []);
      setPagination(nextRewards.pagination || { hasMore: false, nextCursor: null });
      setStatus('idle');
    } catch (err) {
      setMessage(err.message);
      setStatus('error');
    }
  }

  async function loadMore() {
    try {
      setStatus('more');
      const next = await getVincuRewards({ cursor: pagination.nextCursor });
      setRewards((current) => [...current, ...(next.data || [])]);
      setPagination(next.pagination || { hasMore: false, nextCursor: null });
      setStatus('idle');
    } catch (err) {
      setMessage(err.message);
      setStatus('error');
    }
  }

  const availablePoints = balance?.availablePoints ?? 0;

  return (
    <div className="cn-paper min-h-full px-4 py-8">
      <div className="mx-auto max-w-5xl">
        <Link to="/account/vincu" className="inline-flex items-center gap-2 text-xs font-black uppercase text-[#1779a8] underline"><FiArrowLeft /> Mis puntos</Link>
        <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.18em] text-[#d7261e]">Únete a la familia</p>
            <h1 className="cn-display mt-1 text-5xl uppercase italic leading-none">Catálogo</h1>
            <p className="mt-2 max-w-2xl text-sm font-semibold text-stone-500">Descubre las recompensas disponibles y revisa cuántos puntos necesitas.</p>
          </div>
          {balance && <div className="border-[3px] border-stone-950 bg-[#7c3aed] px-5 py-3 text-white shadow-[4px_4px_0_#111312]"><p className="text-[10px] font-black uppercase text-[#f9bd16]">Tu saldo</p><p className="cn-display text-3xl italic">{availablePoints} puntos</p></div>}
        </div>

        {message && <p className="mt-5 border-2 border-red-700 bg-red-100 p-3 text-sm font-bold text-red-700" role="alert">{message}</p>}
        {status === 'loading' && <p className="mt-8 text-sm font-semibold text-stone-500">Cargando catálogo...</p>}
        {status === 'not-connected' && <section className="mt-7 border-[3px] border-stone-950 bg-white p-6 shadow-[5px_5px_0_#111312]"><h2 className="cn-display text-3xl uppercase italic">Conecta tu cuenta</h2><p className="mt-2 text-sm font-semibold text-stone-600">Necesitas vincular Vincu para consultar recompensas.</p><Link to="/account/vincu" className="mt-4 inline-flex border-[3px] border-stone-950 bg-[#f9bd16] px-4 py-3 text-xs font-black uppercase">Ir a Mis puntos</Link></section>}

        {!['loading', 'not-connected'].includes(status) && rewards.length === 0 && <div className="mt-7 border-[3px] border-stone-950 bg-white p-6 text-sm font-semibold shadow-[5px_5px_0_#111312]">Todavía no hay recompensas disponibles.</div>}

        {rewards.length > 0 && <section className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {rewards.map((reward) => {
            const state = availability(reward, availablePoints);
            return <article key={reward.id} className="flex flex-col overflow-hidden border-[3px] border-stone-950 bg-[#fff8e8] shadow-[6px_6px_0_#111312]">
              {reward.thumbnailUrl ? <img src={reward.thumbnailUrl} alt="" className="aspect-[4/3] w-full border-b-[3px] border-stone-950 object-cover" /> : <div className="grid aspect-[4/3] place-items-center border-b-[3px] border-stone-950 bg-[#1779a8] text-6xl text-white"><FiAward /></div>}
              <div className="flex flex-1 flex-col p-5">
                <span className={`self-start border-2 border-stone-950 px-2 py-1 text-[10px] font-black uppercase ${state.className}`}>{state.label}</span>
                <h2 className="cn-display mt-4 text-3xl uppercase italic leading-tight">{reward.name}</h2>
                {reward.description && <p className="mt-2 text-sm font-semibold text-stone-600">{reward.description}</p>}
                <div className="mt-auto pt-5"><p className="text-xs font-black uppercase text-[#7c3aed]">{reward.pointsRequired} puntos</p>{reward.availableQuantity !== null && reward.availableQuantity !== undefined && <p className="mt-1 text-[10px] font-semibold text-stone-500">{reward.availableQuantity} disponibles</p>}</div>
              </div>
            </article>;
          })}
        </section>}

        {pagination.hasMore && <button type="button" onClick={loadMore} disabled={status === 'more'} className="mt-7 border-[3px] border-stone-950 bg-[#f9bd16] px-4 py-3 text-xs font-black uppercase shadow-[3px_3px_0_#111312]">{status === 'more' ? 'Cargando...' : 'Ver más recompensas'}</button>}
        {status === 'error' && <button type="button" onClick={loadCatalog} className="mt-4 inline-flex items-center gap-2 border-2 border-stone-950 bg-white px-4 py-2 text-xs font-black uppercase"><FiRefreshCw /> Reintentar</button>}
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

export default CustomerVincuCatalog;
