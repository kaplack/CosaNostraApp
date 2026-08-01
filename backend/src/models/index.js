import { CustomerAddress } from './customerAddressModel.js';
import { Ingredient } from './ingredientModel.js';
import { MenuItem } from './menuModel.js';
import { MenuCategory } from './menuCategoryModel.js';
import { Order, OrderEvent } from './orderModel.js';
import { PaymentSetting } from './paymentSettingModel.js';
import { PizzaSize } from './pizzaSizeModel.js';
import { SavedCustomPizza } from './savedCustomPizzaModel.js';
import { User } from './userModel.js';
import { PizzaComment, PizzaLike } from './communitySocialModel.js';

MenuCategory.hasMany(MenuItem, { foreignKey: 'categoryId', as: 'menuItems' });
MenuItem.belongsTo(MenuCategory, { foreignKey: 'categoryId', as: 'category' });

export {
  CustomerAddress,
  Ingredient,
  MenuItem,
  MenuCategory,
  Order,
  OrderEvent,
  PaymentSetting,
  PizzaSize,
  SavedCustomPizza,
  User,
  PizzaComment,
  PizzaLike,
};
