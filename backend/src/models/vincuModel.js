import { DataTypes } from 'sequelize';
import { sequelize } from '../config/db.js';

export const CustomerVincuLink = sequelize.define(
  'CustomerVincuLink',
  {
    id: { type: DataTypes.UUID, primaryKey: true, defaultValue: DataTypes.UUIDV4 },
    customerId: { type: DataTypes.INTEGER, allowNull: false, unique: true, field: 'customer_id' },
    vincuLinkId: { type: DataTypes.UUID, allowNull: false, unique: true, field: 'vincu_link_id' },
    status: {
      type: DataTypes.TEXT,
      allowNull: false,
      defaultValue: 'active',
      validate: { isIn: [['active', 'revoked']] },
    },
    grantedScopes: { type: DataTypes.JSONB, allowNull: false, defaultValue: [], field: 'granted_scopes' },
    linkedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW, field: 'linked_at' },
    revokedAt: { type: DataTypes.DATE, allowNull: true, field: 'revoked_at' },
  },
  { tableName: 'customer_vincu_links', underscored: true }
);

export const VincuLinkAttempt = sequelize.define(
  'VincuLinkAttempt',
  {
    id: { type: DataTypes.UUID, primaryKey: true, defaultValue: DataTypes.UUIDV4 },
    customerId: { type: DataTypes.INTEGER, allowNull: false, field: 'customer_id' },
    stateHash: { type: DataTypes.TEXT, allowNull: false, unique: true, field: 'state_hash' },
    codeVerifierEncrypted: { type: DataTypes.TEXT, allowNull: false, field: 'code_verifier_encrypted' },
    requestedScopes: { type: DataTypes.JSONB, allowNull: false, defaultValue: [], field: 'requested_scopes' },
    expiresAt: { type: DataTypes.DATE, allowNull: false, field: 'expires_at' },
    consumedAt: { type: DataTypes.DATE, allowNull: true, field: 'consumed_at' },
  },
  {
    tableName: 'vincu_link_attempts',
    underscored: true,
    indexes: [{ fields: ['customer_id'] }, { fields: ['expires_at'] }],
  }
);

export const VincuPointsOperation = sequelize.define(
  'VincuPointsOperation',
  {
    id: { type: DataTypes.UUID, primaryKey: true, defaultValue: DataTypes.UUIDV4 },
    orderId: { type: DataTypes.TEXT, allowNull: false, unique: true, field: 'order_id' },
    customerId: { type: DataTypes.INTEGER, allowNull: false, field: 'customer_id' },
    vincuLinkId: { type: DataTypes.UUID, allowNull: false, field: 'vincu_link_id' },
    idempotencyKey: { type: DataTypes.TEXT, allowNull: false, unique: true, field: 'idempotency_key' },
    amount: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    status: {
      type: DataTypes.TEXT,
      allowNull: false,
      defaultValue: 'pending',
      validate: { isIn: [['pending', 'processing', 'succeeded', 'failed']] },
    },
    remoteOperationId: { type: DataTypes.UUID, allowNull: true, field: 'remote_operation_id' },
    pointsAwarded: { type: DataTypes.INTEGER, allowNull: true, field: 'points_awarded' },
    ruleApplied: { type: DataTypes.JSONB, allowNull: true, field: 'rule_applied' },
    attempts: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    lastErrorCode: { type: DataTypes.TEXT, allowNull: true, field: 'last_error_code' },
    lastErrorMessage: { type: DataTypes.TEXT, allowNull: true, field: 'last_error_message' },
    nextRetryAt: { type: DataTypes.DATE, allowNull: true, field: 'next_retry_at' },
    completedAt: { type: DataTypes.DATE, allowNull: true, field: 'completed_at' },
  },
  {
    tableName: 'vincu_points_operations',
    underscored: true,
    indexes: [
      { fields: ['customer_id'] },
      { fields: ['status', 'next_retry_at'] },
    ],
  }
);
