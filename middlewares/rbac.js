const requireRoles = (roles) => {
  return (req, res, next) => {
    if (!req.user || !req.userRoles) {
      return res.status(401).json({ message: 'No autenticado' });
    }

    const hasRole = req.userRoles.some(role => roles.includes(role));

    if (!hasRole) {
      return res.status(403).json({ message: `Acceso denegado. Se requiere uno de los siguientes roles: ${roles.join(', ')}` });
    }

    next();
  };
};

module.exports = { requireRoles };
