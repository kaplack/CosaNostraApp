import { DataTypes } from 'sequelize';
import { sequelize } from '../config/db.js';
import { SavedCustomPizza } from './savedCustomPizzaModel.js';
import { User } from './userModel.js';

export const PizzaLike = sequelize.define('PizzaLike', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  userId: { type: DataTypes.INTEGER, allowNull: false, field: 'user_id' },
  savedPizzaId: { type: DataTypes.INTEGER, allowNull: false, field: 'saved_pizza_id' },
}, {
  tableName: 'pizza_likes',
  underscored: true,
  indexes: [{ unique: true, fields: ['user_id', 'saved_pizza_id'] }],
});

export const PizzaComment = sequelize.define('PizzaComment', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  userId: { type: DataTypes.INTEGER, allowNull: false, field: 'user_id' },
  savedPizzaId: { type: DataTypes.INTEGER, allowNull: false, field: 'saved_pizza_id' },
  body: { type: DataTypes.TEXT, allowNull: false },
  status: {
    type: DataTypes.TEXT,
    allowNull: false,
    defaultValue: 'approved',
    validate: { isIn: [['approved', 'rejected']] },
  },
}, { tableName: 'pizza_comments', underscored: true });

User.hasMany(PizzaLike, { foreignKey: 'userId', as: 'pizzaLikes', onDelete: 'CASCADE' });
PizzaLike.belongsTo(User, { foreignKey: 'userId', as: 'user' });
SavedCustomPizza.hasMany(PizzaLike, { foreignKey: 'savedPizzaId', as: 'likes', onDelete: 'CASCADE' });
PizzaLike.belongsTo(SavedCustomPizza, { foreignKey: 'savedPizzaId', as: 'pizza' });

User.hasMany(PizzaComment, { foreignKey: 'userId', as: 'pizzaComments', onDelete: 'CASCADE' });
PizzaComment.belongsTo(User, { foreignKey: 'userId', as: 'user' });
SavedCustomPizza.hasMany(PizzaComment, { foreignKey: 'savedPizzaId', as: 'comments', onDelete: 'CASCADE' });
PizzaComment.belongsTo(SavedCustomPizza, { foreignKey: 'savedPizzaId', as: 'pizza' });
