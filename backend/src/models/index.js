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
import { CustomerVincuLink, VincuLinkAttempt, VincuPointsOperation } from './vincuModel.js';
import { Promotion } from './promotionModel.js';
import { RestaurantSetting } from './restaurantSettingModel.js';
import { Hotel, HotelLead, HotelSettlement, HotelCommissionAdjustment, HotelUser } from './hotelModel.js';
import { AdminPushSubscription } from './adminPushSubscriptionModel.js';

MenuCategory.hasMany(MenuItem, { foreignKey: 'categoryId', as: 'menuItems' });
MenuItem.belongsTo(MenuCategory, { foreignKey: 'categoryId', as: 'category' });

User.hasOne(CustomerVincuLink, { foreignKey: 'customerId', as: 'vincuLink' });
CustomerVincuLink.belongsTo(User, { foreignKey: 'customerId', as: 'customer' });
User.hasMany(VincuLinkAttempt, { foreignKey: 'customerId', as: 'vincuLinkAttempts' });
VincuLinkAttempt.belongsTo(User, { foreignKey: 'customerId', as: 'customer' });
User.hasMany(VincuPointsOperation, { foreignKey: 'customerId', as: 'vincuPointsOperations' });
VincuPointsOperation.belongsTo(User, { foreignKey: 'customerId', as: 'customer' });
Order.hasOne(VincuPointsOperation, { foreignKey: 'orderId', as: 'vincuPointsOperation' });
VincuPointsOperation.belongsTo(Order, { foreignKey: 'orderId', as: 'order' });
User.hasMany(AdminPushSubscription, { foreignKey: 'userId', as: 'pushSubscriptions' });
AdminPushSubscription.belongsTo(User, { foreignKey: 'userId', as: 'admin' });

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
  CustomerVincuLink,
  VincuLinkAttempt,
  VincuPointsOperation,
  Promotion,
  RestaurantSetting,
  Hotel,
  HotelLead,
  HotelSettlement,
  HotelCommissionAdjustment,
  HotelUser,
  AdminPushSubscription,
};
