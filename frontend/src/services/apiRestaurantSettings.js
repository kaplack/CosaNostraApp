import { API_URL } from '../config/api';
import { getStoredToken } from './apiAuth';

async function read(res) {
  const body = await res.json().catch(() => null);
  if (!res.ok) throw Error(body?.message || 'No pudimos cargar el horario');
  return body.data;
}

export async function getRestaurantSettings() {
  return read(await fetch(`${API_URL}/restaurant-settings`));
}

export async function getAdminRestaurantSettings() {
  return read(await fetch(`${API_URL}/admin/restaurant-settings`, {
    headers: { Authorization: `Bearer ${getStoredToken()}` },
  }));
}

export async function updateAdminRestaurantSettings(payload) {
  return read(await fetch(`${API_URL}/admin/restaurant-settings`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getStoredToken()}` },
    body: JSON.stringify(payload),
  }));
}
