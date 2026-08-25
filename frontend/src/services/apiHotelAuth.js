import { API_URL } from '../config/api';
const TOKEN = 'cosanostra_hotel_token'; const USER = 'cosanostra_hotel_user';
async function json(res, message) { const body = await res.json().catch(() => null); if (!res.ok) throw Error(body?.message || message); return body.data; }
export async function loginHotel(credentials) { const data = await json(await fetch(`${API_URL}/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(credentials) }), 'No pudimos iniciar sesión'); if (data.user.role !== 'hotel') throw Error('Esta cuenta no pertenece a un hotel'); localStorage.setItem(TOKEN, data.token); localStorage.setItem(USER, JSON.stringify(data.user)); return data; }
export function clearHotelSession() { localStorage.removeItem(TOKEN); localStorage.removeItem(USER); }
export async function getHotelDashboard() { const token = localStorage.getItem(TOKEN); if (!token) return null; return json(await fetch(`${API_URL}/hotels/me/dashboard`, { headers: { Authorization: `Bearer ${token}` } }), 'La sesión del hotel no es válida'); }
