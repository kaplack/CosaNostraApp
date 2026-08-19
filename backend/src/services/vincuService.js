import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

let cachedToken = null;
let cachedTokenExpiresAt = 0;

function configurationError() {
  const err = new Error('La integracion con Vincu todavia no esta configurada');
  err.statusCode = 503;
  return err;
}

export function isVincuConfigured() {
  return Boolean(
    env.vincuApiUrl &&
    env.vincuClientId &&
    env.vincuClientSecret &&
    env.vincuKeyId &&
    env.vincuPrivateKeyBase64 &&
    env.vincuCallbackUrl &&
    env.vincuFrontendReturnUrl
  );
}

function requireConfiguration() {
  if (!isVincuConfigured()) throw configurationError();
}

function getPrivateKey() {
  try {
    return Buffer.from(env.vincuPrivateKeyBase64, 'base64').toString('utf8');
  } catch {
    throw configurationError();
  }
}

async function parseResponse(res) {
  const body = await res.json().catch(() => null);
  if (res.ok) return body;

  const err = new Error(body?.message || 'Vincu no pudo completar la solicitud');
  err.statusCode = [400, 401, 403, 404, 409, 422, 429].includes(res.status) ? res.status : 502;
  err.vincuCode = body?.code;
  err.requestId = body?.requestId;
  throw err;
}

async function getAccessToken({ forceRefresh = false } = {}) {
  requireConfiguration();
  if (!forceRefresh && cachedToken && Date.now() < cachedTokenExpiresAt - 30_000) return cachedToken;

  const params = new URLSearchParams({
    grant_type: 'client_credentials',
    client_id: env.vincuClientId,
    client_secret: env.vincuClientSecret,
    scope: env.vincuScopes.join(' '),
  });
  const res = await fetch(`${env.vincuApiUrl}/oauth/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: params,
    signal: AbortSignal.timeout(env.vincuRequestTimeoutMs),
  });
  const body = await parseResponse(res);
  cachedToken = body.access_token;
  cachedTokenExpiresAt = Date.now() + Number(body.expires_in || 900) * 1000;
  return cachedToken;
}

async function partnerRequest(path, options = {}, retryAuth = true) {
  const token = await getAccessToken();
  const res = await fetch(`${env.vincuApiUrl}${path}`, {
    ...options,
    signal: options.signal || AbortSignal.timeout(env.vincuRequestTimeoutMs),
    headers: {
      Accept: 'application/json',
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
      Authorization: `Bearer ${token}`,
    },
  });

  if (res.status === 401 && retryAuth) {
    cachedToken = null;
    cachedTokenExpiresAt = 0;
    await getAccessToken({ forceRefresh: true });
    return partnerRequest(path, options, false);
  }
  if (res.status === 204) return null;
  return parseResponse(res);
}

export function createIdentityAssertion(user) {
  requireConfiguration();
  const nameParts = String(user.name || '').trim().split(/\s+/).filter(Boolean);
  return jwt.sign(
    {
      sub: String(user.id),
      jti: crypto.randomUUID(),
      firstName: nameParts.shift() || 'Cliente',
      lastName: nameParts.join(' ') || undefined,
      email: user.email || undefined,
      phone: user.phone || undefined,
    },
    getPrivateKey(),
    {
      algorithm: 'RS256',
      keyid: env.vincuKeyId,
      issuer: env.vincuClientId,
      audience: 'vincu:partner-link',
      expiresIn: '5m',
    }
  );
}

export function createPkceValues() {
  const codeVerifier = crypto.randomBytes(48).toString('base64url');
  return {
    codeVerifier,
    codeChallenge: crypto.createHash('sha256').update(codeVerifier).digest('base64url'),
    state: crypto.randomBytes(32).toString('base64url'),
  };
}

export function hashState(state) {
  return crypto.createHash('sha256').update(state).digest('hex');
}

function encryptionKey() {
  return crypto.createHash('sha256').update(env.jwtSecret).digest();
}

export function encryptTemporaryValue(value) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', encryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()]);
  return [iv, cipher.getAuthTag(), encrypted].map((part) => part.toString('base64url')).join('.');
}

export function decryptTemporaryValue(value) {
  const [ivRaw, tagRaw, encryptedRaw] = String(value).split('.');
  const decipher = crypto.createDecipheriv('aes-256-gcm', encryptionKey(), Buffer.from(ivRaw, 'base64url'));
  decipher.setAuthTag(Buffer.from(tagRaw, 'base64url'));
  return Buffer.concat([
    decipher.update(Buffer.from(encryptedRaw, 'base64url')),
    decipher.final(),
  ]).toString('utf8');
}

export function createLinkAuthorization(payload) {
  return partnerRequest('/link-authorizations', { method: 'POST', body: JSON.stringify(payload) });
}

export function exchangeLinkAuthorization(payload) {
  return partnerRequest('/link-authorizations/exchange', { method: 'POST', body: JSON.stringify(payload) });
}

export function getLink(linkId) {
  return partnerRequest(`/links/${encodeURIComponent(linkId)}`);
}

export function revokeLink(linkId) {
  return partnerRequest(`/links/${encodeURIComponent(linkId)}`, { method: 'DELETE' });
}

export function getBalance(linkId) {
  return partnerRequest(`/links/${encodeURIComponent(linkId)}/balance`);
}

export function getTransactions(linkId, { cursor, limit = 25 } = {}) {
  const params = new URLSearchParams({ limit: String(limit) });
  if (cursor) params.set('cursor', cursor);
  return partnerRequest(`/links/${encodeURIComponent(linkId)}/transactions?${params}`);
}

export function getRewards(linkId, { cursor, limit = 25 } = {}) {
  const params = new URLSearchParams({ linkId, limit: String(limit) });
  if (cursor) params.set('cursor', cursor);
  return partnerRequest(`/rewards?${params}`);
}

export function createPurchase(payload, idempotencyKey) {
  return partnerRequest('/purchases', {
    method: 'POST',
    headers: { 'Idempotency-Key': idempotencyKey },
    body: JSON.stringify(payload),
  });
}
