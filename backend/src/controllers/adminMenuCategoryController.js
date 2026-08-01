import { MenuCategory, findMenuCategories } from '../models/menuCategoryModel.js';
import { MenuItem } from '../models/menuModel.js';

const PRODUCT_TYPES = new Set(['pizza', 'beverage', 'other']);

function httpError(message, statusCode = 400) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function slugify(value) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function normalizePayload(body, { partial = false } = {}) {
  const payload = {};
  if (!partial || body.name !== undefined) {
    if (!body.name?.trim()) throw httpError('El nombre es requerido');
    payload.name = body.name.trim();
  }
  if (!partial || body.slug !== undefined || body.name !== undefined) {
    payload.slug = slugify(body.slug?.trim() || body.name?.trim() || '');
    if (!payload.slug) throw httpError('El slug no es válido');
  }
  if (!partial || body.displayOrder !== undefined) {
    const displayOrder = Number(body.displayOrder);
    if (!Number.isInteger(displayOrder) || displayOrder < 0) throw httpError('El orden debe ser un número entero positivo');
    payload.displayOrder = displayOrder;
  }
  if (!partial || body.productType !== undefined) {
    if (!PRODUCT_TYPES.has(body.productType)) throw httpError('El tipo de producto no es válido');
    payload.productType = body.productType;
  }
  if (body.isActive !== undefined) payload.isActive = Boolean(body.isActive);
  return payload;
}

export async function listCategories(req, res, next) {
  try {
    res.json({ status: 'success', data: await findMenuCategories({ activeOnly: false }) });
  } catch (error) { next(error); }
}

export async function createCategory(req, res, next) {
  try {
    const category = await MenuCategory.create(normalizePayload(req.body));
    res.status(201).json({ status: 'success', data: category });
  } catch (error) { next(error); }
}

export async function updateCategory(req, res, next) {
  try {
    const category = await MenuCategory.findByPk(req.params.id);
    if (!category) throw httpError('Categoría no encontrada', 404);
    await category.update(normalizePayload(req.body, { partial: true }));
    res.json({ status: 'success', data: category });
  } catch (error) { next(error); }
}

export async function archiveCategory(req, res, next) {
  try {
    const category = await MenuCategory.findByPk(req.params.id);
    if (!category) throw httpError('Categoría no encontrada', 404);
    const productCount = await MenuItem.count({ where: { categoryId: category.id } });
    if (productCount > 0) throw httpError(`No puedes ocultarla porque contiene ${productCount} producto(s). Reasígnalos primero.`);
    await category.update({ isActive: false });
    res.json({ status: 'success', data: category });
  } catch (error) { next(error); }
}
