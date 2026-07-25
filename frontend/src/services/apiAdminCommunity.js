import { API_URL } from '../config/api';
import { getStoredToken } from './apiAuth';

async function getJson(res, fallbackMessage) {
  const body = await res.json().catch(() => null);
  if (!res.ok) throw Error(body?.message || fallbackMessage);
  return body;
}

function headers() {
  return { 'Content-Type': 'application/json', Authorization: `Bearer ${getStoredToken()}` };
}

export async function getAdminCommunityPhotos() {
  const res = await fetch(`${API_URL}/admin/community/photos`, { headers: headers() });
  const { data } = await getJson(res, 'No pudimos cargar las fotos');
  return data;
}

export async function moderateAdminCommunityPhoto(id, status) {
  const res = await fetch(`${API_URL}/admin/community/photos/${id}`, {
    method: 'PATCH', body: JSON.stringify({ status }), headers: headers(),
  });
  const { data } = await getJson(res, 'No pudimos moderar la foto');
  return data;
}
