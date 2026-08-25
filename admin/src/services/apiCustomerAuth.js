import { API_URL } from '../config/api';
const CUSTOMER_TOKEN_KEY = 'cosanostra_customer_token';
const CUSTOMER_USER_KEY = 'cosanostra_customer_user';
export const CUSTOMER_SESSION_EVENT = 'cosanostra:customer-session';

async function getJson(res, fallbackMessage) {
  const body = await res.json().catch(() => null);

  if (!res.ok) {
    throw Error(body?.message || fallbackMessage);
  }

  return body;
}

export function getStoredCustomerToken() {
  return localStorage.getItem(CUSTOMER_TOKEN_KEY);
}

export function getStoredCustomer() {
  const token = getStoredCustomerToken();
  if (!token) {
    localStorage.removeItem(CUSTOMER_USER_KEY);
    return null;
  }

  const rawUser = localStorage.getItem(CUSTOMER_USER_KEY);
  if (!rawUser) return null;

  try {
    return JSON.parse(rawUser);
  } catch {
    clearCustomerSession();
    return null;
  }
}

export function storeCustomerSession({ token, user }) {
  localStorage.setItem(CUSTOMER_TOKEN_KEY, token);
  localStorage.setItem(CUSTOMER_USER_KEY, JSON.stringify(user));
  window.dispatchEvent(new Event(CUSTOMER_SESSION_EVENT));
}

export function clearCustomerSession() {
  localStorage.removeItem(CUSTOMER_TOKEN_KEY);
  localStorage.removeItem(CUSTOMER_USER_KEY);
  window.dispatchEvent(new Event(CUSTOMER_SESSION_EVENT));
}

export async function loginCustomer({ email, password }) {
  const res = await fetch(`${API_URL}/auth/login`, {
    method: 'POST',
    body: JSON.stringify({ email, password }),
    headers: {
      'Content-Type': 'application/json',
    },
  });
  const { data } = await getJson(res, 'No pudimos iniciar sesion');

  if (data.user.role !== 'customer') {
    throw Error('Esta cuenta no es de cliente');
  }

  storeCustomerSession(data);

  return data;
}

export async function registerCustomer({ name, email, phone, password }) {
  const res = await fetch(`${API_URL}/auth/register`, {
    method: 'POST',
    body: JSON.stringify({ name, email, phone, password }),
    headers: {
      'Content-Type': 'application/json',
    },
  });
  const { data } = await getJson(res, 'No pudimos crear la cuenta');

  storeCustomerSession(data);

  return data;
}

export async function getCurrentCustomer() {
  const token = getStoredCustomerToken();
  if (!token) {
    clearCustomerSession();
    return null;
  }

  const res = await fetch(`${API_URL}/auth/me`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (res.status === 401 || res.status === 403) {
    clearCustomerSession();
    return null;
  }

  const { data } = await getJson(res, 'Sesion invalida');

  if (data.user.role !== 'customer') {
    clearCustomerSession();
    return null;
  }

  storeCustomerSession({ token, user: data.user });

  return data.user;
}

export async function updateCustomerProfile({ publicName }) {
  const token = getStoredCustomerToken();
  const res = await fetch(`${API_URL}/auth/me`, {
    method: 'PATCH',
    body: JSON.stringify({ publicName }),
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  });
  const { data } = await getJson(res, 'No pudimos actualizar tu perfil');

  storeCustomerSession({ token, user: data.user });
  return data.user;
}

export async function uploadCustomerProfilePhoto(file) {
  const token = getStoredCustomerToken();
  const formData = new FormData();
  formData.append('profilePhoto', file);
  const res = await fetch(`${API_URL}/auth/me/profile-photo`, {
    method: 'POST',
    body: formData,
    headers: { Authorization: `Bearer ${token}` },
  });
  const { data } = await getJson(res, 'No pudimos subir tu foto de perfil');
  storeCustomerSession({ token, user: data.user });
  return data.user;
}
