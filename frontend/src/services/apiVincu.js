import { API_URL } from '../config/api';
import { getStoredCustomerToken } from './apiCustomerAuth';

export const VINCU_STATUS_EVENT = 'cosanostra:vincu-status';

export function announceVincuStatus(connected) {
  window.dispatchEvent(new CustomEvent(VINCU_STATUS_EVENT, { detail: { connected } }));
}

async function request(path, options = {}) {
  const token = getStoredCustomerToken();
  const res = await fetch(`${API_URL}/integrations/vincu${path}`, {
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
      Authorization: `Bearer ${token}`,
    },
  });
  if (res.status === 204) return null;
  const body = await res.json().catch(() => null);
  if (!res.ok) throw Error(body?.message || 'No pudimos comunicarnos con Vincu');
  return body.data;
}

export function getVincuStatus() {
  return request('/status');
}

export function beginVincuLink() {
  return request('/link-authorization', { method: 'POST' });
}

export function refreshVincuLink() {
  return request('/refresh', { method: 'POST' });
}

export function disconnectVincu() {
  return request('/link', { method: 'DELETE' });
}

export function getVincuBalance() {
  return request('/balance');
}

export function getVincuTransactions({ cursor, limit = 25 } = {}) {
  const params = new URLSearchParams({ limit: String(limit) });
  if (cursor) params.set('cursor', cursor);
  return request(`/transactions?${params}`);
}

export function getVincuRewards({ cursor, limit = 25 } = {}) {
  const params = new URLSearchParams({ limit: String(limit) });
  if (cursor) params.set('cursor', cursor);
  return request(`/rewards?${params}`);
}
