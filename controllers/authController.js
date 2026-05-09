const jwt = require('jsonwebtoken');
const { User, Role, UsuarioRoles } = require('../models/setup');
const { generateSecret, verifyToken } = require('../utils/mfa.utils');

// Expresión regular para contraseña: mínimo 8 caracteres, mayúscula, número, carácter especial
const passRegex = /^(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*])[A-Za-z\d!@#$%^&*]{8,}$/;

const register = async (req, res) => {
  try {
    const { email, password, nombre_completo, tienda_id } = req.body;

    if (!passRegex.test(password)) {
      return res.status(400).json({ message: 'La contraseña debe tener mínimo 8 caracteres, una mayúscula, un número y un carácter especial.' });
    }

    const existingUser = await User.findOne({ where: { email } });
    if (existingUser) {
      return res.status(400).json({ message: 'El email ya está registrado.' });
    }

    const mfaData = await generateSecret(email);

    const newUser = await User.create({
      email,
      password,
      nombre_completo,
      tienda_id,
      mfa_habilitado: true,
      mfa_secret: mfaData.secret
    });

    // Asignar rol por defecto (Empleado)
    const empleadoRole = await Role.findOne({ where: { nombre: 'Empleado' } });
    if (empleadoRole) {
      await UsuarioRoles.create({
        usuario_id: newUser.id,
        rol_id: empleadoRole.id
      });
    }

    res.status(201).json({
      message: 'Usuario registrado exitosamente. Configura tu MFA.',
      mfaQrCode: mfaData.qrCodeUrl
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error en el servidor.' });
  }
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ where: { email } });
    
    if (!user) {
      return res.status(401).json({ message: 'Credenciales inválidas.' });
    }

    if (user.locked_until && user.locked_until > new Date()) {
      return res.status(403).json({ message: 'Cuenta bloqueada temporalmente por demasiados intentos fallidos.' });
    }

    const isValid = await user.validPassword(password);
    
    if (!isValid) {
      user.failed_attempts += 1;
      if (user.failed_attempts >= 5) {
        user.locked_until = new Date(Date.now() + 15 * 60000); // 15 minutos
      }
      await user.save();
      return res.status(401).json({ message: 'Credenciales inválidas.' });
    }

    // Reset failed attempts
    user.failed_attempts = 0;
    user.locked_until = null;
    await user.save();

    if (user.mfa_habilitado) {
      return res.status(200).json({
        message: 'MFA requerido',
        requireMfa: true,
        userId: user.id
      });
    }

    const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN });
    res.status(200).json({ token });

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error en el servidor.' });
  }
};

const verifyMfa = async (req, res) => {
  try {
    const { userId, mfaCode } = req.body;

    const user = await User.findByPk(userId);
    if (!user) return res.status(404).json({ message: 'Usuario no encontrado.' });

    if (user.locked_until && user.locked_until > new Date()) {
      return res.status(403).json({ message: 'Cuenta bloqueada temporalmente por demasiados intentos fallidos.' });
    }

    const isValid = verifyToken(user.mfa_secret, mfaCode);

    if (!isValid) {
      user.mfa_failed_attempts += 1;
      if (user.mfa_failed_attempts >= 3) {
        user.locked_until = new Date(Date.now() + 15 * 60000); // Bloqueo de 15 mins
        user.mfa_failed_attempts = 0; // reset
      }
      await user.save();
      return res.status(401).json({ message: `Código MFA inválido. Intentos fallidos: ${user.mfa_failed_attempts}` });
    }

    // Reset MFA attempts on success
    user.mfa_failed_attempts = 0;
    await user.save();

    const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN });
    
    res.status(200).json({ 
      message: 'Autenticación exitosa',
      token 
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error en el servidor.' });
  }
};

const getDevMfaCode = async (req, res) => {
  try {
    const user = await User.findOne({ where: { email: req.body.email } });
    if (!user) return res.status(404).json({ message: 'User not found' });
    const code = require('speakeasy').totp({ secret: user.mfa_secret, encoding: 'base32' });
    res.json({ code });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

module.exports = {
  register,
  login,
  verifyMfa,
  getDevMfaCode
};
