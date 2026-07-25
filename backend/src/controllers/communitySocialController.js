import { Op } from 'sequelize';
import { PizzaComment, PizzaLike } from '../models/communitySocialModel.js';
import { Order } from '../models/orderModel.js';
import { findPublicSavedPizzaBySlug } from '../models/savedCustomPizzaModel.js';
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

async function requirePublicPizza(slug) {
  const pizza = await findPublicSavedPizzaBySlug(slug);
  if (!pizza) throw notFound('Pizza publica no encontrada');
  return pizza;
}

export async function likePublicPizza(req, res, next) {
  try {
    const pizza = await requirePublicPizza(req.params.slug);
    await PizzaLike.findOrCreate({
      where: { userId: req.user.id, savedPizzaId: pizza.id },
      defaults: { userId: req.user.id, savedPizzaId: pizza.id },
    });
    const likesCount = await PizzaLike.count({ where: { savedPizzaId: pizza.id } });
    res.json({ status: 'success', data: { likedByCurrentUser: true, likesCount } });
  } catch (err) {
    next(err);
  }
}

export async function unlikePublicPizza(req, res, next) {
  try {
    const pizza = await requirePublicPizza(req.params.slug);
    await PizzaLike.destroy({ where: { userId: req.user.id, savedPizzaId: pizza.id } });
    const likesCount = await PizzaLike.count({ where: { savedPizzaId: pizza.id } });
    res.json({ status: 'success', data: { likedByCurrentUser: false, likesCount } });
  } catch (err) {
    next(err);
  }
}

export async function listPublicPizzaComments(req, res, next) {
  try {
    const pizza = await requirePublicPizza(req.params.slug);
    const comments = await PizzaComment.findAll({
      where: { savedPizzaId: pizza.id, status: 'approved' },
      include: [{ model: User, as: 'user', attributes: ['id', 'publicName', 'name'] }],
      order: [['createdAt', 'ASC']],
      limit: 100,
    });
    res.json({
      status: 'success',
      data: comments.map((comment) => {
        const plain = comment.get({ plain: true });
        return {
          id: plain.id,
          body: plain.body,
          createdAt: plain.createdAt.toISOString(),
          author: {
            id: plain.user.id,
            publicName: plain.user.publicName || 'Pizzaiolo',
          },
          canDelete: req.user?.id === plain.user.id,
        };
      }),
    });
  } catch (err) {
    next(err);
  }
}

export async function createPublicPizzaComment(req, res, next) {
  try {
    const pizza = await requirePublicPizza(req.params.slug);
    if (!req.user.publicName) {
      throw badRequest('Configura tu nombre publico en Mi perfil antes de comentar');
    }
    const body = String(req.body.body || '').trim();
    if (!body || body.length > 500) throw badRequest('El comentario debe tener entre 1 y 500 caracteres');
    const comment = await PizzaComment.create({
      userId: req.user.id,
      savedPizzaId: pizza.id,
      body,
      status: 'approved',
    });
    res.status(201).json({
      status: 'success',
      data: {
        id: comment.id,
        body: comment.body,
        createdAt: comment.createdAt.toISOString(),
        author: { id: req.user.id, publicName: req.user.publicName },
        canDelete: true,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteOwnPizzaComment(req, res, next) {
  try {
    const deleted = await PizzaComment.destroy({
      where: { id: req.params.commentId, userId: req.user.id },
    });
    if (!deleted) throw notFound('Comentario no encontrado');
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}

export async function addSocialDataToPizzas(pizzas, userId) {
  if (!pizzas.length) return pizzas;
  const pizzaIds = pizzas.map((pizza) => pizza.id);
  const [likes, comments, myLikes, orders] = await Promise.all([
    PizzaLike.findAll({ where: { savedPizzaId: { [Op.in]: pizzaIds } }, attributes: ['savedPizzaId'] }),
    PizzaComment.findAll({ where: { savedPizzaId: { [Op.in]: pizzaIds }, status: 'approved' }, attributes: ['savedPizzaId'] }),
    userId
      ? PizzaLike.findAll({ where: { savedPizzaId: { [Op.in]: pizzaIds }, userId }, attributes: ['savedPizzaId'] })
      : [],
    Order.findAll({
      where: { status: { [Op.ne]: 'cancelled' } },
      attributes: ['cart'],
    }),
  ]);
  const countBy = (rows) => rows.reduce((map, row) => {
    const id = row.savedPizzaId;
    map.set(id, (map.get(id) || 0) + 1);
    return map;
  }, new Map());
  const likesByPizza = countBy(likes);
  const commentsByPizza = countBy(comments);
  const likedIds = new Set(myLikes.map((like) => like.savedPizzaId));
  const pizzaIdSet = new Set(pizzaIds);
  const purchasesByPizza = new Map();
  orders.forEach((order) => {
    const cart = Array.isArray(order.cart) ? order.cart : [];
    cart.forEach((item) => {
      const savedPizzaId = Number(item.savedPizzaId);
      if (!pizzaIdSet.has(savedPizzaId)) return;
      purchasesByPizza.set(
        savedPizzaId,
        (purchasesByPizza.get(savedPizzaId) || 0) + Math.max(1, Number(item.quantity) || 1),
      );
    });
  });
  return pizzas.map((pizza) => ({
    ...pizza,
    likesCount: likesByPizza.get(pizza.id) || 0,
    commentsCount: commentsByPizza.get(pizza.id) || 0,
    likedByCurrentUser: likedIds.has(pizza.id),
    purchasesCount: purchasesByPizza.get(pizza.id) || 0,
  }));
}
