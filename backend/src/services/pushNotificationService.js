import webpush from 'web-push';
import { AdminPushSubscription } from '../models/adminPushSubscriptionModel.js';
import { env } from '../config/env.js';

let configured = false;

function configureWebPush() {
  if (configured) return true;
  if (!env.vapidPublicKey || !env.vapidPrivateKey || !env.vapidSubject) return false;
  webpush.setVapidDetails(env.vapidSubject, env.vapidPublicKey, env.vapidPrivateKey);
  configured = true;
  return true;
}

export function isPushConfigured() {
  return configureWebPush();
}

export async function notifyNewOrder(order) {
  if (!configureWebPush()) return { sent: 0, skipped: true };

  const subscriptions = await AdminPushSubscription.findAll();
  const payload = JSON.stringify({
    title: 'Nuevo pedido en Cosa Nostra',
    body: `Pedido #${order.id} de ${order.customer}`,
    tag: `order-${order.id}`,
    url: `/orders?order=${encodeURIComponent(order.id)}`,
    orderId: order.id,
  });

  let sent = 0;
  await Promise.all(subscriptions.map(async (record) => {
    try {
      await webpush.sendNotification(
        {
          endpoint: record.endpoint,
          expirationTime: record.expirationTime,
          keys: { p256dh: record.p256dh, auth: record.auth },
        },
        payload,
        { TTL: 10 * 60, urgency: 'high' },
      );
      sent += 1;
    } catch (error) {
      if (error.statusCode === 404 || error.statusCode === 410) {
        await record.destroy();
        return;
      }
      console.error('Could not send admin push notification', error.message);
    }
  }));

  return { sent, skipped: false };
}
