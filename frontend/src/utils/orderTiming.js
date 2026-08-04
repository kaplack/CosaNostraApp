function eventTime(order, predicate) {
  const event = order.events?.find(predicate);
  return event ? new Date(event.createdAt).getTime() : null;
}

function transitionTime(order, status) {
  return eventTime(
    order,
    (event) => event.type === 'order_status_changed' && event.metadata?.status === status,
  );
}

function difference(start, end) {
  return Number.isFinite(start) && Number.isFinite(end) && end >= start
    ? end - start
    : null;
}

export function getOrderTimings(order, now = Date.now()) {
  const created = eventTime(order, (event) => event.type === 'order_created') || new Date(order.createdAt).getTime();
  const preparing = transitionTime(order, 'preparing');
  const onTheWay = transitionTime(order, 'on_the_way');
  const delivered = transitionTime(order, 'delivered');
  const proofUploaded = eventTime(order, (event) => event.type === 'payment_proof_uploaded');
  const paymentVerified = eventTime(
    order,
    (event) => event.type === 'payment_status_changed' && event.metadata?.paymentStatus === 'verified',
  );

  const currentStageStartedAt = order.status === 'pending'
    ? created
    : order.status === 'preparing'
      ? preparing
      : order.status === 'on_the_way'
        ? onTheWay
        : delivered;

  return {
    acceptance: difference(created, preparing),
    preparation: difference(preparing, onTheWay),
    delivery: difference(onTheWay, delivered),
    total: difference(created, delivered),
    paymentReview: difference(proofUploaded, paymentVerified),
    currentStage: ['pending', 'preparing', 'on_the_way'].includes(order.status)
      ? difference(currentStageStartedAt, now)
      : null,
  };
}

export function formatDuration(milliseconds) {
  if (!Number.isFinite(milliseconds)) return 'Sin datos';
  const totalMinutes = Math.max(0, Math.round(milliseconds / 60000));
  if (totalMinutes < 60) return `${totalMinutes} min`;
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return minutes ? `${hours} h ${minutes} min` : `${hours} h`;
}

export function summarizeDurations(values) {
  const valid = values.filter(Number.isFinite).sort((a, b) => a - b);
  if (!valid.length) return { average: null, median: null, count: 0 };
  const average = valid.reduce((sum, value) => sum + value, 0) / valid.length;
  const middle = Math.floor(valid.length / 2);
  const median = valid.length % 2
    ? valid[middle]
    : (valid[middle - 1] + valid[middle]) / 2;
  return { average, median, count: valid.length };
}
