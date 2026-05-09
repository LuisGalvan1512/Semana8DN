const speakeasy = require('speakeasy');
const QRCode = require('qrcode');

const generateSecret = async (email) => {
  const secret = speakeasy.generateSecret({
    name: `TechStore (${email})`
  });
  
  const qrCodeUrl = await QRCode.toDataURL(secret.otpauth_url);
  
  return {
    secret: secret.base32,
    qrCodeUrl
  };
};

const verifyToken = (secret, token) => {
  return speakeasy.totp.verify({
    secret: secret,
    encoding: 'base32',
    token: token,
    window: 1 // Permite un margen de error de 30 segundos
  });
};

module.exports = {
  generateSecret,
  verifyToken
};
