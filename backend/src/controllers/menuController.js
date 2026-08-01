import { findMenuItems } from '../models/menuModel.js';
import { findMenuCategories } from '../models/menuCategoryModel.js';

export async function getMenu(req, res, next) {
  try {
    const menu = await findMenuItems();
    res.json({ status: 'success', data: menu });
  } catch (err) {
    next(err);
  }
}

export async function getMenuCategories(req, res, next) {
  try {
    res.json({ status: 'success', data: await findMenuCategories() });
  } catch (err) {
    next(err);
  }
}
