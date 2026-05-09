const { Role, UsuarioRoles } = require('../models/setup');

const createRole = async (req, res) => {
  try {
    const { nombre, descripcion } = req.body;
    const role = await Role.create({ nombre, descripcion });
    res.status(201).json(role);
  } catch (error) {
    res.status(500).json({ message: 'Error creando rol', error: error.message });
  }
};

const getRoles = async (req, res) => {
  try {
    const roles = await Role.findAll();
    res.json(roles);
  } catch (error) {
    res.status(500).json({ message: 'Error obteniendo roles', error: error.message });
  }
};

const updateRole = async (req, res) => {
  try {
    const { id } = req.params;
    const { nombre, descripcion } = req.body;
    const role = await Role.findByPk(id);
    if (!role) return res.status(404).json({ message: 'Rol no encontrado' });

    role.nombre = nombre || role.nombre;
    role.descripcion = descripcion || role.descripcion;
    await role.save();
    
    res.json(role);
  } catch (error) {
    res.status(500).json({ message: 'Error actualizando rol', error: error.message });
  }
};

const deleteRole = async (req, res) => {
  try {
    const { id } = req.params;
    
    // Verificar si hay usuarios asignados
    const usersWithRole = await UsuarioRoles.count({ where: { rol_id: id } });
    if (usersWithRole > 0) {
      return res.status(400).json({ message: 'No se puede eliminar el rol, hay usuarios asignados' });
    }

    const role = await Role.findByPk(id);
    if (!role) return res.status(404).json({ message: 'Rol no encontrado' });

    await role.destroy();
    res.json({ message: 'Rol eliminado exitosamente' });
  } catch (error) {
    res.status(500).json({ message: 'Error eliminando rol', error: error.message });
  }
};

module.exports = {
  createRole,
  getRoles,
  updateRole,
  deleteRole
};
