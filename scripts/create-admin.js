require('dotenv').config();

const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const User = require('../src/models/User');

async function main() {
  const username = process.env.ADMIN_USERNAME?.trim();
  const password = process.env.ADMIN_PASSWORD;

  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI não definida');
  if (!username || !/^[A-Za-z0-9._-]{3,64}$/.test(username)) {
    throw new Error('ADMIN_USERNAME inválido');
  }
  if (!password || password.length < 12 || password.length > 128) {
    throw new Error('ADMIN_PASSWORD deve ter entre 12 e 128 caracteres');
  }

  await mongoose.connect(process.env.MONGODB_URI);
  try {
    const passwordHash = await bcrypt.hash(password, 12);
    await User.findOneAndUpdate(
      { username },
      { $set: { password: passwordHash, role: 'ADMIN' }, $setOnInsert: { username } },
      { upsert: true, new: true, runValidators: true },
    );
    console.log(`Administrador ${username} criado ou atualizado com sucesso.`);
  } finally {
    await mongoose.disconnect();
  }
}

main().catch((err) => {
  console.error(err.message);
  process.exitCode = 1;
});
