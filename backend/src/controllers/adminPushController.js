import { AdminPushSubscription, upsertAdminPushSubscription } from '../models/adminPushSubscriptionModel.js';
import { env } from '../config/env.js';
import { isPushConfigured } from '../services/pushNotificationService.js';

function badRequest(message) {
  const error = new Error(message);
  error.statusCode = 400;
  return error;
}

export function getPushConfiguration(_req, res) {
  res.json({
    status: 'success',
    data: {
      enabled: isPushConfigured(),
      publicKey: env.vapidPublicKey || null,
    },
  });
}

export async function subscribeToAdminPush(req, res, next) {
  try {
    const subscription = req.body?.subscription;
    if (!subscription?.endpoint || !subscription?.keys?.p256dh || !subscription?.keys?.auth) {
      throw badRequest('Push subscription is invalid');
    }
    await upsertAdminPushSubscription(
      req.user.id,
      subscription,
      req.get('User-Agent'),
    );
    res.status(201).json({ status: 'success' });
  } catch (error) {
    next(error);
  }
}

export async function unsubscribeFromAdminPush(req, res, next) {
  try {
    const endpoint = req.body?.endpoint;
    if (!endpoint) throw badRequest('Push endpoint is required');
    await AdminPushSubscription.destroy({
      where: { endpoint, userId: req.user.id },
    });
    res.status(204).end();
  } catch (error) {
    next(error);
  }
}
