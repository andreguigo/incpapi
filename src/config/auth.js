require('dotenv').config();

const secret = process.env.JWT_SECRET_KEY;

if (!secret || secret.length < 32) {
  throw new Error('JWT_SECRET_KEY deve ser definida com pelo menos 32 caracteres');
}

module.exports = {
  secret,
  header: process.env.JWT_HEADER_KEY || 'Authorization',
  jwtExpiration: 3600,
  jwtRefreshExpiration: 86400,
};
