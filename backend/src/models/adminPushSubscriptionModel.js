import { DataTypes } from 'sequelize';
import { sequelize } from '../config/db.js';

export const AdminPushSubscription = sequelize.define(
  'AdminPushSubscription',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    userId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: 'user_id',
    },
    endpoint: {
      type: DataTypes.TEXT,
      allowNull: false,
      unique: true,
    },
    expirationTime: {
      type: DataTypes.BIGINT,
      allowNull: true,
      field: 'expiration_time',
    },
    p256dh: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    auth: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    userAgent: {
      type: DataTypes.TEXT,
      allowNull: true,
      field: 'user_agent',
    },
  },
  {
    tableName: 'admin_push_subscriptions',
    underscored: true,
  },
);

export async function upsertAdminPushSubscription(userId, subscription, userAgent) {
  const values = {
    userId,
    endpoint: subscription.endpoint,
    expirationTime: subscription.expirationTime || null,
    p256dh: subscription.keys.p256dh,
    auth: subscription.keys.auth,
    userAgent: userAgent || null,
  };
  const existing = await AdminPushSubscription.findOne({
    where: { endpoint: subscription.endpoint },
  });
  if (existing) {
    await existing.update(values);
    return existing;
  }
  return AdminPushSubscription.create(values);
}
