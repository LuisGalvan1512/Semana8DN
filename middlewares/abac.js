const { checkPolicy } = require('../utils/policy-engine');
const { Product } = require('../models/setup');

const checkAbac = (action) => {
  return async (req, res, next) => {
    try {
      let resource = null;
      let data = req.body;

      if (req.params.id) {
        resource = await Product.findByPk(req.params.id);
        if (!resource) {
          return res.status(404).json({ message: 'Producto no encontrado' });
        }
      }

      // Para el caso de creación (INSERT), el recurso es el mismo body
      if (action === 'INSERT_PRODUCT') {
        resource = req.body;
      }

      const isAllowed = checkPolicy(action, req.userRoles, req.user, resource, data);

      if (!isAllowed) {
        return res.status(403).json({ message: 'Acceso denegado por políticas de atributos (ABAC)' });
      }

      // Si se recuperó el producto, pasarlo al request
      if (resource && action !== 'INSERT_PRODUCT') {
        req.product = resource;
      }

      next();
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: 'Error en verificación ABAC' });
    }
  };
};

module.exports = { checkAbac };
