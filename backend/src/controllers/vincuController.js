import { Op } from 'sequelize';
import { env } from '../config/env.js';
import { CustomerVincuLink, VincuLinkAttempt, User } from '../models/index.js';
import {
  createIdentityAssertion,
  createLinkAuthorization,
  createPkceValues,
  decryptTemporaryValue,
  encryptTemporaryValue,
  exchangeLinkAuthorization,
  getBalance,
  getLink,
  getRewards,
  getTransactions,
  hashState,
  isVincuConfigured,
  revokeLink,
} from '../services/vincuService.js';

function badRequest(message) {
  const err = new Error(message);
  err.statusCode = 400;
  return err;
}

function returnUrl(params = {}) {
  const url = new URL(env.vincuFrontendReturnUrl);
  Object.entries(params).forEach(([key, value]) => url.searchParams.set(key, value));
  return url.toString();
}

async function activeLinkFor(customerId) {
  return CustomerVincuLink.findOne({ where: { customerId, status: 'active' } });
}

export async function vincuStatus(req, res, next) {
  try {
    const link = await activeLinkFor(req.user.id);
    res.json({
      status: 'success',
      data: {
        configured: isVincuConfigured(),
        connected: Boolean(link),
        link: link ? { status: link.status, scopes: link.grantedScopes, linkedAt: link.linkedAt } : null,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function beginVincuLink(req, res, next) {
  try {
    if (await activeLinkFor(req.user.id)) throw badRequest('Tu cuenta ya esta conectada con Vincu');
    const user = await User.findByPk(req.user.id);
    const { state, codeVerifier, codeChallenge } = createPkceValues();
    const authorization = await createLinkAuthorization({
      identityAssertion: createIdentityAssertion(user),
      requestedScopes: env.vincuScopes,
      redirectUri: env.vincuCallbackUrl,
      state,
      codeChallenge,
      codeChallengeMethod: 'S256',
    });

    await VincuLinkAttempt.destroy({
      where: { customerId: user.id, consumedAt: null, expiresAt: { [Op.lt]: new Date() } },
    });
    await VincuLinkAttempt.create({
      customerId: user.id,
      stateHash: hashState(state),
      codeVerifierEncrypted: encryptTemporaryValue(codeVerifier),
      requestedScopes: env.vincuScopes,
      expiresAt: new Date(authorization.expiresAt),
    });

    res.status(201).json({ status: 'success', data: { authorizationUrl: authorization.authorizationUrl } });
  } catch (err) {
    next(err);
  }
}

export async function vincuCallback(req, res) {
  const state = String(req.query.state || '');
  try {
    if (!state) throw badRequest('Falta state en la respuesta de Vincu');
    const attempt = await VincuLinkAttempt.findOne({ where: { stateHash: hashState(state) } });
    if (!attempt || attempt.consumedAt || attempt.expiresAt <= new Date()) {
      throw badRequest('La solicitud de vinculacion vencio o ya fue utilizada');
    }

    if (req.query.error) {
      attempt.consumedAt = new Date();
      await attempt.save();
      return res.redirect(returnUrl({ vincu: req.query.error === 'access_denied' ? 'denied' : 'error' }));
    }

    const code = String(req.query.code || '');
    if (!code) throw badRequest('Falta el codigo de autorizacion de Vincu');
    const remoteLink = await exchangeLinkAuthorization({
      code,
      redirectUri: env.vincuCallbackUrl,
      codeVerifier: decryptTemporaryValue(attempt.codeVerifierEncrypted),
    });

    const linkValues = {
      vincuLinkId: remoteLink.id,
      status: remoteLink.status,
      grantedScopes: remoteLink.scopes,
      linkedAt: remoteLink.consentedAt || remoteLink.createdAt || new Date(),
      revokedAt: remoteLink.revokedAt || null,
    };
    const existingLink = await CustomerVincuLink.findOne({ where: { customerId: attempt.customerId } });
    if (existingLink) await existingLink.update(linkValues);
    else await CustomerVincuLink.create({ customerId: attempt.customerId, ...linkValues });
    attempt.consumedAt = new Date();
    await attempt.save();
    return res.redirect(returnUrl({ vincu: 'connected' }));
  } catch (err) {
    console.error('Vincu callback failed', { message: err.message, vincuCode: err.vincuCode, requestId: err.requestId });
    return res.redirect(returnUrl({ vincu: 'error' }));
  }
}

export async function refreshVincuLink(req, res, next) {
  try {
    const link = await activeLinkFor(req.user.id);
    if (!link) throw badRequest('Tu cuenta no esta conectada con Vincu');
    const remote = await getLink(link.vincuLinkId);
    link.status = remote.status;
    link.grantedScopes = remote.scopes;
    link.revokedAt = remote.revokedAt || null;
    await link.save();
    res.json({ status: 'success', data: { connected: remote.status === 'active', link: remote } });
  } catch (err) {
    next(err);
  }
}

export async function disconnectVincu(req, res, next) {
  try {
    const link = await activeLinkFor(req.user.id);
    if (!link) return res.status(204).end();
    await revokeLink(link.vincuLinkId);
    link.status = 'revoked';
    link.revokedAt = new Date();
    await link.save();
    res.status(204).end();
  } catch (err) {
    next(err);
  }
}

export async function vincuBalance(req, res, next) {
  try {
    const link = await activeLinkFor(req.user.id);
    if (!link) throw badRequest('Tu cuenta no esta conectada con Vincu');
    res.json({ status: 'success', data: { balance: await getBalance(link.vincuLinkId) } });
  } catch (err) {
    next(err);
  }
}

export async function vincuTransactions(req, res, next) {
  try {
    const link = await activeLinkFor(req.user.id);
    if (!link) throw badRequest('Tu cuenta no esta conectada con Vincu');
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 25));
    const result = await getTransactions(link.vincuLinkId, { cursor: req.query.cursor, limit });
    res.json({ status: 'success', data: result });
  } catch (err) {
    next(err);
  }
}

export async function vincuRewards(req, res, next) {
  try {
    const link = await activeLinkFor(req.user.id);
    if (!link) throw badRequest('Tu cuenta no esta conectada con Vincu');
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 25));
    const result = await getRewards(link.vincuLinkId, { cursor: req.query.cursor, limit });
    res.json({ status: 'success', data: result });
  } catch (err) {
    next(err);
  }
}
