import { DataTypes, Op } from 'sequelize';
import { sequelize } from '../config/db.js';
import { User } from './userModel.js';
import { getObjectSignedUrl } from '../services/s3Service.js';

export const SavedCustomPizza = sequelize.define(
  'SavedCustomPizza',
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
      references: {
        model: User,
        key: 'id',
      },
    },
    name: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    baseName: {
      type: DataTypes.TEXT,
      allowNull: false,
      field: 'base_name',
    },
    recipe: {
      type: DataTypes.JSONB,
      allowNull: false,
    },
    estimatedPrice: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      field: 'estimated_price',
      validate: { min: 0 },
    },
    slug: {
      type: DataTypes.TEXT,
      allowNull: true,
      unique: true,
    },
    isPublic: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
      field: 'is_public',
    },
    publishedAt: {
      type: DataTypes.DATE,
      allowNull: true,
      field: 'published_at',
    },
    publicDescription: {
      type: DataTypes.TEXT,
      allowNull: true,
      field: 'public_description',
    },
    realPhotoKey: {
      type: DataTypes.TEXT,
      allowNull: true,
      field: 'real_photo_key',
    },
    realPhotoOrderId: {
      type: DataTypes.TEXT,
      allowNull: true,
      field: 'real_photo_order_id',
    },
    realPhotoStatus: {
      type: DataTypes.TEXT,
      allowNull: true,
      field: 'real_photo_status',
      validate: { isIn: [['pending', 'approved', 'rejected']] },
    },
    realPhotoUploadedAt: {
      type: DataTypes.DATE,
      allowNull: true,
      field: 'real_photo_uploaded_at',
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
      field: 'is_active',
    },
  },
  {
    tableName: 'saved_custom_pizzas',
    underscored: true,
  }
);

User.hasMany(SavedCustomPizza, {
  foreignKey: 'userId',
  as: 'savedCustomPizzas',
  onDelete: 'CASCADE',
});
SavedCustomPizza.belongsTo(User, {
  foreignKey: 'userId',
  as: 'user',
});

function mapSavedPizza(savedPizza) {
  const plain = savedPizza.get({ plain: true });

  return {
    id: plain.id,
    userId: plain.userId,
    name: plain.name,
    baseName: plain.baseName,
    recipe: plain.recipe,
    estimatedPrice: Number(plain.estimatedPrice),
    slug: plain.slug,
    isPublic: plain.isPublic,
    publishedAt: plain.publishedAt?.toISOString() || null,
    publicDescription: plain.publicDescription || '',
    realPhotoKey: plain.realPhotoKey,
    realPhotoOrderId: plain.realPhotoOrderId,
    realPhotoStatus: plain.realPhotoStatus,
    realPhotoUploadedAt: plain.realPhotoUploadedAt?.toISOString() || null,
    realPhotoUrl: null,
    isActive: plain.isActive,
    createdAt: plain.createdAt.toISOString(),
    updatedAt: plain.updatedAt.toISOString(),
  };
}

async function withRealPhotoUrl(pizza, { publicOnly = false } = {}) {
  const canShow = pizza.realPhotoKey && (!publicOnly || pizza.realPhotoStatus === 'approved');
  return {
    ...pizza,
    realPhotoUrl: canShow ? await getObjectSignedUrl(pizza.realPhotoKey) : null,
  };
}

function slugify(value) {
  return String(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'pizza';
}

export async function findSavedCustomPizzas(userId) {
  const pizzas = await SavedCustomPizza.findAll({
    where: { userId, isActive: true },
    order: [['createdAt', 'DESC']],
  });

  return Promise.all(pizzas.map((pizza) => withRealPhotoUrl(mapSavedPizza(pizza))));
}

export async function createSavedCustomPizza(userId, payload) {
  const pizza = await SavedCustomPizza.create({
    userId,
    ...payload,
  });

  return withRealPhotoUrl(mapSavedPizza(pizza));
}

export async function updateSavedCustomPizza(userId, id, payload) {
  const pizza = await SavedCustomPizza.findOne({ where: { id, userId } });
  if (!pizza) return null;

  Object.assign(pizza, payload);
  await pizza.save();

  return withRealPhotoUrl(mapSavedPizza(pizza));
}

export async function deleteSavedCustomPizza(userId, id) {
  const pizza = await SavedCustomPizza.findOne({ where: { id, userId } });
  if (!pizza) return null;

  pizza.isActive = false;
  await pizza.save();

  return withRealPhotoUrl(mapSavedPizza(pizza));
}

export async function setSavedPizzaPublication(userId, id, isPublic, publicDescription) {
  const pizza = await SavedCustomPizza.findOne({ where: { id, userId, isActive: true } });
  if (!pizza) return null;

  pizza.isPublic = isPublic;
  if (publicDescription !== undefined) pizza.publicDescription = publicDescription;
  if (isPublic) {
    if (!pizza.slug) pizza.slug = `${slugify(pizza.name)}-${pizza.id}`;
    pizza.publishedAt = new Date();
  }
  await pizza.save();

  return withRealPhotoUrl(mapSavedPizza(pizza));
}

export async function findPublicSavedPizzaBySlug(slug) {
  const pizza = await SavedCustomPizza.findOne({
    where: { slug, isPublic: true, isActive: true, realPhotoStatus: 'approved', realPhotoKey: { [Op.ne]: null } },
    include: [{
      model: User,
      as: 'user',
      attributes: ['id', 'publicName', 'creatorSlug', 'profilePhotoKey', 'profilePhotoStatus'],
      where: { isActive: true, publicName: { [Op.ne]: null } },
    }],
  });
  if (!pizza) return null;

  const mapped = mapSavedPizza(pizza);
  const plain = pizza.get({ plain: true });
  return withRealPhotoUrl({
    ...mapped,
    creator: {
      id: plain.user.id,
      publicName: plain.user.publicName,
      slug: plain.user.creatorSlug,
      profilePhotoUrl: plain.user.profilePhotoStatus === 'approved' ? await getObjectSignedUrl(plain.user.profilePhotoKey) : null,
    },
  }, { publicOnly: true });
}

export async function findPublicCreatorBySlug(slug) {
  const creator = await User.findOne({
    where: { creatorSlug: slug, isActive: true, role: 'customer' },
    attributes: ['id', 'publicName', 'creatorSlug', 'profilePhotoKey', 'profilePhotoStatus'],
  });
  if (!creator) return null;

  const pizzas = await SavedCustomPizza.findAll({
    where: { userId: creator.id, isPublic: true, isActive: true, realPhotoStatus: 'approved', realPhotoKey: { [Op.ne]: null } },
    order: [['publishedAt', 'DESC']],
  });

  return {
    creator: {
      id: creator.id,
      publicName: creator.publicName,
      slug: creator.creatorSlug,
      profilePhotoUrl: creator.profilePhotoStatus === 'approved' ? await getObjectSignedUrl(creator.profilePhotoKey) : null,
    },
    pizzas: await Promise.all(pizzas.map((pizza) => withRealPhotoUrl(mapSavedPizza(pizza), { publicOnly: true }))),
  };
}

export async function findPublicCommunityPizzas(limit = 24) {
  const pizzas = await SavedCustomPizza.findAll({
    where: { isPublic: true, isActive: true, realPhotoStatus: 'approved', realPhotoKey: { [Op.ne]: null } },
    include: [{
      model: User,
      as: 'user',
      attributes: ['id', 'publicName', 'creatorSlug', 'profilePhotoKey', 'profilePhotoStatus'],
      where: { isActive: true, role: 'customer', publicName: { [Op.ne]: null } },
    }],
    order: [['publishedAt', 'DESC']],
    limit,
  });

  return Promise.all(pizzas.map(async (pizza) => {
    const mapped = mapSavedPizza(pizza);
    const plain = pizza.get({ plain: true });
    return withRealPhotoUrl({
      ...mapped,
      creator: {
        id: plain.user.id,
        publicName: plain.user.publicName,
        slug: plain.user.creatorSlug,
        profilePhotoUrl: plain.user.profilePhotoStatus === 'approved' ? await getObjectSignedUrl(plain.user.profilePhotoKey) : null,
      },
    }, { publicOnly: true });
  }));
}

export async function findSavedCustomPizzaForUser(userId, id) {
  const pizza = await SavedCustomPizza.findOne({ where: { id, userId, isActive: true } });
  return pizza ? withRealPhotoUrl(mapSavedPizza(pizza)) : null;
}

export async function findMatchingSavedPizza(userId, recipe) {
  const pizzas = await SavedCustomPizza.findAll({ where: { userId, isActive: true } });
  const serializedRecipe = JSON.stringify(recipe);
  const pizza = pizzas.find((item) => JSON.stringify(item.recipe) === serializedRecipe);
  return pizza ? withRealPhotoUrl(mapSavedPizza(pizza)) : null;
}

export async function setSavedPizzaRealPhoto(userId, id, payload) {
  const pizza = await SavedCustomPizza.findOne({ where: { id, userId, isActive: true } });
  if (!pizza) return null;
  Object.assign(pizza, payload, {
    isPublic: false,
    realPhotoStatus: 'pending',
    realPhotoUploadedAt: new Date(),
  });
  await pizza.save();
  return withRealPhotoUrl(mapSavedPizza(pizza));
}

export async function findCommunityPhotosForAdmin() {
  const pizzas = await SavedCustomPizza.findAll({
    where: { realPhotoKey: { [Op.ne]: null } },
    include: [{ model: User, as: 'user', attributes: ['id', 'publicName'] }],
    order: [['realPhotoUploadedAt', 'DESC']],
  });
  return Promise.all(pizzas.map(async (pizza) => {
    const plain = pizza.get({ plain: true });
    return {
      ...await withRealPhotoUrl(mapSavedPizza(pizza)),
      creator: { id: plain.user.id, publicName: plain.user.publicName },
    };
  }));
}

export async function setRealPhotoModeration(id, status) {
  const pizza = await SavedCustomPizza.findOne({ where: { id, realPhotoKey: { [Op.ne]: null } } });
  if (!pizza) return null;
  pizza.realPhotoStatus = status;
  if (status !== 'approved') pizza.isPublic = false;
  await pizza.save();
  return withRealPhotoUrl(mapSavedPizza(pizza));
}
