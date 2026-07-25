import { useState } from 'react';
import { redirect, useLoaderData } from 'react-router-dom';
import { clearSession, getCurrentAdmin } from '../../services/apiAuth';
import { getAdminCommunityPhotos, getAdminProfilePhotos, moderateAdminCommunityPhoto, moderateAdminProfilePhoto } from '../../services/apiAdminCommunity';

function AdminCommunity() {
  const initial = useLoaderData();
  const [photos, setPhotos] = useState(initial.photos);
  const [profilePhotos, setProfilePhotos] = useState(initial.profilePhotos);
  const [error, setError] = useState('');
  const [savingId, setSavingId] = useState(null);

  async function moderate(pizza, status) {
    try {
      setSavingId(pizza.id);
      setError('');
      const updated = await moderateAdminCommunityPhoto(pizza.id, status);
      setPhotos((current) => current.map((item) => item.id === updated.id ? { ...item, ...updated } : item));
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingId(null);
    }
  }

  async function moderateProfile(user, status) {
    try {
      setSavingId(`profile-${user.id}`);
      setError('');
      const updated = await moderateAdminProfilePhoto(user.id, status);
      setProfilePhotos((current) => current.map((item) => item.id === updated.id ? updated : item));
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingId(null);
    }
  }

  return (
    <div className="px-4 py-8 sm:px-6 lg:px-8">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-stone-500">Comunidad</p>
      <h1 className="mt-1 text-3xl font-semibold">Fotos reales</h1>
      <p className="mt-2 text-sm text-stone-500">Aprueba únicamente fotos que correspondan a la pizza y sean apropiadas para mostrarse públicamente.</p>
      {error && <p className="mt-5 rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      {photos.length === 0 ? (
        <p className="mt-8 rounded-md border border-stone-200 bg-white p-5 text-sm text-stone-500">No hay fotos pendientes ni revisadas.</p>
      ) : (
        <div className="mt-7 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {photos.map((pizza) => (
            <article key={pizza.id} className="overflow-hidden rounded-md border border-stone-200 bg-white shadow-sm">
              <img src={pizza.realPhotoUrl} alt={`Foto de ${pizza.name}`} className="aspect-square w-full object-cover" />
              <div className="p-4">
                <h2 className="text-lg font-semibold">{pizza.name}</h2>
                <p className="text-sm text-stone-500">Por {pizza.creator.publicName} · Pedido {pizza.realPhotoOrderId}</p>
                <p className="mt-2 text-xs font-semibold uppercase text-stone-500">Estado: {pizza.realPhotoStatus === 'pending' ? 'Pendiente' : pizza.realPhotoStatus === 'approved' ? 'Aprobada' : 'Rechazada'}</p>
                <div className="mt-4 flex gap-2">
                  <button type="button" disabled={savingId === pizza.id} onClick={() => moderate(pizza, 'approved')} className="rounded-full bg-green-600 px-4 py-2 text-xs font-semibold uppercase text-white disabled:opacity-50">Aprobar</button>
                  <button type="button" disabled={savingId === pizza.id} onClick={() => moderate(pizza, 'rejected')} className="rounded-full bg-red-600 px-4 py-2 text-xs font-semibold uppercase text-white disabled:opacity-50">Rechazar</button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <section className="mt-12 border-t-2 border-stone-200 pt-8">
        <h2 className="text-2xl font-semibold">Fotos de perfil</h2>
        {profilePhotos.length === 0 ? <p className="mt-5 rounded-md border border-stone-200 bg-white p-5 text-sm text-stone-500">No hay fotos de perfil para revisar.</p> : <div className="mt-6 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{profilePhotos.map((user) => <article key={user.id} className="rounded-md border border-stone-200 bg-white p-4 shadow-sm"><img src={user.profilePhotoUrl} alt={user.publicName || user.name} className="mx-auto aspect-square w-40 rounded-full border-2 border-stone-950 object-cover" /><h3 className="mt-4 text-center font-semibold">{user.publicName || user.name}</h3><p className="mt-1 text-center text-xs font-semibold uppercase text-stone-500">{user.profilePhotoStatus === 'pending' ? 'Pendiente' : user.profilePhotoStatus === 'approved' ? 'Aprobada' : 'Rechazada'}</p><div className="mt-4 flex justify-center gap-2"><button type="button" disabled={savingId === `profile-${user.id}`} onClick={() => moderateProfile(user, 'approved')} className="rounded-full bg-green-600 px-4 py-2 text-xs font-semibold uppercase text-white disabled:opacity-50">Aprobar</button><button type="button" disabled={savingId === `profile-${user.id}`} onClick={() => moderateProfile(user, 'rejected')} className="rounded-full bg-red-600 px-4 py-2 text-xs font-semibold uppercase text-white disabled:opacity-50">Rechazar</button></div></article>)}</div>}
      </section>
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
