import {
  createSavedCustomPizza,
  deleteSavedCustomPizza,
  findSavedCustomPizzas,
  findSavedCustomPizzaForUser,
  findMatchingSavedPizza,
  setSavedPizzaRealPhoto,
  setSavedPizzaPublication,
  updateSavedCustomPizza,
} from '../models/savedCustomPizzaModel.js';
import { findOrderById } from '../models/orderModel.js';
import { deleteObject, uploadCommunityPizzaPhoto } from '../services/s3Service.js';
import { User } from '../models/userModel.js';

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

function validateRecipe(recipe) {
  return (
    recipe &&
    recipe.size &&
    Array.isArray(recipe.items) &&
    recipe.items.length > 0
  );
}

function normalizePayload(body, { partial = false } = {}) {
  const payload = {};

  if (!partial || body.name !== undefined) {
    if (!body.name?.trim()) throw badRequest('El nombre de la pizza es requerido');
    payload.name = body.name.trim();
  }

  if (!partial || body.baseName !== undefined) {
    if (!body.baseName?.trim()) throw badRequest('El nombre base es requerido');
    payload.baseName = body.baseName.trim();
  }

  if (!partial || body.recipe !== undefined) {
    if (!validateRecipe(body.recipe)) throw badRequest('La receta es invalida');
    payload.recipe = body.recipe;
  }

  if (!partial || body.estimatedPrice !== undefined) {
    const estimatedPrice = Number(body.estimatedPrice);
    if (!Number.isFinite(estimatedPrice) || estimatedPrice < 0) {
      throw badRequest('El precio estimado es invalido');
    }
    payload.estimatedPrice = estimatedPrice;
  }

  return payload;
}

export async function listMySavedPizzas(req, res, next) {
  try {
    const pizzas = await findSavedCustomPizzas(req.user.id);
    res.json({ status: 'success', data: pizzas });
  } catch (err) {
    next(err);
  }
}

export async function createMySavedPizza(req, res, next) {
  try {
    const pizza = await createSavedCustomPizza(
      req.user.id,
      normalizePayload(req.body)
    );
    res.status(201).json({ status: 'success', data: pizza });
  } catch (err) {
    next(err);
  }
}

export async function updateMySavedPizza(req, res, next) {
  try {
    const pizza = await updateSavedCustomPizza(
      req.user.id,
      req.params.id,
      normalizePayload(req.body, { partial: true })
    );
    if (!pizza) throw notFound('Pizza guardada no encontrada');

    res.json({ status: 'success', data: pizza });
  } catch (err) {
    next(err);
  }
}

export async function deleteMySavedPizza(req, res, next) {
  try {
    const pizza = await deleteSavedCustomPizza(req.user.id, req.params.id);
    if (!pizza) throw notFound('Pizza guardada no encontrada');

    res.json({ status: 'success', data: pizza });
  } catch (err) {
    next(err);
  }
}

export async function updateMySavedPizzaPublication(req, res, next) {
  try {
    const isPublic = req.body.isPublic === true;
    const publicDescription = String(req.body.publicDescription || '').trim();
    if (publicDescription.length > 280) {
      throw badRequest('La descripcion publica no puede superar 280 caracteres');
    }

    if (isPublic) {
      const currentUser = await User.findByPk(req.user.id);
      const publicName = String(currentUser?.publicName || '').trim();
      if (publicName.length < 2 || publicName.length > 40) {
        throw badRequest('Configura tu nombre publico en Mi perfil antes de publicar');
      }

      const currentPizza = await findSavedCustomPizzaForUser(req.user.id, req.params.id);
      if (!currentPizza) throw notFound('Pizza guardada no encontrada');
      if (!currentPizza.realPhotoKey || currentPizza.realPhotoStatus !== 'approved') {
        throw badRequest('Necesitas una foto real aprobada para publicar esta pizza');
      }
    }

    const pizza = await setSavedPizzaPublication(
      req.user.id,
      req.params.id,
      isPublic,
      publicDescription,
    );
    if (!pizza) throw notFound('Pizza guardada no encontrada');

    res.json({ status: 'success', data: pizza });
  } catch (err) {
    next(err);
  }
}

export async function uploadMySavedPizzaRealPhoto(req, res, next) {
  try {
    const pizza = await findSavedCustomPizzaForUser(req.user.id, req.params.id);
    if (!pizza) throw notFound('Pizza guardada no encontrada');

    const orderId = String(req.body.orderId || '').trim().toUpperCase();
    const order = await findOrderById(orderId);
    if (!order || order.userId !== req.user.id) {
      throw badRequest('El pedido no pertenece a tu cuenta');
    }
    if (order.status !== 'delivered') {
      throw badRequest('Puedes subir la foto cuando el pedido haya sido entregado');
    }
    const pizzaWasOrdered = order.cart.some((item) =>
      Number(item.savedPizzaId) === Number(pizza.id) ||
      (item.isCustom && JSON.stringify(item.customRecipe) === JSON.stringify(pizza.recipe)),
    );
    if (!pizzaWasOrdered) {
      throw badRequest('Esta pizza no forma parte del pedido indicado');
    }

    const previousKey = pizza.realPhotoKey;
    const realPhotoKey = await uploadCommunityPizzaPhoto({
      pizzaId: pizza.id,
      orderId,
      file: req.file,
    });
    const updatedPizza = await setSavedPizzaRealPhoto(req.user.id, pizza.id, {
      realPhotoKey,
      realPhotoOrderId: orderId,
    });
    if (previousKey) await deleteObject(previousKey);

    res.json({ status: 'success', data: updatedPizza });
  } catch (err) {
    next(err);
  }
}

export async function createMySavedPizzaFromOrder(req, res, next) {
  try {
    const orderId = String(req.body.orderId || '').trim().toUpperCase();
    const itemId = String(req.body.itemId || '');
    const name = String(req.body.name || '').trim();
    if (name.length < 2 || name.length > 50) {
      throw badRequest('El nombre debe tener entre 2 y 50 caracteres');
    }

    const order = await findOrderById(orderId);
    if (!order || order.userId !== req.user.id) throw badRequest('El pedido no pertenece a tu cuenta');
    if (order.status !== 'delivered') throw badRequest('Puedes recrear la pizza cuando el pedido haya sido entregado');

    const item = order.cart.find((cartItem) => String(cartItem.pizzaId) === itemId);
    if (!item?.isCustom || !validateRecipe(item.customRecipe)) {
      throw badRequest('La pizza personalizada no se encontro en el pedido');
    }

    const existing = await findMatchingSavedPizza(req.user.id, item.customRecipe);
    if (existing) {
      return res.json({ status: 'success', data: existing, reused: true });
    }

    const pizza = await createSavedCustomPizza(req.user.id, {
      name,
      baseName: item.baseName || `Pizza personalizada ${item.customRecipe.size.name}`,
      recipe: item.customRecipe,
      estimatedPrice: Number(item.unitPrice),
    });
    res.status(201).json({ status: 'success', data: pizza, reused: false });
  } catch (err) {
    next(err);
  }
}
