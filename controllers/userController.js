const { User, Role, UsuarioRoles } = require('../models/setup');

const getUsers = async (req, res) => {
  try {
    const users = await User.findAll({
      attributes: { exclude: ['password', 'mfa_secret'] },
      include: [Role]
    });
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: 'Error obteniendo usuarios', error: error.message });
  }
};

const assignRole = async (req, res) => {
  try {
    const { usuario_id, rol_id } = req.body;
    
    const user = await User.findByPk(usuario_id);
    const role = await Role.findByPk(rol_id);

    if (!user || !role) {
      return res.status(404).json({ message: 'Usuario o Rol no encontrado' });
    }

    await UsuarioRoles.create({
      usuario_id,
      rol_id,
      asignado_por: req.user.id
    });

    res.json({ message: 'Rol asignado exitosamente' });
  } catch (error) {
    res.status(500).json({ message: 'Error asignando rol', error: error.message });
  }
};

const getUserById = async (req, res) => {
  try {
    const user = await User.findByPk(req.params.id, {
      attributes: { exclude: ['password', 'mfa_secret'] },
      include: [Role]
    });
    if (!user) return res.status(404).json({ message: 'Usuario no encontrado' });
    res.json(user);
  } catch (error) {
    res.status(500).json({ message: 'Error obteniendo usuario', error: error.message });
  }
};

const updateUser = async (req, res) => {
  try {
    const { nombre_completo, tienda_id, activo } = req.body;
    const user = await User.findByPk(req.params.id);
    
    if (!user) return res.status(404).json({ message: 'Usuario no encontrado' });

    user.nombre_completo = nombre_completo || user.nombre_completo;
    user.tienda_id = tienda_id || user.tienda_id;
    if (activo !== undefined) user.activo = activo;

    await user.save();
    
    const userSafe = user.toJSON();
    delete userSafe.password;
    delete userSafe.mfa_secret;
    res.json(userSafe);
  } catch (error) {
    res.status(500).json({ message: 'Error actualizando usuario', error: error.message });
  }
};

const deleteUser = async (req, res) => {
  try {
    const user = await User.findByPk(req.params.id);
    if (!user) return res.status(404).json({ message: 'Usuario no encontrado' });

    await user.destroy();
    res.json({ message: 'Usuario eliminado exitosamente' });
  } catch (error) {
    res.status(500).json({ message: 'Error eliminando usuario', error: error.message });
  }
};

module.exports = {
  getUsers,
  getUserById,
  updateUser,
  deleteUser,
  assignRole
};
