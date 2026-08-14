import { Op } from 'sequelize';
import {
  CustomerVincuLink,
  Order,
  VincuPointsOperation,
} from '../models/index.js';
import { createPurchase } from './vincuService.js';

const MAX_ERROR_MESSAGE_LENGTH = 500;
const PROCESSING_STALE_AFTER_MS = 10 * 60_000;

function retryDate(attempts) {
  const delayMinutes = Math.min(60, 2 ** Math.max(0, attempts - 1));
  return new Date(Date.now() + delayMinutes * 60_000);
}

function isRetryableError(err) {
  return !err.statusCode || err.statusCode === 429 || err.statusCode >= 500;
}

export function isOrderEligibleForVincuPoints(order) {
  return Boolean(
    order?.userId &&
    order.status === 'delivered' &&
    order.paymentStatus === 'verified' &&
    Number(order.orderPrice) > 0
  );
}

export async function syncOrderPoints(orderId) {
  const order = await Order.findByPk(orderId);
  if (!isOrderEligibleForVincuPoints(order)) return { status: 'not_eligible' };

  const link = await CustomerVincuLink.findOne({
    where: { customerId: order.userId, status: 'active' },
  });
  if (!link) {
    await VincuPointsOperation.update(
      {
        nextRetryAt: null,
        lastErrorCode: 'VINCU_LINK_INACTIVE',
        lastErrorMessage: 'La cuenta Vincu ya no esta vinculada.',
      },
      { where: { orderId: order.id, status: 'failed' } }
    );
    return { status: 'not_linked' };
  }

  const idempotencyKey = `order-${order.id}-customer-points`;
  const [operation] = await VincuPointsOperation.findOrCreate({
    where: { orderId: order.id },
    defaults: {
      customerId: order.userId,
      vincuLinkId: link.vincuLinkId,
      idempotencyKey,
      amount: order.orderPrice,
      status: 'pending',
    },
  });

  if (operation.status === 'succeeded') return { status: 'succeeded', operation };
  if (
    operation.status === 'processing' &&
    Date.now() - new Date(operation.updatedAt).getTime() > PROCESSING_STALE_AFTER_MS
  ) {
    await operation.update({ status: 'failed', nextRetryAt: new Date() });
  }

  const [claimed] = await VincuPointsOperation.update(
    {
      status: 'processing',
      attempts: operation.attempts + 1,
      lastErrorCode: null,
      lastErrorMessage: null,
      nextRetryAt: null,
    },
    {
      where: {
        id: operation.id,
        status: { [Op.in]: ['pending', 'failed'] },
      },
    }
  );
  if (!claimed) return { status: 'processing', operation };

  const attempts = operation.attempts + 1;
  try {
    const remote = await createPurchase(
      {
        linkId: link.vincuLinkId,
        amount: Number(operation.amount),
        externalReference: `pedido-${order.id}`,
        note: 'Compra web Cosa Nostra',
      },
      operation.idempotencyKey
    );

    await operation.update({
      status: 'succeeded',
      attempts,
      remoteOperationId: remote.id,
      pointsAwarded: remote.pointsAwarded,
      ruleApplied: remote.ruleApplied || null,
      completedAt: remote.completedAt || new Date(),
      nextRetryAt: null,
    });
    return { status: 'succeeded', operation };
  } catch (err) {
    await operation.update({
      status: 'failed',
      attempts,
      lastErrorCode: err.vincuCode || String(err.statusCode || 'VINCU_REQUEST_FAILED'),
      lastErrorMessage: String(err.message || 'Vincu request failed').slice(0, MAX_ERROR_MESSAGE_LENGTH),
      nextRetryAt: isRetryableError(err) ? retryDate(attempts) : null,
    });
    return { status: 'failed', operation };
  }
}

export async function retryDuePointsOperations({ limit = 25 } = {}) {
  const due = await VincuPointsOperation.findAll({
    where: {
      status: 'failed',
      nextRetryAt: { [Op.lte]: new Date() },
    },
    attributes: ['orderId'],
    order: [['nextRetryAt', 'ASC']],
    limit,
  });

  const results = [];
  for (const operation of due) {
    results.push(await syncOrderPointsSafely(operation.orderId));
  }
  return results;
}

export async function syncOrderPointsSafely(orderId) {
  try {
    return await syncOrderPoints(orderId);
  } catch (err) {
    console.error('Vincu points sync failed', {
      orderId,
      message: err.message,
      vincuCode: err.vincuCode,
      requestId: err.requestId,
    });
    return { status: 'failed' };
  }
}
