const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');

router.post('/register', authController.register);
router.post('/login', authController.login);
router.post('/mfa/verify', authController.verifyMfa);
router.post('/dev/get-mfa-code', authController.getDevMfaCode);

module.exports = router;
