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
