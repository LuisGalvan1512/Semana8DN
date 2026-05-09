const sequelize = require('./index');
const User = require('./User');
const Role = require('./Role');
const UsuarioRoles = require('./UsuarioRoles');
const Product = require('./Product');

// Relaciones User - Role (Muchos a Muchos)
User.belongsToMany(Role, { through: UsuarioRoles, foreignKey: 'usuario_id' });
Role.belongsToMany(User, { through: UsuarioRoles, foreignKey: 'rol_id' });

module.exports = {
  sequelize,
  User,
  Role,
  UsuarioRoles,
  Product
};
