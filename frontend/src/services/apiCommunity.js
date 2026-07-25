import { API_URL } from '../config/api';
import { getStoredCustomerToken } from './apiCustomerAuth';

async function getJson(res, fallbackMessage) {
  const body = await res.json().catch(() => null);
  if (!res.ok) throw Error(body?.message || fallbackMessage);
  return body;
}

export async function getPublicPizza(slug) {
  const res = await fetch(`${API_URL}/community/pizzas/${slug}`);
  const { data } = await getJson(res, 'No pudimos cargar esta pizza');
  return data;
}

export async function getCommunityPizzas({ limit } = {}) {
  const query = limit ? `?limit=${limit}` : '';
  const token = getStoredCustomerToken();
  const res = await fetch(`${API_URL}/community/pizzas${query}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  const { data } = await getJson(res, 'No pudimos cargar las pizzas de la comunidad');
  return data;
}

function customerHeaders() {
  const token = getStoredCustomerToken();
  return { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` };
}

export async function setPublicPizzaLike(slug, liked) {
  const res = await fetch(`${API_URL}/community/pizzas/${encodeURIComponent(slug)}/like`, {
    method: liked ? 'PUT' : 'DELETE',
    headers: customerHeaders(),
  });
  const { data } = await getJson(res, 'No pudimos actualizar el like');
  return data;
}

export async function getPublicPizzaComments(slug) {
  const token = getStoredCustomerToken();
  const res = await fetch(`${API_URL}/community/pizzas/${encodeURIComponent(slug)}/comments`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  const { data } = await getJson(res, 'No pudimos cargar los comentarios');
  return data;
}

export async function createPublicPizzaComment(slug, body) {
  const res = await fetch(`${API_URL}/community/pizzas/${encodeURIComponent(slug)}/comments`, {
    method: 'POST', body: JSON.stringify({ body }), headers: customerHeaders(),
  });
  const { data } = await getJson(res, 'No pudimos publicar el comentario');
  return data;
}

export async function deletePublicPizzaComment(commentId) {
  const res = await fetch(`${API_URL}/community/comments/${commentId}`, {
    method: 'DELETE', headers: customerHeaders(),
  });
  if (!res.ok) throw Error('No pudimos eliminar el comentario');
}

export async function getPublicCreator(slug) {
  const res = await fetch(`${API_URL}/community/creators/${slug}`);
  const { data } = await getJson(res, 'No pudimos cargar este creador');
  return data;
}

export function getPublicPizzaSharePhotoUrl(slug) {
  return `${API_URL}/community/pizzas/${encodeURIComponent(slug)}/share-photo`;
}

export function getPublicPizzaShareIngredientUrl(slug, ingredientId) {
  return `${API_URL}/community/pizzas/${encodeURIComponent(slug)}/share-ingredients/${ingredientId}`;
}
