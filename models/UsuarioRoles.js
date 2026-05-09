const { DataTypes } = require('sequelize');
const sequelize = require('./index');

const UsuarioRoles = sequelize.define('UsuarioRoles', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  usuario_id: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  rol_id: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  asignado_por: {
    type: DataTypes.INTEGER
  }
}, {
  tableName: 'Usuario_Roles',
  createdAt: 'fecha_asignacion',
  updatedAt: false
});

module.exports = UsuarioRoles;
