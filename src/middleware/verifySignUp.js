const User = require('../models/User');

async function checkDuplicateUsernameOrEmail(req, res, next) {
  try {
    const user = await User.exists({ username: req.body.username });
    if (user) {
      return res.status(409).json({ message: 'Não foi possível registrar o usuário' });
    }
    return next();
  } catch (err) {
    console.error('Erro ao verificar usuário:', err);
    return res.status(500).json({ message: 'Não foi possível registrar o usuário' });
  }
}

module.exports = { checkDuplicateUsernameOrEmail };
