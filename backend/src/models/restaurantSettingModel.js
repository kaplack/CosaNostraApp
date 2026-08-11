import { DataTypes } from 'sequelize';
import { sequelize } from '../config/db.js';

export const RestaurantSetting = sequelize.define(
  'RestaurantSetting',
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, defaultValue: 1 },
    openingTime: { type: DataTypes.STRING(5), allowNull: false, defaultValue: '19:00', field: 'opening_time' },
    closingTime: { type: DataTypes.STRING(5), allowNull: false, defaultValue: '23:00', field: 'closing_time' },
    timezone: { type: DataTypes.TEXT, allowNull: false, defaultValue: 'America/Lima' },
    whatsappPhone: { type: DataTypes.TEXT, allowNull: false, defaultValue: '51901686547', field: 'whatsapp_phone' },
  },
  { tableName: 'restaurant_settings', underscored: true },
);

function mapSetting(setting) {
  const value = setting.get({ plain: true });
  return {
    openingTime: value.openingTime,
    closingTime: value.closingTime,
    timezone: value.timezone,
    whatsappPhone: value.whatsappPhone,
  };
}

export async function getRestaurantSetting() {
  const [setting] = await RestaurantSetting.findOrCreate({ where: { id: 1 }, defaults: { id: 1 } });
  return mapSetting(setting);
}

export async function updateRestaurantSetting(payload) {
  const [setting] = await RestaurantSetting.findOrCreate({ where: { id: 1 }, defaults: { id: 1 } });
  Object.assign(setting, payload);
  await setting.save();
  return mapSetting(setting);
}
