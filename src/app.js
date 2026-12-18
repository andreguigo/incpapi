const express = require('express');
const cors = require('cors');
const connectDB = require('./config/mongoose');
const customerRoutes = require('./routes/customers');
const userRoutes = require('./routes/users');

const app = express();

if (process.env.TRUST_PROXY === 'true') {
  app.set('trust proxy', 1);
}

app.disable('x-powered-by');
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Cache-Control', 'no-store');
  next();
});

const allowedOrigins = (process.env.CORS_ORIGINS || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(cors({
  origin(origin, callback) {
    // Requisições sem Origin (curl, health checks e clientes nativos) não são CORS.
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error('Origem não permitida pelo CORS'));
  },
  methods: ['GET', 'POST'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

app.use(express.json({ limit: '100kb' }));

connectDB();
app.use('/users', userRoutes);
app.use('/customers', customerRoutes);

app.use((err, req, res, next) => {
  if (err?.message === 'Origem não permitida pelo CORS') {
    return res.status(403).json({ message: 'Origem não permitida' });
  }
  if (err?.type === 'entity.too.large') {
    return res.status(413).json({ message: 'Requisição muito grande' });
  }
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ message: 'JSON inválido' });
  }
  console.error(err);
  return res.status(500).json({ message: 'Erro interno do servidor' });
});

module.exports = app;
