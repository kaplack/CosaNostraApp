import { Op } from 'sequelize';
import { sequelize } from '../config/db.js';
import { Hotel, HotelLead, HotelSettlement, HotelCommissionAdjustment, HotelUser, generatePublicCode, mapHotel, findHotelByCode, findUnsettledHotelOrders } from '../models/hotelModel.js';
import { Order } from '../models/orderModel.js';
import { User } from '../models/userModel.js';

export const HOTEL_TERMS_VERSION = '2026-08-19';
export const HOTEL_PRIVACY_VERSION = '2026-08-19';
const LEAD_STATUSES = ['new', 'contacted', 'evaluating', 'approved', 'rejected'];

function badRequest(message) { const err = new Error(message); err.statusCode = 400; return err; }
function notFound(message) { const err = new Error(message); err.statusCode = 404; return err; }
function mapLead(row) { const p = row.get({ plain: true }); return { ...p, roomCount: p.roomCount == null ? null : Number(p.roomCount) }; }
function mapSettlement(row) { const p = row.get({ plain: true }); return { ...p, grossSales: Number(p.grossSales), commissionBase: Number(p.commissionBase), commissionTotal: Number(p.commissionTotal) }; }

export async function getPublicHotel(req, res, next) {
  try {
    const hotel = await findHotelByCode(req.params.code);
    if (!hotel) throw notFound('Hotel no disponible');
    res.json({ status: 'success', data: mapHotel(hotel) });
  } catch (err) { next(err); }
}

export async function createHotelLead(req, res, next) {
  try {
    const body = req.body;
    for (const field of ['hotelName', 'contactName', 'phone', 'address', 'position']) {
      if (!String(body[field] || '').trim()) throw badRequest('Completa todos los campos requeridos');
    }
    if (body.acceptTerms !== true || body.acceptPrivacy !== true) throw badRequest('Debes aceptar los terminos y la politica de privacidad');
    const lead = await HotelLead.create({
      code: generatePublicCode('HT-').slice(0, 13), hotelName: String(body.hotelName).trim(), contactName: String(body.contactName).trim(),
      contactRole: String(body.contactRole || '').trim() || null, phone: String(body.phone).trim(), email: String(body.email || '').trim().toLowerCase() || null,
      address: String(body.address).trim(), position: String(body.position).trim(), roomCount: body.roomCount ? Number(body.roomCount) : null,
      comment: String(body.comment || '').trim() || null, termsVersion: HOTEL_TERMS_VERSION, privacyVersion: HOTEL_PRIVACY_VERSION, acceptedAt: new Date(),
      applicantUserId: req.user.id,
    });
    res.status(201).json({ status: 'success', data: { code: lead.code, hotelName: lead.hotelName } });
  } catch (err) { next(err); }
}

export async function listHotelLeads(req, res, next) {
  try { res.json({ status: 'success', data: (await HotelLead.findAll({ order: [['createdAt', 'DESC']] })).map(mapLead) }); } catch (err) { next(err); }
}

export async function updateHotelLead(req, res, next) {
  try {
    if (!LEAD_STATUSES.includes(req.body.status)) throw badRequest('Estado invalido');
    const lead = await HotelLead.findByPk(req.params.id); if (!lead) throw notFound('Solicitud no encontrada');
    lead.status = req.body.status; await lead.save(); res.json({ status: 'success', data: mapLead(lead) });
  } catch (err) { next(err); }
}

export async function listHotels(req, res, next) {
  try {
    const hotels = await Hotel.findAll({ include: [{ model: HotelUser, as: 'memberships', required: false, where: { isActive: true }, include: [{ model: User, as: 'user', required: false }] }], order: [['name', 'ASC']] });
    res.json({ status: 'success', data: hotels.map((row) => ({ ...mapHotel(row, { privateData: true }), ownerEmail: row.memberships?.[0]?.user?.email || null })) });
  } catch (err) { next(err); }
}

export async function createHotel(req, res, next) {
  const transaction = await sequelize.transaction();
  try {
    const { name, address, position, commissionRate, email, payoutMethod, payoutAccount, leadId } = req.body;
    if (!name || !address || !leadId) throw badRequest('Nombre, direccion y solicitud son requeridos');
    const rate = Number(commissionRate); if (!Number.isFinite(rate) || rate < 0 || rate > 100) throw badRequest('Porcentaje de comision invalido');
    const lead = await HotelLead.findByPk(leadId, { transaction });
    if (!lead) throw notFound('Solicitud no encontrada');
    let user = lead.applicantUserId ? await User.findByPk(lead.applicantUserId, { transaction }) : null;
    if (!user && email) user = await User.findOne({ where: { email: String(email).trim().toLowerCase(), role: 'customer', isActive: true }, transaction });
    if (!user) throw badRequest('La solicitud debe vincularse con una cuenta de cliente existente');
    const hotel = await Hotel.create({ name, address, position: position || null, commissionRate: rate, publicCode: generatePublicCode(), payoutMethod: payoutMethod || null, payoutAccount: payoutAccount || null, leadId }, { transaction });
    await HotelUser.create({ hotelId: hotel.id, userId: user.id, role: 'owner', isActive: true }, { transaction });
    if (leadId) await HotelLead.update({ status: 'approved' }, { where: { id: leadId }, transaction });
    await transaction.commit(); res.status(201).json({ status: 'success', data: mapHotel(hotel, { privateData: true }) });
  } catch (err) { await transaction.rollback(); next(err); }
}

export async function updateHotel(req, res, next) {
  try {
    const hotel = await Hotel.findByPk(req.params.id); if (!hotel) throw notFound('Hotel no encontrado');
    const allowed = ['name', 'address', 'position', 'commissionRate', 'payoutMethod', 'payoutAccount', 'isActive', 'leadId'];
    const updates = Object.fromEntries(allowed.filter((key) => req.body[key] !== undefined).map((key) => [key, req.body[key]]));
    if (updates.commissionRate !== undefined && (Number(updates.commissionRate) < 0 || Number(updates.commissionRate) > 100)) throw badRequest('Porcentaje invalido');
    let ownerUser = null;
    if (req.body.ownerEmail !== undefined) {
      const email = String(req.body.ownerEmail || '').trim().toLowerCase();
      if (email) ownerUser = await User.findOne({ where: { email, role: 'customer', isActive: true } });
      if (email && !ownerUser) throw badRequest('No existe una cuenta de cliente activa con ese correo');
    }
    await hotel.update(updates);
    if (ownerUser) {
      await HotelUser.findOrCreate({ where: { hotelId: hotel.id, userId: ownerUser.id }, defaults: { role: 'owner', isActive: true } });
      await HotelUser.update({ isActive: true, role: 'owner' }, { where: { hotelId: hotel.id, userId: ownerUser.id } });
    }
    res.json({ status: 'success', data: mapHotel(hotel, { privateData: true }) });
  } catch (err) { next(err); }
}

async function dashboardForHotel(hotel) {
  const orders = await Order.findAll({ where: { hotelId: hotel.id }, order: [['createdAt', 'DESC']], limit: 200 });
  const settlements = await HotelSettlement.findAll({ where: { hotelId: hotel.id }, order: [['periodEnd', 'DESC']] });
  const adjustments = await HotelCommissionAdjustment.findAll({ where: { hotelId: hotel.id }, order: [['createdAt', 'DESC']] });
  const mappedOrders = orders.map((row) => { const p = row.get({ plain: true }); return {
    id: p.id, createdAt: p.createdAt, status: p.status, paymentStatus: p.paymentStatus, hotelRoom: p.hotelRoom,
    orderPrice: Number(p.orderPrice), commissionRate: Number(p.commissionRate || 0), commissionBase: Number(p.commissionBase || 0), commissionAmount: Number(p.commissionAmount || 0),
    commissionStatus: p.commissionStatus, commissionBreakdown: p.commissionBreakdown || [], hotelSettlementId: p.hotelSettlementId,
  }; });
  const mappedAdjustments = adjustments.map((row) => { const p = row.get({ plain: true }); return { ...p, baseAmount: Number(p.baseAmount), commissionAmount: Number(p.commissionAmount) }; });
  const confirmed = mappedOrders.filter((o) => o.commissionStatus === 'confirmed' && !o.hotelSettlementId).reduce((s, o) => s + o.commissionAmount, 0)
    + mappedAdjustments.filter((a) => !a.settlementId).reduce((sum, a) => sum + a.commissionAmount, 0);
  const pending = mappedOrders.filter((o) => o.commissionStatus === 'pending').reduce((s, o) => s + o.commissionAmount, 0);
  const paid = settlements.filter((s) => s.status === 'paid').reduce((sum, s) => sum + Number(s.commissionTotal), 0);
  return { hotel: mapHotel(hotel, { privateData: true }), summary: { orderCount: mappedOrders.length, confirmed, pending, paid }, orders: mappedOrders, settlements: settlements.map(mapSettlement), adjustments: mappedAdjustments };
}

export async function getMyHotels(req, res, next) {
  try {
    const leads = await HotelLead.findAll({ where: { applicantUserId: req.user.id }, order: [['createdAt', 'DESC']] });
    const memberships = await HotelUser.findAll({ where: { userId: req.user.id, isActive: true }, include: [{ model: Hotel, as: 'hotel', required: true }], order: [['createdAt', 'DESC']] });
    const legacyHotels = await Hotel.findAll({ where: { userId: req.user.id } });
    const hotels = [...memberships.map((item) => item.hotel), ...legacyHotels].filter((hotel, index, rows) => rows.findIndex((item) => item.id === hotel.id) === index);
    res.json({ status: 'success', data: { hasHotelAccess: leads.length > 0 || hotels.length > 0, leads: leads.map(mapLead), hotels: hotels.map((hotel) => ({ ...mapHotel(hotel), leadId: hotel.leadId })) } });
  } catch (err) { next(err); }
}

export async function getMyHotelDashboard(req, res, next) {
  try {
    const hotel = await Hotel.findByPk(req.params.id); if (!hotel) throw notFound('Hotel no encontrado');
    const membership = await HotelUser.findOne({ where: { hotelId: hotel.id, userId: req.user.id, isActive: true } });
    if (!membership && hotel.userId !== req.user.id) { const err = new Error('Forbidden'); err.statusCode = 403; throw err; }
    res.json({ status: 'success', data: await dashboardForHotel(hotel) });
  } catch (err) { next(err); }
}

export async function getAdminHotelDashboard(req, res, next) {
  try { const hotel = await Hotel.findByPk(req.params.id); if (!hotel) throw notFound('Hotel no encontrado'); res.json({ status: 'success', data: await dashboardForHotel(hotel) }); } catch (err) { next(err); }
}

export async function createSettlement(req, res, next) {
  const transaction = await sequelize.transaction();
  try {
    const hotel = await Hotel.findByPk(req.params.id, { transaction }); if (!hotel) throw notFound('Hotel no encontrado');
    const periodEnd = req.body.periodEnd ? new Date(req.body.periodEnd) : new Date();
    const orders = await findUnsettledHotelOrders(hotel.id, periodEnd);
    const adjustments = await HotelCommissionAdjustment.findAll({ where: { hotelId: hotel.id, settlementId: null, createdAt: { [Op.lte]: periodEnd } }, transaction });
    if (!orders.length && !adjustments.length) throw badRequest('No hay comisiones confirmadas pendientes');
    const dates = [...orders.map((o) => o.commissionConfirmedAt), ...adjustments.map((a) => a.createdAt)];
    const periodStart = dates.reduce((min, value) => value < min ? value : min, dates[0]);
    const totals = orders.reduce((a, o) => ({ gross: a.gross + Number(o.orderPrice), base: a.base + Number(o.commissionBase), commission: a.commission + Number(o.commissionAmount) }), { gross: 0, base: 0, commission: 0 });
    adjustments.forEach((a) => { totals.base += Number(a.baseAmount); totals.commission += Number(a.commissionAmount); });
    const settlement = await HotelSettlement.create({ hotelId: hotel.id, status: 'draft', periodStart, periodEnd, grossSales: totals.gross, commissionBase: totals.base, commissionTotal: totals.commission }, { transaction });
    if (orders.length) await Order.update({ hotelSettlementId: settlement.id, commissionStatus: 'settled' }, { where: { id: { [Op.in]: orders.map((o) => o.id) } }, transaction });
    if (adjustments.length) await HotelCommissionAdjustment.update({ settlementId: settlement.id }, { where: { id: { [Op.in]: adjustments.map((a) => a.id) } }, transaction });
    await transaction.commit(); res.status(201).json({ status: 'success', data: mapSettlement(settlement) });
  } catch (err) { await transaction.rollback(); next(err); }
}

export async function createCommissionAdjustment(req, res, next) {
  try {
    const order = await Order.findByPk(req.params.orderId);
    if (!order?.hotelId || Number(order.hotelId) !== Number(req.params.id)) throw notFound('Pedido de hotel no encontrado');
    const baseDeduction = Number(req.body.baseDeduction);
    const reason = String(req.body.reason || '').trim();
    if (!Number.isFinite(baseDeduction) || baseDeduction <= 0 || !reason) throw badRequest('Indica un importe y motivo validos');
    const previous = await HotelCommissionAdjustment.sum('baseAmount', { where: { orderId: order.id } });
    const remainingBase = Math.max(0, Number(order.commissionBase) + Number(previous || 0));
    if (remainingBase <= 0) throw badRequest('Este pedido ya fue ajustado por completo');
    const cappedBase = Math.min(baseDeduction, remainingBase);
    const commissionDeduction = Number((cappedBase * Number(order.commissionRate) / 100).toFixed(2));
    const adjustment = await HotelCommissionAdjustment.create({ hotelId: order.hotelId, orderId: order.id, baseAmount: -cappedBase, commissionAmount: -commissionDeduction, reason, createdBy: req.user.id });
    const plain = adjustment.get({ plain: true });
    res.status(201).json({ status: 'success', data: { ...plain, baseAmount: Number(plain.baseAmount), commissionAmount: Number(plain.commissionAmount) } });
  } catch (err) { next(err); }
}

export async function updateSettlement(req, res, next) {
  try {
    const settlement = await HotelSettlement.findByPk(req.params.settlementId); if (!settlement) throw notFound('Liquidacion no encontrada');
    if (req.body.status === 'pending_payment' && settlement.status === 'draft') settlement.status = 'pending_payment';
    else if (req.body.status === 'paid' && ['draft', 'pending_payment'].includes(settlement.status)) {
      if (!req.body.paymentMethod || !req.body.paymentReference) throw badRequest('Registra metodo y numero de operacion');
      Object.assign(settlement, { status: 'paid', paidAt: new Date(), paymentMethod: req.body.paymentMethod, paymentReference: req.body.paymentReference });
    } else throw badRequest('Cambio de estado invalido');
    await settlement.save(); res.json({ status: 'success', data: mapSettlement(settlement) });
  } catch (err) { next(err); }
}
