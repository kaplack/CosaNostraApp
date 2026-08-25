import { API_URL } from '../config/api';
import { getStoredToken } from './apiAuth';
import { getStoredCustomerToken } from './apiCustomerAuth';
export const HOTEL_ACCESS_EVENT = 'cosanostra:hotel-access';

async function json(res, message) {
  const body = await res.json().catch(() => null);
  if (!res.ok) throw Error(body?.message || message);
  return body.data;
}
export async function getPublicHotel(code) {
  return json(
    await fetch(`${API_URL}/hotels/${encodeURIComponent(code)}`),
    'El enlace del hotel no esta disponible',
  );
}
export async function createHotelLead(data) {
  const result = await json(
    await fetch(`${API_URL}/hotels/leads`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${getStoredCustomerToken()}`,
      },
      body: JSON.stringify(data),
    }),
    'No pudimos registrar la solicitud',
  );
  window.dispatchEvent(new Event(HOTEL_ACCESS_EVENT));
  return result;
}
export async function getMyHotels() {
  return json(
    await fetch(`${API_URL}/hotels/me`, {
      headers: { Authorization: `Bearer ${getStoredCustomerToken()}` },
    }),
    'No pudimos cargar tus hoteles',
  );
}
export async function getMyHotelDashboard(id) {
  return json(
    await fetch(`${API_URL}/hotels/me/${id}/dashboard`, {
      headers: { Authorization: `Bearer ${getStoredCustomerToken()}` },
    }),
    'No pudimos cargar el panel del hotel',
  );
}
export async function getAdminHotelLeads() {
  return json(
    await fetch(`${API_URL}/admin/hotels/leads`, {
      headers: { Authorization: `Bearer ${getStoredToken()}` },
    }),
    'No pudimos cargar las solicitudes',
  );
}
export async function updateAdminHotelLead(id, status) {
  return json(
    await fetch(`${API_URL}/admin/hotels/leads/${id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${getStoredToken()}`,
      },
      body: JSON.stringify({ status }),
    }),
    'No pudimos actualizar la solicitud',
  );
}
export async function getAdminHotels() {
  return json(
    await fetch(`${API_URL}/admin/hotels`, {
      headers: { Authorization: `Bearer ${getStoredToken()}` },
    }),
    'No pudimos cargar los hoteles',
  );
}
export async function createAdminHotel(data) {
  return json(
    await fetch(`${API_URL}/admin/hotels`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${getStoredToken()}`,
      },
      body: JSON.stringify(data),
    }),
    'No pudimos crear el hotel',
  );
}
export async function updateAdminHotel(id, data) {
  return json(
    await fetch(`${API_URL}/admin/hotels/${id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${getStoredToken()}`,
      },
      body: JSON.stringify(data),
    }),
    'No pudimos actualizar el hotel',
  );
}
export async function getAdminHotelDashboard(id) {
  return json(
    await fetch(`${API_URL}/admin/hotels/${id}/dashboard`, {
      headers: { Authorization: `Bearer ${getStoredToken()}` },
    }),
    'No pudimos cargar el hotel',
  );
}
export async function createHotelSettlement(id) {
  return json(
    await fetch(`${API_URL}/admin/hotels/${id}/settlements`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${getStoredToken()}`,
      },
      body: '{}',
    }),
    'No pudimos generar la liquidacion',
  );
}
export async function updateHotelSettlement(hotelId, settlementId, data) {
  return json(
    await fetch(
      `${API_URL}/admin/hotels/${hotelId}/settlements/${settlementId}`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${getStoredToken()}`,
        },
        body: JSON.stringify(data),
      },
    ),
    'No pudimos actualizar la liquidacion',
  );
}
export async function createCommissionAdjustment(hotelId, orderId, data) {
  return json(
    await fetch(
      `${API_URL}/admin/hotels/${hotelId}/orders/${orderId}/adjustments`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${getStoredToken()}`,
        },
        body: JSON.stringify(data),
      },
    ),
    'No pudimos registrar el ajuste',
  );
}

const HOTEL_ATTRIBUTION_KEY = 'cosanostra_hotel_attribution';
export function storeHotelAttribution(hotel) {
  localStorage.setItem(
    HOTEL_ATTRIBUTION_KEY,
    JSON.stringify({
      code: hotel.publicCode,
      name: hotel.name,
      address: hotel.address,
      position: hotel.position,
      expiresAt: Date.now() + 24 * 60 * 60 * 1000,
    }),
  );
}
export function getHotelAttribution() {
  try {
    const value = JSON.parse(localStorage.getItem(HOTEL_ATTRIBUTION_KEY));
    if (!value || value.expiresAt < Date.now()) {
      localStorage.removeItem(HOTEL_ATTRIBUTION_KEY);
      return null;
    }
    return value;
  } catch {
    return null;
  }
}
export function clearHotelAttribution() {
  localStorage.removeItem(HOTEL_ATTRIBUTION_KEY);
}
