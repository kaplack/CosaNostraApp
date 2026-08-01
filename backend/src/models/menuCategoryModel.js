import { DataTypes } from 'sequelize';
import { sequelize } from '../config/db.js';

export const DEFAULT_MENU_CATEGORIES = [
  { name: 'Clásicas', slug: 'clasicas', displayOrder: 1, productType: 'pizza' },
  { name: 'Peruanas', slug: 'peruanas', displayOrder: 2, productType: 'pizza' },
  { name: 'Especiales', slug: 'especiales', displayOrder: 3, productType: 'pizza' },
];

export const MenuCategory = sequelize.define('MenuCategory', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  name: { type: DataTypes.TEXT, allowNull: false, unique: true },
  slug: { type: DataTypes.TEXT, allowNull: false, unique: true },
  displayOrder: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0, field: 'display_order' },
  isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true, field: 'is_active' },
  productType: { type: DataTypes.TEXT, allowNull: false, defaultValue: 'pizza', field: 'product_type' },
}, { tableName: 'menu_categories', underscored: true });

export function mapMenuCategory(category) {
  const plain = category.get({ plain: true });
  return { id: plain.id, name: plain.name, slug: plain.slug, displayOrder: plain.displayOrder, isActive: plain.isActive, productType: plain.productType };
}

export async function findMenuCategories({ activeOnly = true } = {}) {
  const categories = await MenuCategory.findAll({
    ...(activeOnly ? { where: { isActive: true } } : {}),
    order: [['displayOrder', 'ASC'], ['name', 'ASC']],
  });
  return categories.map(mapMenuCategory);
}

export async function ensureDefaultMenuCategories() {
  for (const category of DEFAULT_MENU_CATEGORIES) {
    await MenuCategory.findOrCreate({
      where: { slug: category.slug },
      defaults: { ...category, isActive: true },
    });
  }
}
