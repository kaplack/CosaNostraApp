import { DataTypes, Op } from 'sequelize';
import { sequelize } from '../config/db.js';
import { User } from './userModel.js';
import { Order } from './orderModel.js';

export const HotelLead = sequelize.define('HotelLead', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  code: { type: DataTypes.TEXT, allowNull: false, unique: true },
  hotelName: { type: DataTypes.TEXT, allowNull: false, field: 'hotel_name' },
  contactName: { type: DataTypes.TEXT, allowNull: false, field: 'contact_name' },
  contactRole: { type: DataTypes.TEXT, allowNull: true, field: 'contact_role' },
  phone: { type: DataTypes.TEXT, allowNull: false },
  email: { type: DataTypes.TEXT, allowNull: true },
  address: { type: DataTypes.TEXT, allowNull: false },
  position: { type: DataTypes.TEXT, allowNull: false },
  roomCount: { type: DataTypes.INTEGER, allowNull: true, field: 'room_count' },
  comment: { type: DataTypes.TEXT, allowNull: true },
  status: { type: DataTypes.TEXT, allowNull: false, defaultValue: 'new' },
  termsVersion: { type: DataTypes.TEXT, allowNull: false, field: 'terms_version' },
  privacyVersion: { type: DataTypes.TEXT, allowNull: false, field: 'privacy_version' },
  acceptedAt: { type: DataTypes.DATE, allowNull: false, field: 'accepted_at' },
  applicantUserId: { type: DataTypes.INTEGER, allowNull: true, field: 'applicant_user_id', references: { model: User, key: 'id' } },
}, { tableName: 'hotel_leads', underscored: true });

export const Hotel = sequelize.define('Hotel', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  name: { type: DataTypes.TEXT, allowNull: false },
  publicCode: { type: DataTypes.TEXT, allowNull: false, unique: true, field: 'public_code' },
  address: { type: DataTypes.TEXT, allowNull: false },
  position: { type: DataTypes.TEXT, allowNull: true },
  commissionRate: { type: DataTypes.DECIMAL(5, 2), allowNull: false, field: 'commission_rate' },
  payoutMethod: { type: DataTypes.TEXT, allowNull: true, field: 'payout_method' },
  payoutAccount: { type: DataTypes.TEXT, allowNull: true, field: 'payout_account' },
  isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true, field: 'is_active' },
  userId: { type: DataTypes.INTEGER, allowNull: true, unique: true, field: 'user_id', references: { model: User, key: 'id' } },
  leadId: { type: DataTypes.INTEGER, allowNull: true, unique: true, field: 'lead_id', references: { model: HotelLead, key: 'id' } },
}, { tableName: 'hotels', underscored: true });

export const HotelSettlement = sequelize.define('HotelSettlement', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  hotelId: { type: DataTypes.INTEGER, allowNull: false, field: 'hotel_id', references: { model: Hotel, key: 'id' } },
  status: { type: DataTypes.TEXT, allowNull: false, defaultValue: 'draft' },
  periodStart: { type: DataTypes.DATE, allowNull: false, field: 'period_start' },
  periodEnd: { type: DataTypes.DATE, allowNull: false, field: 'period_end' },
  grossSales: { type: DataTypes.DECIMAL(10, 2), allowNull: false, defaultValue: 0, field: 'gross_sales' },
  commissionBase: { type: DataTypes.DECIMAL(10, 2), allowNull: false, defaultValue: 0, field: 'commission_base' },
  commissionTotal: { type: DataTypes.DECIMAL(10, 2), allowNull: false, defaultValue: 0, field: 'commission_total' },
  paidAt: { type: DataTypes.DATE, allowNull: true, field: 'paid_at' },
  paymentMethod: { type: DataTypes.TEXT, allowNull: true, field: 'payment_method' },
  paymentReference: { type: DataTypes.TEXT, allowNull: true, field: 'payment_reference' },
}, { tableName: 'hotel_settlements', underscored: true });

export const HotelUser = sequelize.define('HotelUser', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  hotelId: { type: DataTypes.INTEGER, allowNull: false, field: 'hotel_id', references: { model: Hotel, key: 'id' } },
  userId: { type: DataTypes.INTEGER, allowNull: false, field: 'user_id', references: { model: User, key: 'id' } },
  role: { type: DataTypes.TEXT, allowNull: false, defaultValue: 'owner' },
  isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true, field: 'is_active' },
}, { tableName: 'hotel_users', underscored: true, indexes: [{ unique: true, fields: ['hotel_id', 'user_id'] }] });

export const HotelCommissionAdjustment = sequelize.define('HotelCommissionAdjustment', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  hotelId: { type: DataTypes.INTEGER, allowNull: false, field: 'hotel_id', references: { model: Hotel, key: 'id' } },
  orderId: { type: DataTypes.TEXT, allowNull: false, field: 'order_id', references: { model: Order, key: 'id' } },
  settlementId: { type: DataTypes.INTEGER, allowNull: true, field: 'settlement_id', references: { model: HotelSettlement, key: 'id' } },
  baseAmount: { type: DataTypes.DECIMAL(10, 2), allowNull: false, field: 'base_amount' },
  commissionAmount: { type: DataTypes.DECIMAL(10, 2), allowNull: false, field: 'commission_amount' },
  reason: { type: DataTypes.TEXT, allowNull: false },
  createdBy: { type: DataTypes.INTEGER, allowNull: false, field: 'created_by', references: { model: User, key: 'id' } },
}, { tableName: 'hotel_commission_adjustments', underscored: true });

Hotel.belongsTo(User, { foreignKey: 'userId', as: 'user' });
User.hasOne(Hotel, { foreignKey: 'userId', as: 'hotel' });
HotelLead.belongsTo(User, { foreignKey: 'applicantUserId', as: 'applicant' });
User.hasMany(HotelLead, { foreignKey: 'applicantUserId', as: 'hotelLeads' });
Hotel.hasMany(HotelUser, { foreignKey: 'hotelId', as: 'memberships' });
HotelUser.belongsTo(Hotel, { foreignKey: 'hotelId', as: 'hotel' });
User.hasMany(HotelUser, { foreignKey: 'userId', as: 'hotelMemberships' });
HotelUser.belongsTo(User, { foreignKey: 'userId', as: 'user' });
Hotel.hasMany(Order, { foreignKey: 'hotelId', as: 'orders' });
Order.belongsTo(Hotel, { foreignKey: 'hotelId', as: 'hotel' });
Hotel.hasMany(HotelSettlement, { foreignKey: 'hotelId', as: 'settlements' });
HotelSettlement.belongsTo(Hotel, { foreignKey: 'hotelId', as: 'hotel' });
HotelSettlement.hasMany(Order, { foreignKey: 'hotelSettlementId', as: 'orders' });
Order.belongsTo(HotelSettlement, { foreignKey: 'hotelSettlementId', as: 'hotelSettlement' });
Hotel.hasMany(HotelCommissionAdjustment, { foreignKey: 'hotelId', as: 'commissionAdjustments' });
HotelCommissionAdjustment.belongsTo(Hotel, { foreignKey: 'hotelId', as: 'hotel' });
Order.hasMany(HotelCommissionAdjustment, { foreignKey: 'orderId', as: 'commissionAdjustments' });
HotelCommissionAdjustment.belongsTo(Order, { foreignKey: 'orderId', as: 'order' });
HotelSettlement.hasMany(HotelCommissionAdjustment, { foreignKey: 'settlementId', as: 'adjustments' });
HotelCommissionAdjustment.belongsTo(HotelSettlement, { foreignKey: 'settlementId', as: 'settlement' });

export function generatePublicCode(prefix = '') {
  const value = crypto.randomUUID().replace(/-/g, '').slice(0, 10).toUpperCase();
  return `${prefix}${value}`;
}

export function mapHotel(row, { privateData = false } = {}) {
  if (!row) return null;
  const plain = row.get ? row.get({ plain: true }) : row;
  return {
    id: plain.id,
    name: plain.name,
    publicCode: plain.publicCode,
    address: plain.address,
    position: plain.position,
    commissionRate: Number(plain.commissionRate),
    isActive: plain.isActive,
    ...(privateData ? { payoutMethod: plain.payoutMethod, payoutAccount: plain.payoutAccount, userId: plain.userId, leadId: plain.leadId } : {}),
  };
}

export async function findHotelByCode(code) {
  return Hotel.findOne({ where: { publicCode: String(code).toUpperCase(), isActive: true } });
}

export async function findHotelForUser(userId) {
  const membership = await HotelUser.findOne({ where: { userId, isActive: true }, include: [{ model: Hotel, as: 'hotel', where: { isActive: true }, required: true }] });
  if (membership?.hotel) return membership.hotel;
  return Hotel.findOne({ where: { userId, isActive: true } });
}

export async function findUnsettledHotelOrders(hotelId, periodEnd = new Date()) {
  return Order.findAll({
    where: {
      hotelId,
      hotelSettlementId: null,
      commissionStatus: 'confirmed',
      commissionConfirmedAt: { [Op.lte]: periodEnd },
    },
    order: [['commissionConfirmedAt', 'ASC']],
  });
}
