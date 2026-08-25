import { UniqueConstraintError } from 'sequelize';
import { env } from '../config/env.js';
import {
  findOrderById,
  findOrdersByUserId,
  insertOrder,
  PAYMENT_METHODS,
  setPaymentProof,
  setOrderPriority,
} from '../models/orderModel.js';
import { findPaymentSetting } from '../models/paymentSettingModel.js';
import { findPromotionById } from '../models/promotionModel.js';
import { getRestaurantSetting } from '../models/restaurantSettingModel.js';
import { findHotelByCode } from '../models/hotelModel.js';
import { MenuItem } from '../models/menuModel.js';
import { MenuCategory } from '../models/menuCategoryModel.js';
import { deleteObject, uploadPaymentProof } from '../services/s3Service.js';
import { notifyNewOrder } from '../services/pushNotificationService.js';
import {
  calculateOrderPrice,
  calculatePriorityPrice,
  createOrderId,
  estimatedDeliveryDate,
} from '../utils/orders.js';

function badRequest(message) {
  const err = new Error(message);
  err.statusCode = 400;
  return err;
}

function notFound(message) {
  const err = new Error(message);
  err.statusCode = 404;
  return err;
}

function timeToMinutes(value) {
  const [hours, minutes] = value.split(':').map(Number);
  return hours * 60 + minutes;
}

function isWithinBusinessHours(setting, date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: setting.timezone,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);
  const current = Number(parts.find((part) => part.type === 'hour')?.value) * 60
    + Number(parts.find((part) => part.type === 'minute')?.value);
  const opening = timeToMinutes(setting.openingTime);
  const closing = timeToMinutes(setting.closingTime);
  return opening <= closing
    ? current >= opening && current < closing
    : current >= opening || current < closing;
}

function validateCart(cart) {
  return (
    Array.isArray(cart) &&
    cart.length > 0 &&
    cart.every((item) => {
      const hasValidIdentity = item.isCustom
        ? typeof item.pizzaId === 'string' &&
          item.pizzaId.startsWith('custom-') &&
          item.customRecipe?.size &&
          Array.isArray(item.customRecipe?.items) &&
          item.customRecipe.items.length > 0
        : Number.isInteger(Number(item.pizzaId));
      const hasMenuIdentity =
        hasValidIdentity ||
        (!item.isCustom &&
          typeof item.pizzaId === 'string' &&
          item.pizzaId.startsWith('menu-') &&
          Number.isInteger(Number(item.sourcePizzaId)));
      const hasPromotionIdentity =
        !item.isCustom &&
        typeof item.pizzaId === 'string' &&
        item.pizzaId.startsWith('promotion-') &&
        Number.isInteger(Number(item.promotionId));

      return (
        (hasMenuIdentity || hasPromotionIdentity) &&
        item.name &&
        Number(item.quantity) > 0 &&
        Number(item.unitPrice) >= 0 &&
        Number(item.totalPrice) >= 0
      );
    })
  );
}

async function validatePromotionPrices(cart) {
  return Promise.all(cart.map(async (item) => {
    if (!item.promotionId) return item;
    const promotion = await findPromotionById(item.promotionId);
    if (!promotion?.isAvailable) throw badRequest(`La promoción ${item.name} ya no está disponible`);
    let unitPrice;
    if (promotion.type === 'combo') {
      const groups = promotion.content?.groups || [];
      const selections = item.promotionSelections || [];
      const valid = groups.length > 0 && groups.every((group, index) => group.productIds.map(Number).includes(Number(selections[index]?.id)));
      if (!valid) throw badRequest('La selección de la promoción no es válida');
      unitPrice = Number(promotion.fixedPrice);
    } else {
      const entry = (promotion.content?.entries || []).find((candidate) => Number(candidate.productId) === Number(item.sourcePizzaId));
      if (!entry) throw badRequest('El producto no participa en esta promoción');
      unitPrice = Number(entry.price);
    }
    return { ...item, name: promotion.type === 'combo' ? promotion.name : item.name, unitPrice, totalPrice: unitPrice * Number(item.quantity) };
  }));
}

function isDigitalPaymentReady(setting) {
  return Boolean(
    setting?.isActive &&
      setting.accountHolder?.trim() &&
      (setting.phone?.trim() || setting.qrImageKey)
  );
}

async function buildCommissionSnapshot(cart, hotel) {
  const rows = [];
  for (const item of cart) {
    let commissionable = Boolean(item.isCustom || item.promotionId);
    let reason = commissionable ? (item.promotionId ? 'combo_o_promocion' : 'pizza_personalizada') : 'producto_no_comisionable';
    if (!commissionable && item.sourcePizzaId) {
      const menuItem = await MenuItem.findByPk(item.sourcePizzaId, {
        include: [{ model: MenuCategory, as: 'category', required: false }],
      });
      commissionable = menuItem?.isCommissionable ?? menuItem?.category?.productType === 'pizza';
      reason = commissionable ? 'producto_comisionable' : (menuItem?.category?.productType === 'beverage' ? 'bebida' : 'producto_no_comisionable');
    }
    const total = Number(item.totalPrice || Number(item.unitPrice) * Number(item.quantity));
    rows.push({
      name: item.name,
      quantity: Number(item.quantity),
      total,
      commissionable,
      commissionBase: commissionable ? total : 0,
      reason,
    });
  }
  const commissionBase = rows.reduce((sum, item) => sum + item.commissionBase, 0);
  const commissionAmount = Number((commissionBase * Number(hotel.commissionRate) / 100).toFixed(2));
  return { rows, commissionBase: Number(commissionBase.toFixed(2)), commissionAmount };
}

export async function getOrder(req, res, next) {
  try {
    const order = await findOrderById(req.params.id.toUpperCase());
    if (!order) throw notFound(`Order ${req.params.id} not found`);

    res.json({ status: 'success', data: order });
  } catch (err) {
    next(err);
  }
}

export async function createOrder(req, res, next) {
  try {
    const restaurantSetting = await getRestaurantSetting();
    if (env.nodeEnv === 'production' && !isWithinBusinessHours(restaurantSetting)) {
      throw badRequest('Estamos fuera del horario habitual. Consulta disponibilidad por WhatsApp.');
    }
    const {
      customer,
      phone,
      address,
      position = null,
      priority = false,
      cart,
      paymentMethod = 'cash',
      cashAmount = null,
      hotelCode = null,
      hotelRoom = null,
    } = req.body;

    if (!customer) throw badRequest('Customer is required');
    if (!phone) throw badRequest('Phone is required');
    if (!address) throw badRequest('Address is required');
    if (!validateCart(cart)) throw badRequest('Cart is invalid');
    const hotel = hotelCode ? await findHotelByCode(hotelCode) : null;
    if (hotelCode && !hotel) throw badRequest('El enlace del hotel ya no esta disponible');
    if (hotel && !String(hotelRoom || '').trim()) throw badRequest('La habitacion es requerida');
    if (!PAYMENT_METHODS.includes(paymentMethod)) {
      throw badRequest('Payment method is invalid');
    }

    if (['yape', 'plin'].includes(paymentMethod)) {
      const paymentSetting = await findPaymentSetting(paymentMethod);

      if (!isDigitalPaymentReady(paymentSetting)) {
        throw badRequest('Payment method is not available right now');
      }
    }

    const validatedCart = await validatePromotionPrices(cart);
    const commission = hotel ? await buildCommissionSnapshot(validatedCart, hotel) : null;
    const orderPrice = calculateOrderPrice(validatedCart);
    const priorityPrice = calculatePriorityPrice(orderPrice, priority);
    const totalPrice = orderPrice + priorityPrice;
    const parsedCashAmount =
      cashAmount === null || cashAmount === '' ? null : Number(cashAmount);

    if (paymentMethod === 'cash') {
      if (!Number.isFinite(parsedCashAmount) || parsedCashAmount < totalPrice) {
        throw badRequest('Cash amount must cover the order total');
      }
    }

    const order = await insertOrder({
      id: createOrderId(),
      userId: req.user?.role === 'customer' ? req.user.id : null,
      customer,
      phone,
      address,
      position,
      priority,
      cart: validatedCart,
      estimatedDelivery: estimatedDeliveryDate(),
      orderPrice,
      priorityPrice,
      paymentMethod,
      paymentStatus: paymentMethod === 'cash' ? 'pending' : 'pending_review',
      cashAmount: paymentMethod === 'cash' ? parsedCashAmount : null,
      hotelId: hotel?.id || null,
      hotelName: hotel?.name || null,
      hotelRoom: hotel ? String(hotelRoom).trim() : null,
      commissionRate: hotel ? Number(hotel.commissionRate) : null,
      commissionBase: commission?.commissionBase || 0,
      commissionAmount: commission?.commissionAmount || 0,
      commissionStatus: hotel ? 'pending' : null,
      commissionBreakdown: commission?.rows || [],
    });

    void notifyNewOrder(order).catch((error) => {
      console.error('Could not notify admins about new order', error.message);
    });

    res.status(201).json({ status: 'success', data: order });
  } catch (err) {
    if (err instanceof UniqueConstraintError) {
      err.statusCode = 409;
      err.message = 'Order id collision. Please try again.';
    }
    next(err);
  }
}

export async function listMyOrders(req, res, next) {
  try {
    const orders = await findOrdersByUserId(req.user.id);
    res.json({ status: 'success', data: orders });
  } catch (err) {
    next(err);
  }
}

export async function updateOrder(req, res, next) {
  try {
    const existingOrder = await findOrderById(req.params.id.toUpperCase());
    if (!existingOrder) throw notFound(`Order ${req.params.id} not found`);

    const priority = Boolean(req.body.priority);
    const priorityPrice = calculatePriorityPrice(existingOrder.orderPrice, priority);
    const order = await setOrderPriority(existingOrder.id, priority, priorityPrice);

    res.json({ status: 'success', data: order });
  } catch (err) {
    next(err);
  }
}

export async function uploadOrderPaymentProof(req, res, next) {
  try {
    const order = await findOrderById(req.params.id.toUpperCase());
    if (!order) throw notFound(`Order ${req.params.id} not found`);

    if (!['yape', 'plin'].includes(order.paymentMethod)) {
      throw badRequest('Payment proof is only allowed for Yape or Plin');
    }

    const previousPaymentProofKey = order.paymentProofKey;
    const paymentProofKey = await uploadPaymentProof({
      orderId: order.id,
      file: req.file,
    });
    const updatedOrder = await setPaymentProof(order.id, paymentProofKey);

    if (previousPaymentProofKey) await deleteObject(previousPaymentProofKey);

    res.json({ status: 'success', data: updatedOrder });
  } catch (err) {
    next(err);
  }
}
