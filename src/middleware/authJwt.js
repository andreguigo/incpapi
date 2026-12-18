const config = require('../config/auth');
const jwt = require('jsonwebtoken');

function verifyToken(req, res, next) {
  const authHeader = req.headers[config.header.toLowerCase()];

  if (!authHeader || typeof authHeader !== 'string') {
    return res.status(401).json({ message: 'Não autorizado' });
  }

  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : authHeader;

  try {
    const decoded = jwt.verify(token, config.secret, { algorithms: ['HS256'] });
    req.user = { id: decoded.sub, role: decoded.role };
    return next();
  } catch {
    return res.status(401).json({ message: 'Não autorizado' });
  }
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Acesso negado' });
    }
    return next();
  };
}

module.exports = {
  verifyToken,
  requireRole,
  requireAdmin: requireRole('ADMIN'),
};
