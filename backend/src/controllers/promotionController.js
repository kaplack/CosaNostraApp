import { createPromotion, findPromotionBySlug, findPromotionInstance, findPromotions, updatePromotion } from '../models/promotionModel.js';
import { Order } from '../models/orderModel.js';
import { deleteObject, uploadPromotionImage } from '../services/s3Service.js';

function httpError(message, statusCode = 400) { const error = new Error(message); error.statusCode = statusCode; return error; }
function slugify(value) { return value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }

function normalize(body, partial = false) {
  const data = {};
  if (!partial || body.name !== undefined) { if (!body.name?.trim()) throw httpError('El nombre es requerido'); data.name = body.name.trim(); data.slug = slugify(body.slug?.trim() || body.name); }
  if (!partial || body.type !== undefined) { if (!['combo', 'battle'].includes(body.type)) throw httpError('Tipo de promoción inválido'); data.type = body.type; }
  if (body.description !== undefined) data.description = body.description?.trim() || null;
  if (body.imageUrl !== undefined) data.imageUrl = body.imageUrl?.trim() || null;
  if (body.status !== undefined) { if (!['draft', 'published', 'paused', 'archived'].includes(body.status)) throw httpError('Estado inválido'); data.status = body.status; }
  if (body.fixedPrice !== undefined) { const price = body.fixedPrice === '' || body.fixedPrice == null ? null : Number(body.fixedPrice); if (price != null && (!Number.isFinite(price) || price < 0)) throw httpError('Precio inválido'); data.fixedPrice = price; }
  if (body.content !== undefined) data.content = body.content && typeof body.content === 'object' ? body.content : {};
  if (body.activeDays !== undefined) data.activeDays = [...new Set((body.activeDays || []).map(Number).filter((day) => day >= 0 && day <= 6))];
  for (const field of ['startsAt', 'endsAt', 'startTime', 'endTime']) if (body[field] !== undefined) data[field] = body[field] || null;
  if (body.displayOrder !== undefined) data.displayOrder = Number(body.displayOrder) || 0;
  return data;
}

export async function listPublicPromotions(req, res, next) { try { res.json({ status: 'success', data: await findPromotions({ publicOnly: true }) }); } catch (error) { next(error); } }
export async function getPublicPromotion(req, res, next) { try { const promotion = await findPromotionBySlug(req.params.slug); if (!promotion || promotion.status !== 'published') throw httpError('Promoción no disponible', 404); res.json({ status: 'success', data: promotion }); } catch (error) { next(error); } }
export async function listAdminPromotions(req, res, next) { try {
  const [promotions, orders] = await Promise.all([findPromotions(), Order.findAll({ where: { status: 'delivered', paymentStatus: 'verified' }, attributes: ['cart'] })]);
  const stats = new Map();
  for (const order of orders) for (const item of order.cart || []) if (item.promotionId) {
    const current = stats.get(Number(item.promotionId)) || { units: 0, revenue: 0, participants: {} };
    current.units += Number(item.quantity) || 0; current.revenue += Number(item.totalPrice) || 0;
    if (item.sourcePizzaId) current.participants[item.sourcePizzaId] = (current.participants[item.sourcePizzaId] || 0) + (Number(item.quantity) || 0);
    stats.set(Number(item.promotionId), current);
  }
  res.json({ status: 'success', data: promotions.map((promotion) => ({ ...promotion, stats: stats.get(promotion.id) || { units: 0, revenue: 0, participants: {} } })) });
} catch (error) { next(error); } }
export async function createAdminPromotion(req, res, next) { try { res.status(201).json({ status: 'success', data: await createPromotion(normalize(req.body)) }); } catch (error) { next(error); } }
export async function updateAdminPromotion(req, res, next) { try { const promotion = await updatePromotion(req.params.id, normalize(req.body, true)); if (!promotion) throw httpError('Promoción no encontrada', 404); res.json({ status: 'success', data: promotion }); } catch (error) { next(error); } }
export async function archiveAdminPromotion(req, res, next) { try { const promotion = await updatePromotion(req.params.id, { status: 'archived' }); if (!promotion) throw httpError('Promoción no encontrada', 404); res.json({ status: 'success', data: promotion }); } catch (error) { next(error); } }
export async function uploadAdminPromotionImage(req, res, next) { try { const promotion = await findPromotionInstance(req.params.id); if (!promotion) throw httpError('Promoción no encontrada', 404); const previousKey = promotion.imageKey; const imageKey = await uploadPromotionImage({ promotionId: promotion.id, file: req.file }); const updated = await updatePromotion(promotion.id, { imageKey, imageUrl: null }); if (previousKey) await deleteObject(previousKey); res.json({ status: 'success', data: updated }); } catch (error) { next(error); } }
