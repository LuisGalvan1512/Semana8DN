const jwt = require('jsonwebtoken');
const { User, Role } = require('../models/setup');

const authenticateToken = async (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) return res.status(401).json({ message: 'Token no proporcionado' });

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Obtener usuario con sus roles
    const user = await User.findByPk(decoded.id, {
      include: [Role]
    });

    if (!user) {
      return res.status(404).json({ message: 'Usuario no encontrado' });
    }

    if (!user.activo) {
      return res.status(403).json({ message: 'Usuario inactivo' });
    }

    req.user = user;
    req.userRoles = user.Roles.map(r => r.nombre);
    
    next();
  } catch (error) {
    return res.status(403).json({ message: 'Token inválido o expirado' });
  }
};

module.exports = { authenticateToken };
