import { Op } from 'sequelize';
import { DataTypes } from 'sequelize';
import { sequelize } from '../config/db.js';
import { getObjectSignedUrl } from '../services/s3Service.js';

export const Promotion = sequelize.define('Promotion', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  name: { type: DataTypes.TEXT, allowNull: false },
  slug: { type: DataTypes.TEXT, allowNull: false, unique: true },
  description: { type: DataTypes.TEXT, allowNull: true },
  type: { type: DataTypes.ENUM('combo', 'battle'), allowNull: false },
  status: { type: DataTypes.ENUM('draft', 'published', 'paused', 'archived'), allowNull: false, defaultValue: 'draft' },
  imageUrl: { type: DataTypes.TEXT, allowNull: true, field: 'image_url' },
  imageKey: { type: DataTypes.TEXT, allowNull: true, field: 'image_key' },
  fixedPrice: { type: DataTypes.DECIMAL(10, 2), allowNull: true, field: 'fixed_price' },
  content: { type: DataTypes.JSONB, allowNull: false, defaultValue: {} },
  activeDays: { type: DataTypes.ARRAY(DataTypes.INTEGER), allowNull: false, defaultValue: [], field: 'active_days' },
  startsAt: { type: DataTypes.DATE, allowNull: true, field: 'starts_at' },
  endsAt: { type: DataTypes.DATE, allowNull: true, field: 'ends_at' },
  startTime: { type: DataTypes.TIME, allowNull: true, field: 'start_time' },
  endTime: { type: DataTypes.TIME, allowNull: true, field: 'end_time' },
  displayOrder: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0, field: 'display_order' },
}, { tableName: 'promotions', underscored: true });

function isAvailable(promotion, now = new Date()) {
  if (promotion.status !== 'published') return false;
  if (promotion.startsAt && now < new Date(promotion.startsAt)) return false;
  if (promotion.endsAt && now > new Date(promotion.endsAt)) return false;
  const limaParts = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'America/Lima', weekday: 'short', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }).formatToParts(now).map(({ type, value }) => [type, value]));
  const day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(limaParts.weekday);
  if (promotion.activeDays?.length && !promotion.activeDays.includes(day)) return false;
  const currentTime = `${limaParts.hour}:${limaParts.minute}:${limaParts.second}`;
  if (promotion.startTime && promotion.endTime && promotion.startTime > promotion.endTime) {
    if (currentTime < promotion.startTime && currentTime > promotion.endTime) return false;
  } else {
    if (promotion.startTime && currentTime < promotion.startTime) return false;
    if (promotion.endTime && currentTime > promotion.endTime) return false;
  }
  return true;
}

async function mapPromotion(instance) {
  const plain = instance.get ? instance.get({ plain: true }) : instance;
  const signedImageUrl = plain.imageKey ? await getObjectSignedUrl(plain.imageKey) : null;
  return { ...plain, imageUrl: signedImageUrl || plain.imageUrl, fixedPrice: plain.fixedPrice == null ? null : Number(plain.fixedPrice), isAvailable: isAvailable(plain) };
}

export async function findPromotions({ publicOnly = false } = {}) {
  const where = publicOnly ? { status: 'published', [Op.or]: [{ endsAt: null }, { endsAt: { [Op.gte]: new Date() } }] } : {};
  const rows = await Promotion.findAll({ where, order: [['displayOrder', 'ASC'], ['createdAt', 'DESC']] });
  return Promise.all(rows.map(mapPromotion));
}

export async function findPromotionBySlug(slug) {
  const row = await Promotion.findOne({ where: { slug } });
  return row ? mapPromotion(row) : null;
}
export async function findPromotionById(id) { const row = await Promotion.findByPk(id); return row ? mapPromotion(row) : null; }

export async function createPromotion(data) { return mapPromotion(await Promotion.create(data)); }
export async function updatePromotion(id, data) { const row = await Promotion.findByPk(id); if (!row) return null; await row.update(data); return mapPromotion(row); }
export async function findPromotionInstance(id) { return Promotion.findByPk(id); }
