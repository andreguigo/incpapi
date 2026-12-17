const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const config = require('../config/auth');
const User = require('../models/User');
const { authJwt, rateLimit, verifySignUp } = require('../middleware');

const USERNAME_PATTERN = /^[A-Za-z0-9._-]{3,64}$/;
const DUMMY_PASSWORD_HASH = bcrypt.hashSync(require('crypto').randomUUID(), 12);

const signupLimiter = rateLimit({ windowMs: 60 * 60 * 1000, max: 20 });
const signinLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 10 });

function validateCredentials(req, res, next) {
  const { username, password } = req.body || {};

  if (typeof username !== 'string' || !USERNAME_PATTERN.test(username.trim())) {
    return res.status(400).json({ message: 'Nome de usuário inválido' });
  }

  if (typeof password !== 'string' || password.length < 12 || password.length > 128) {
    return res.status(400).json({ message: 'A senha deve ter entre 12 e 128 caracteres' });
  }

  req.body.username = username.trim();
  return next();
}

// A criação de contas é administrativa. O campo role enviado pelo cliente é
// deliberadamente ignorado para impedir escalação de privilégio.
router.post(
  '/signup',
  [signupLimiter, authJwt.verifyToken, authJwt.requireAdmin, validateCredentials, verifySignUp.checkDuplicateUsernameOrEmail],
  async (req, res) => {
    try {
      const password = await bcrypt.hash(req.body.password, 12);
      await User.create({
        username: req.body.username,
        password,
        role: 'USER',
      });
      return res.status(201).json({ message: 'Usuário registrado com sucesso' });
    } catch (err) {
      console.error('Erro ao registrar usuário:', err);
      return res.status(500).json({ message: 'Não foi possível registrar o usuário' });
    }
  },
);

router.post('/signin', [signinLimiter, validateCredentials], async (req, res) => {
  try {
    const user = await User.findOne({ username: req.body.username }).select('+password');
    const passwordHash = user?.password || DUMMY_PASSWORD_HASH;
    const passwordIsValid = await bcrypt.compare(req.body.password, passwordHash);

    if (!user || !passwordIsValid) {
      return res.status(401).json({ message: 'Credenciais inválidas' });
    }

    const accessToken = jwt.sign(
      { sub: user.id, role: user.role },
      config.secret,
      { algorithm: 'HS256', expiresIn: config.jwtExpiration },
    );

    return res.status(200).json({
      id: user.id,
      username: user.username,
      accessToken,
    });
  } catch (err) {
    console.error('Erro ao autenticar usuário:', err);
    return res.status(500).json({ message: 'Não foi possível autenticar o usuário' });
  }
});

module.exports = router;
