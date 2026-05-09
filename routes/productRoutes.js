const express = require('express');
const router = express.Router();
const productController = require('../controllers/productController');
const { authenticateToken } = require('../middlewares/auth');
const { requireRoles } = require('../middlewares/rbac');
const { checkAbac } = require('../middlewares/abac');

router.use(authenticateToken);

// Productos solo pueden ser gestionados por roles autorizados en general
router.get('/', 
  requireRoles(['Admin', 'Gerente', 'Empleado', 'Auditor']), 
  productController.getProducts
);

router.post('/', 
  requireRoles(['Admin', 'Gerente', 'Empleado']), 
  checkAbac('INSERT_PRODUCT'), 
  productController.createProduct
);

router.put('/:id', 
  requireRoles(['Admin', 'Gerente', 'Empleado']), 
  checkAbac('UPDATE_PRODUCT'), 
  productController.updateProduct
);

router.delete('/:id', 
  requireRoles(['Admin', 'Gerente']), 
  checkAbac('DELETE_PRODUCT'), 
  productController.deleteProduct
);

module.exports = router;
