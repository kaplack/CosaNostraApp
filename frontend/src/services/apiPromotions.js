import { API_URL } from '../config/api';
import { getStoredToken } from './apiAuth';

async function json(res, message) { const body = await res.json().catch(() => null); if (!res.ok) throw Error(body?.message || message); return body.data; }
const authHeaders = () => ({ 'Content-Type': 'application/json', Authorization: `Bearer ${getStoredToken()}` });
export async function getPromotions() { return json(await fetch(`${API_URL}/promotions`), 'No pudimos cargar las promociones'); }
export async function getAdminPromotions() { return json(await fetch(`${API_URL}/admin/promotions`, { headers: authHeaders() }), 'No pudimos cargar las promociones'); }
export async function createAdminPromotion(data) { return json(await fetch(`${API_URL}/admin/promotions`, { method: 'POST', headers: authHeaders(), body: JSON.stringify(data) }), 'No pudimos crear la promoción'); }
export async function updateAdminPromotion(id, data) { return json(await fetch(`${API_URL}/admin/promotions/${id}`, { method: 'PATCH', headers: authHeaders(), body: JSON.stringify(data) }), 'No pudimos actualizar la promoción'); }
export async function archiveAdminPromotion(id) { return json(await fetch(`${API_URL}/admin/promotions/${id}`, { method: 'DELETE', headers: authHeaders() }), 'No pudimos archivar la promoción'); }
export async function uploadAdminPromotionImage(id, file) { const form = new FormData(); form.append('image', file); return json(await fetch(`${API_URL}/admin/promotions/${id}/image`, { method: 'POST', headers: { Authorization: `Bearer ${getStoredToken()}` }, body: form }), 'No pudimos subir la imagen'); }
