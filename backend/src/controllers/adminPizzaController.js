import {
  createMenuItem,
  deactivateMenuItem,
  findAdminMenuItems,
  findMenuItemInstance,
  updateMenuItem,
} from '../models/menuModel.js';
import { MenuCategory } from '../models/menuCategoryModel.js';
import { deleteObject, uploadPizzaImage } from '../services/s3Service.js';

function badRequest(message) {
  const err = new Error(message);
  err.statusCode = 400;
  return err;
}

function notFound(message) {
  const err = new Error(message);
  err.statusCode = 404;
  return err;
}

function normalizePizzaPayload(body, { partial = false } = {}) {
  const payload = {};

  if (!partial || body.name !== undefined) {
    if (!body.name?.trim()) throw badRequest('El nombre es requerido');
    payload.name = body.name.trim();
  }

  if (!partial || body.unitPrice !== undefined) {
    const unitPrice = Number(body.unitPrice);
    if (!Number.isFinite(unitPrice) || unitPrice < 0) {
      throw badRequest('El precio debe ser un numero valido');
    }
    payload.unitPrice = unitPrice;
  }

  if (!partial || body.ingredients !== undefined) {
    const ingredients = Array.isArray(body.ingredients)
      ? body.ingredients
      : String(body.ingredients || '')
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean);

    payload.ingredients = ingredients;
  }

  if (!partial || body.imageUrl !== undefined) {
    payload.imageUrl = body.imageUrl?.trim() || null;
  }

  if (body.imageKey !== undefined) {
    payload.imageKey = body.imageKey?.trim() || null;
  }

  if (body.soldOut !== undefined) payload.soldOut = Boolean(body.soldOut);
  if (body.isActive !== undefined) payload.isActive = Boolean(body.isActive);
  if (body.isCommissionable !== undefined) payload.isCommissionable = Boolean(body.isCommissionable);

  if (!partial || body.categoryId !== undefined) {
    const categoryId = Number(body.categoryId);
    if (!Number.isInteger(categoryId) || categoryId < 1) throw badRequest('La categoría es requerida');
    payload.categoryId = categoryId;
  }

  for (const field of ['presentation']) {
    if (!partial || body[field] !== undefined) {
      const value = body[field]?.trim() || null;
      if (value && value.length > 80) throw badRequest('La presentación es demasiado larga');
      payload[field] = value;
    }
  }

  return payload;
}

async function validateCategory(categoryId) {
  const category = await MenuCategory.findOne({ where: { id: categoryId, isActive: true } });
  if (!category) throw badRequest('La categoría seleccionada no está disponible');
  return category;
}

function applyCategoryRules(payload, category) {
  if (category.productType === 'beverage') {
    if (!payload.presentation) throw badRequest('La presentación es requerida para una bebida');
    payload.ingredients = [];
  } else {
    payload.presentation = null;
  }
}

export async function listAdminPizzas(req, res, next) {
  try {
    const pizzas = await findAdminMenuItems();
    res.json({ status: 'success', data: pizzas });
  } catch (err) {
    next(err);
  }
}

export async function createAdminPizza(req, res, next) {
  try {
    const payload = normalizePizzaPayload(req.body);
    const category = await validateCategory(payload.categoryId);
    applyCategoryRules(payload, category);
    const pizza = await createMenuItem(payload);
    res.status(201).json({ status: 'success', data: pizza });
  } catch (err) {
    next(err);
  }
}

export async function updateAdminPizza(req, res, next) {
  try {
    const payload = normalizePizzaPayload(req.body, { partial: true });
    const currentPizza = await findMenuItemInstance(req.params.id);
    if (!currentPizza) throw notFound(`Producto ${req.params.id} no encontrado`);
    const category = await validateCategory(payload.categoryId ?? currentPizza.categoryId);
    if (category.productType === 'beverage' && payload.presentation === undefined) payload.presentation = currentPizza.presentation;
    applyCategoryRules(payload, category);
    const pizza = await updateMenuItem(
      req.params.id,
      payload
    );

    if (!pizza) throw notFound(`Pizza ${req.params.id} no encontrada`);

    res.json({ status: 'success', data: pizza });
  } catch (err) {
    next(err);
  }
}

export async function deleteAdminPizza(req, res, next) {
  try {
    const pizza = await deactivateMenuItem(req.params.id);
    if (!pizza) throw notFound(`Pizza ${req.params.id} no encontrada`);

    res.json({ status: 'success', data: pizza });
  } catch (err) {
    next(err);
  }
}

export async function uploadAdminPizzaImage(req, res, next) {
  try {
    const pizza = await findMenuItemInstance(req.params.id);
    if (!pizza) throw notFound(`Pizza ${req.params.id} no encontrada`);

    const previousImageKey = pizza.imageKey;
    const imageKey = await uploadPizzaImage({
      pizzaId: pizza.id,
      file: req.file,
    });

    const updatedPizza = await updateMenuItem(pizza.id, {
      imageKey,
      imageUrl: null,
    });

    if (previousImageKey) await deleteObject(previousImageKey);

    res.json({ status: 'success', data: updatedPizza });
  } catch (err) {
    next(err);
  }
}
