import { DataTypes, Op } from 'sequelize';
import { sequelize } from '../config/db.js';
import { getObjectSignedUrl } from '../services/s3Service.js';

export const User = sequelize.define(
  'User',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    name: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    email: {
      type: DataTypes.TEXT,
      allowNull: false,
      unique: true,
      validate: { isEmail: true },
    },
    phone: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    passwordHash: {
      type: DataTypes.TEXT,
      allowNull: false,
      field: 'password_hash',
    },
    role: {
      type: DataTypes.TEXT,
      allowNull: false,
      defaultValue: 'admin',
      validate: { isIn: [['admin', 'customer', 'hotel']] },
    },
    publicName: {
      type: DataTypes.TEXT,
      allowNull: true,
      field: 'public_name',
    },
    creatorSlug: {
      type: DataTypes.TEXT,
      allowNull: true,
      unique: true,
      field: 'creator_slug',
    },
    profilePhotoKey: {
      type: DataTypes.TEXT,
      allowNull: true,
      field: 'profile_photo_key',
    },
    profilePhotoStatus: {
      type: DataTypes.TEXT,
      allowNull: true,
      field: 'profile_photo_status',
      validate: { isIn: [['pending', 'approved', 'rejected']] },
    },
    profilePhotoUploadedAt: {
      type: DataTypes.DATE,
      allowNull: true,
      field: 'profile_photo_uploaded_at',
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
      field: 'is_active',
    },
  },
  {
    tableName: 'users',
    underscored: true,
    defaultScope: {
      attributes: { exclude: ['passwordHash'] },
    },
    scopes: {
      withPassword: {
        attributes: {},
      },
    },
  }
);

export function toPublicUser(user) {
  const plain = user.get({ plain: true });

  return {
    id: plain.id,
    name: plain.name,
    email: plain.email,
    phone: plain.phone,
    role: plain.role,
    publicName: plain.publicName,
    creatorSlug: plain.creatorSlug,
    profilePhotoStatus: plain.profilePhotoStatus,
    profilePhotoUrl: null,
    isActive: plain.isActive,
  };
}

export async function toPublicUserWithPhoto(user, { publicOnly = false } = {}) {
  const result = toPublicUser(user);
  const plain = user.get({ plain: true });
  const canShow = plain.profilePhotoKey && (!publicOnly || plain.profilePhotoStatus === 'approved');
  result.profilePhotoUrl = canShow ? await getObjectSignedUrl(plain.profilePhotoKey) : null;
  result.profilePhotoUploadedAt = plain.profilePhotoUploadedAt?.toISOString() || null;
  return result;
}

export async function setPublicCreatorProfile(userId, publicName) {
  const user = await User.findByPk(userId);
  if (!user) return null;

  user.publicName = publicName;
  if (!user.creatorSlug) user.creatorSlug = `${slugify(publicName)}-${user.id}`;
  await user.save();

  return toPublicUser(user);
}

export async function updateCustomerProfile(userId, { publicName }) {
  return setPublicCreatorProfile(userId, publicName);
}

export async function setCustomerProfilePhoto(userId, profilePhotoKey) {
  const user = await User.findByPk(userId);
  if (!user) return null;
  const previousKey = user.profilePhotoKey;
  user.profilePhotoKey = profilePhotoKey;
  user.profilePhotoStatus = 'pending';
  user.profilePhotoUploadedAt = new Date();
  await user.save();
  return { user, previousKey };
}

export async function findProfilePhotosForAdmin() {
  return User.findAll({
    where: { role: 'customer', profilePhotoKey: { [Op.ne]: null } },
    order: [['profilePhotoUploadedAt', 'DESC']],
  });
}

export async function setProfilePhotoModeration(id, status) {
  const user = await User.findOne({ where: { id, role: 'customer' } });
  if (!user?.profilePhotoKey) return null;
  user.profilePhotoStatus = status;
  await user.save();
  return user;
}

function slugify(value) {
  return String(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'creador';
}

export async function findUserByEmailWithPassword(email) {
  return User.scope('withPassword').findOne({
    where: { email: email.toLowerCase(), isActive: true },
  });
}

export async function createCustomer({ name, email, phone, passwordHash }) {
  return User.create({
    name,
    email: email.toLowerCase(),
    phone,
    passwordHash,
    role: 'customer',
    isActive: true,
  });
}
