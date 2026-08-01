import { DataTypes } from 'sequelize';
import { sequelize } from '../config/db.js';

export const DEFAULT_MENU_CATEGORIES = [
  { name: 'Clásicas', slug: 'clasicas', displayOrder: 1 },
  { name: 'Peruanas', slug: 'peruanas', displayOrder: 2 },
  { name: 'Especiales', slug: 'especiales', displayOrder: 3 },
];

export const MenuCategory = sequelize.define('MenuCategory', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  name: { type: DataTypes.TEXT, allowNull: false, unique: true },
  slug: { type: DataTypes.TEXT, allowNull: false, unique: true },
  displayOrder: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0, field: 'display_order' },
  isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true, field: 'is_active' },
}, { tableName: 'menu_categories', underscored: true });

export function mapMenuCategory(category) {
  const plain = category.get({ plain: true });
  return { id: plain.id, name: plain.name, slug: plain.slug, displayOrder: plain.displayOrder, isActive: plain.isActive };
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
