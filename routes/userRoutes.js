const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { authenticateToken } = require('../middlewares/auth');
const { requireRoles } = require('../middlewares/rbac');

router.use(authenticateToken);

router.get('/', requireRoles(['Admin', 'Auditor']), userController.getUsers);
router.get('/:id', requireRoles(['Admin', 'Auditor']), userController.getUserById);
router.put('/:id', requireRoles(['Admin']), userController.updateUser);
router.delete('/:id', requireRoles(['Admin']), userController.deleteUser);
router.post('/assign-role', requireRoles(['Admin']), userController.assignRole);

module.exports = router;
