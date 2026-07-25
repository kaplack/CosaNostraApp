import {
  findPublicCommunityPizzas,
  findPublicCreatorBySlug,
  findPublicSavedPizzaBySlug,
} from '../models/savedCustomPizzaModel.js';
import { findIngredientsByIds } from '../models/ingredientModel.js';
import { getObject } from '../services/s3Service.js';
import { addSocialDataToPizzas } from './communitySocialController.js';

function notFound(message) {
  const err = new Error(message);
  err.statusCode = 404;
  return err;
}

export async function listPublicPizzas(req, res, next) {
  try {
    const requestedLimit = Number.parseInt(req.query.limit, 10);
    const limit = Number.isInteger(requestedLimit)
      ? Math.min(Math.max(requestedLimit, 1), 48)
      : 24;
    const pizzas = await findPublicCommunityPizzas(limit);
    const enriched = await enrichRecipes(pizzas);
    res.json({ status: 'success', data: await addSocialDataToPizzas(enriched, req.user?.id) });
  } catch (err) {
    next(err);
  }
}

export async function getPublicPizza(req, res, next) {
  try {
    const pizza = await findPublicSavedPizzaBySlug(req.params.slug);
    if (!pizza) throw notFound('Pizza publica no encontrada');

    const ingredients = await findIngredientsByIds(
      pizza.recipe.items.map((item) => item.ingredientId),
    );
    const ingredientById = new Map(ingredients.map((item) => [item.id, item]));
    const recipe = {
      ...pizza.recipe,
      items: pizza.recipe.items.map((item) => {
        const ingredient = ingredientById.get(item.ingredientId);
        return {
          ...item,
          imageUrl: ingredient?.imageUrl || null,
          selectorImageUrl:
            ingredient?.selectorImageUrl || ingredient?.imageUrl || null,
        };
      }),
    };

    const [withSocial] = await addSocialDataToPizzas([{ ...pizza, recipe }], req.user?.id);
    res.json({ status: 'success', data: withSocial });
  } catch (err) {
    next(err);
  }
}

async function sendPublicImage(res, key) {
  const object = await getObject(key);
  if (!object?.Body) throw notFound('Imagen publica no encontrada');

  res.set({
    'Content-Type': object.ContentType || 'application/octet-stream',
    'Cache-Control': 'public, max-age=3600',
    'Cross-Origin-Resource-Policy': 'cross-origin',
  });

  if (typeof object.Body.pipe === 'function') {
    object.Body.pipe(res);
    return;
  }

  res.send(Buffer.from(await object.Body.transformToByteArray()));
}

export async function getPublicPizzaSharePhoto(req, res, next) {
  try {
    const pizza = await findPublicSavedPizzaBySlug(req.params.slug);
    if (!pizza || pizza.realPhotoStatus !== 'approved' || !pizza.realPhotoKey) {
      throw notFound('Foto publica no encontrada');
    }
    await sendPublicImage(res, pizza.realPhotoKey);
  } catch (err) {
    next(err);
  }
}

export async function getPublicPizzaShareIngredient(req, res, next) {
  try {
    const pizza = await findPublicSavedPizzaBySlug(req.params.slug);
    const ingredientId = Number.parseInt(req.params.ingredientId, 10);
    const belongsToRecipe = pizza?.recipe.items.some(
      (item) => Number(item.ingredientId) === ingredientId,
    );
    if (!pizza || !belongsToRecipe) throw notFound('Ingrediente publico no encontrado');

    const [ingredient] = await findIngredientsByIds([ingredientId]);
    if (!ingredient?.imageKey) throw notFound('Imagen de ingrediente no encontrada');
    await sendPublicImage(res, ingredient.imageKey);
  } catch (err) {
    next(err);
  }
}

async function enrichRecipes(pizzas) {
  const ingredientIds = [
    ...new Set(
      pizzas.flatMap((pizza) =>
        pizza.recipe.items.map((item) => item.ingredientId),
      ),
    ),
  ];
  const ingredients = await findIngredientsByIds(ingredientIds);
  const ingredientById = new Map(ingredients.map((item) => [item.id, item]));

  return pizzas.map((pizza) => ({
    ...pizza,
    recipe: {
      ...pizza.recipe,
      items: pizza.recipe.items.map((item) => {
        const ingredient = ingredientById.get(item.ingredientId);
        return {
          ...item,
          imageUrl: ingredient?.imageUrl || null,
          selectorImageUrl:
            ingredient?.selectorImageUrl || ingredient?.imageUrl || null,
        };
      }),
    },
  }));
}

export async function getPublicCreator(req, res, next) {
  try {
    const profile = await findPublicCreatorBySlug(req.params.slug);
    if (!profile) throw notFound('Creador no encontrado');

    const pizzas = await enrichRecipes(profile.pizzas);
    res.json({
      status: 'success',
      data: { creator: profile.creator, pizzas: await addSocialDataToPizzas(pizzas, req.user?.id) },
    });
  } catch (err) {
    next(err);
  }
}
