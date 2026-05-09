const express = require('express');
const router = express.Router();
const roleController = require('../controllers/roleController');
const { authenticateToken } = require('../middlewares/auth');
const { requireRoles } = require('../middlewares/rbac');

router.use(authenticateToken);

router.post('/', requireRoles(['Admin']), roleController.createRole);
router.get('/', requireRoles(['Admin', 'Gerente', 'Empleado', 'Auditor']), roleController.getRoles);
router.put('/:id', requireRoles(['Admin']), roleController.updateRole);
router.delete('/:id', requireRoles(['Admin']), roleController.deleteRole);

module.exports = router;
