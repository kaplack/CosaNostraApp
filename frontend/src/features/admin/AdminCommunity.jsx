import { useMemo, useState } from 'react';
import { FiCheck, FiEye, FiSearch, FiX } from 'react-icons/fi';
import { redirect, useLoaderData } from 'react-router-dom';
import { clearSession, getCurrentAdmin } from '../../services/apiAuth';
import { getAdminCommunityPhotos, getAdminProfilePhotos, moderateAdminCommunityPhoto, moderateAdminProfilePhoto } from '../../services/apiAdminCommunity';
import { formatDate } from '../../utils/helpers';

const moderationTabs = [
  ['pending', 'Pendientes'],
  ['approved', 'Aprobadas'],
  ['rejected', 'Rechazadas'],
  ['all', 'Todas'],
];

function formatModerationStatus(status) {
  return status === 'approved' ? 'Aprobada' : status === 'rejected' ? 'Rechazada' : 'Pendiente';
}

function statusClasses(status) {
  if (status === 'approved') return 'bg-green-100 text-green-800';
  if (status === 'rejected') return 'bg-red-100 text-red-700';
  return 'bg-amber-100 text-amber-800';
}

function ModerationIconAction({ label, onClick, disabled, tone = 'neutral', children }) {
  const tones = { neutral: 'border-stone-200 text-stone-600 hover:bg-stone-100', green: 'border-green-200 text-green-700 hover:bg-green-50', red: 'border-red-200 text-red-600 hover:bg-red-50' };
  return <span className="group relative inline-flex"><button type="button" onClick={onClick} disabled={disabled} aria-label={label} className={`grid h-10 w-10 place-items-center rounded-full border text-lg focus:outline-none focus:ring-2 focus:ring-stone-950 focus:ring-offset-2 disabled:opacity-40 ${tones[tone]}`}>{children}</button><span role="tooltip" className="pointer-events-none absolute bottom-full right-0 z-20 mb-2 whitespace-nowrap rounded bg-stone-950 px-2 py-1 text-xs font-semibold text-white opacity-0 shadow-lg group-hover:opacity-100 group-focus-within:opacity-100">{label}</span></span>;
}

function AdminCommunity() {
  const initial = useLoaderData();
  const [photos, setPhotos] = useState(initial.photos);
  const [profilePhotos, setProfilePhotos] = useState(initial.profilePhotos);
  const [error, setError] = useState('');
  const [savingId, setSavingId] = useState(null);
  const [activeTab, setActiveTab] = useState('pending');
  const [typeFilter, setTypeFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [preview, setPreview] = useState(null);

  const approvals = useMemo(() => [
    ...photos.map((pizza) => ({ id: `pizza-${pizza.id}`, sourceId: pizza.id, type: 'pizza_photo', typeLabel: 'Foto de pizza', imageUrl: pizza.realPhotoUrl, title: pizza.name, userName: pizza.creator?.publicName || 'Sin autor', reference: pizza.realPhotoOrderId ? `Pedido ${pizza.realPhotoOrderId}` : 'Pizza guardada', status: pizza.realPhotoStatus, createdAt: pizza.realPhotoUploadedAt })),
    ...profilePhotos.map((user) => ({ id: `profile-${user.id}`, sourceId: user.id, type: 'profile_photo', typeLabel: 'Foto de perfil', imageUrl: user.profilePhotoUrl, title: user.publicName || user.name, userName: user.publicName || user.name, reference: 'Perfil público', status: user.profilePhotoStatus, createdAt: user.profilePhotoUploadedAt })),
  ].sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)), [photos, profilePhotos]);

  const tabCounts = useMemo(() => Object.fromEntries(moderationTabs.map(([value]) => [value, value === 'all' ? approvals.length : approvals.filter((item) => item.status === value).length])), [approvals]);

  const visibleApprovals = useMemo(() => {
    const query = searchQuery.trim().toLocaleLowerCase();
    return approvals.filter((item) => {
      if (activeTab !== 'all' && item.status !== activeTab) return false;
      if (typeFilter !== 'all' && item.type !== typeFilter) return false;
      if (query && ![item.title, item.userName, item.reference].some((value) => String(value).toLocaleLowerCase().includes(query))) return false;
      return true;
    });
  }, [activeTab, approvals, searchQuery, typeFilter]);

  async function moderate(item, status) {
    if (status === 'rejected' && !window.confirm(`¿Rechazar ${item.typeLabel.toLocaleLowerCase()} de ${item.title}?`)) return;
    try {
      setSavingId(item.id);
      setError('');
      if (item.type === 'pizza_photo') {
        const updated = await moderateAdminCommunityPhoto(item.sourceId, status);
        setPhotos((current) => current.map((pizza) => pizza.id === updated.id ? { ...pizza, ...updated } : pizza));
      } else {
        const updated = await moderateAdminProfilePhoto(item.sourceId, status);
        setProfilePhotos((current) => current.map((user) => user.id === updated.id ? updated : user));
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingId(null);
    }
  }

  return (
    <div className="px-4 py-8 sm:px-6 lg:px-8">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-stone-500">Comunidad</p>
      <h1 className="mt-1 text-3xl font-semibold">Aprobaciones</h1>
      <p className="mt-2 text-sm text-stone-500">Revisa fotos de pizzas y perfiles antes de mostrarlas públicamente.</p>

      <div className="mt-6 overflow-x-auto border-b border-stone-200 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"><div className="flex min-w-max gap-1" role="tablist" aria-label="Estados de moderación">{moderationTabs.map(([value,label]) => <button type="button" role="tab" aria-selected={activeTab === value} key={value} onClick={() => setActiveTab(value)} className={`border-b-3 px-4 py-3 text-sm font-semibold ${activeTab === value ? 'border-yellow-500 text-stone-950' : 'border-transparent text-stone-500'}`}>{label}<span className={`ml-2 rounded-full px-2 py-0.5 text-xs ${activeTab === value ? 'bg-yellow-100' : 'bg-stone-100'}`}>{tabCounts[value]}</span></button>)}</div></div>

      <div className="mt-5 flex flex-col gap-3 sm:flex-row">
        <label className="relative min-w-0 flex-1"><span className="sr-only">Buscar aprobaciones</span><FiSearch className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" /><input type="search" value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} placeholder="Buscar por pizza, usuario o pedido" className="w-full rounded-md border border-stone-300 bg-white py-3 pl-10 pr-4 text-sm focus:border-stone-950 focus:outline-none" /></label>
        <select value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)} aria-label="Filtrar por tipo de contenido" className="rounded-md border border-stone-300 bg-white px-4 py-3 text-sm"><option value="all">Todos los tipos</option><option value="pizza_photo">Fotos de pizza</option><option value="profile_photo">Fotos de perfil</option></select>
      </div>

      {error && <p className="mt-5 rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {visibleApprovals.length === 0 ? <p className="mt-6 rounded-md border border-stone-200 bg-white p-5 text-sm text-stone-500">No hay aprobaciones con estos criterios.</p> : <>
        <div className="mt-6 space-y-3 md:hidden">{visibleApprovals.map((item) => <article key={item.id} className="rounded-md border border-stone-200 bg-white p-4 shadow-sm"><div className="flex gap-3"><button type="button" onClick={() => setPreview(item)} className="shrink-0" aria-label={`Ampliar ${item.typeLabel.toLocaleLowerCase()} de ${item.title}`}><img src={item.imageUrl} alt="" className={`h-20 w-20 border object-cover ${item.type === 'profile_photo' ? 'rounded-full' : 'rounded-md'}`} /></button><div className="min-w-0 flex-1"><div className="flex items-start justify-between gap-2"><div><p className="text-xs font-semibold uppercase text-stone-400">{item.typeLabel}</p><h2 className="font-semibold">{item.title}</h2></div><span className={`rounded-full px-2 py-1 text-[11px] font-semibold ${statusClasses(item.status)}`}>{formatModerationStatus(item.status)}</span></div><p className="mt-1 text-xs text-stone-500">{item.userName} · {item.reference}</p></div></div><div className="mt-3 grid grid-cols-3 gap-2 border-t pt-3"><button type="button" onClick={() => setPreview(item)} className="inline-flex items-center justify-center gap-1 rounded-md bg-stone-100 px-2 py-2 text-xs font-semibold"><FiEye /> Ver</button><button type="button" disabled={savingId === item.id || item.status === 'approved'} onClick={() => moderate(item,'approved')} className="inline-flex items-center justify-center gap-1 rounded-md bg-green-50 px-2 py-2 text-xs font-semibold text-green-700 disabled:opacity-40"><FiCheck /> Aprobar</button><button type="button" disabled={savingId === item.id || item.status === 'rejected'} onClick={() => moderate(item,'rejected')} className="inline-flex items-center justify-center gap-1 rounded-md bg-red-50 px-2 py-2 text-xs font-semibold text-red-600 disabled:opacity-40"><FiX /> Rechazar</button></div></article>)}</div>

        <div className="mt-6 hidden overflow-x-auto md:block"><table className="w-full min-w-[900px] border-collapse text-sm"><thead><tr className="border-b text-left"><th className="py-3 pr-4">Vista</th><th className="py-3 pr-4">Tipo</th><th className="py-3 pr-4">Contenido</th><th className="py-3 pr-4">Usuario</th><th className="py-3 pr-4">Referencia</th><th className="py-3 pr-4">Fecha</th><th className="py-3 pr-4">Estado</th><th className="py-3 text-right">Acciones</th></tr></thead><tbody>{visibleApprovals.map((item) => <tr key={item.id} className="border-b hover:bg-stone-50"><td className="py-3 pr-4"><button type="button" onClick={() => setPreview(item)} aria-label={`Ampliar imagen de ${item.title}`}><img src={item.imageUrl} alt="" className={`h-16 w-16 border object-cover ${item.type === 'profile_photo' ? 'rounded-full' : 'rounded-md'}`} /></button></td><td className="py-3 pr-4"><span className="rounded-full bg-stone-100 px-2.5 py-1 text-xs font-semibold">{item.typeLabel}</span></td><td className="py-3 pr-4 font-semibold">{item.title}</td><td className="py-3 pr-4">{item.userName}</td><td className="py-3 pr-4">{item.reference}</td><td className="py-3 pr-4 text-xs text-stone-500">{item.createdAt ? formatDate(item.createdAt) : 'Sin fecha'}</td><td className="py-3 pr-4"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusClasses(item.status)}`}>{formatModerationStatus(item.status)}</span></td><td className="py-3"><div className="flex justify-end gap-2"><ModerationIconAction label={`Ver imagen de ${item.title}`} onClick={() => setPreview(item)}><FiEye /></ModerationIconAction><ModerationIconAction label={`Aprobar ${item.title}`} onClick={() => moderate(item,'approved')} disabled={savingId === item.id || item.status === 'approved'} tone="green"><FiCheck /></ModerationIconAction><ModerationIconAction label={`Rechazar ${item.title}`} onClick={() => moderate(item,'rejected')} disabled={savingId === item.id || item.status === 'rejected'} tone="red"><FiX /></ModerationIconAction></div></td></tr>)}</tbody></table></div>
      </>}

      {preview && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4" role="dialog" aria-modal="true" aria-label={`Vista ampliada de ${preview.title}`} onClick={() => setPreview(null)}><div className="max-h-[92vh] w-full max-w-3xl overflow-hidden rounded-xl bg-white shadow-2xl" onClick={(event) => event.stopPropagation()}><div className="flex items-center justify-between border-b px-4 py-3"><div><h2 className="font-semibold">{preview.title}</h2><p className="text-xs text-stone-500">{preview.typeLabel} · {preview.userName}</p></div><button type="button" onClick={() => setPreview(null)} aria-label="Cerrar imagen" className="grid h-10 w-10 place-items-center rounded-full border"><FiX /></button></div><div className="grid max-h-[calc(92vh-70px)] place-items-center overflow-auto bg-stone-100 p-4"><img src={preview.imageUrl} alt={`${preview.typeLabel} de ${preview.title}`} className="max-h-[75vh] max-w-full object-contain" /></div></div></div>}
    </div>
  );
}

export async function loader() {
  try {
    const user = await getCurrentAdmin();
    if (!user) return redirect('/admin/login');
    const [photos, profilePhotos] = await Promise.all([getAdminCommunityPhotos(), getAdminProfilePhotos()]);
    return { photos, profilePhotos };
  } catch {
    clearSession();
    return redirect('/admin/login');
  }
}

export default AdminCommunity;
