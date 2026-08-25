import { API_URL } from '../config/api';
import { getStoredToken } from './apiAuth';

async function request(path, options = {}) {
  const response = await fetch(`${API_URL}/admin/push${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${getStoredToken()}`,
      ...options.headers,
    },
  });
  const body = response.status === 204 ? null : await response.json().catch(() => null);
  if (!response.ok) throw new Error(body?.message || 'No pudimos configurar las notificaciones');
  return body?.data || null;
}

export function getPushConfiguration() {
  return request('/configuration');
}

export function savePushSubscription(subscription) {
  return request('/subscriptions', {
    method: 'POST',
    body: JSON.stringify({ subscription }),
  });
}

export function deletePushSubscription(endpoint) {
  return request('/subscriptions', {
    method: 'DELETE',
    body: JSON.stringify({ endpoint }),
  });
}
