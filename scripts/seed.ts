import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { User } from '../models/User';

/**
 * Идемпотентный seed: upsert admin/buch с bcrypt-хешами из ENV.
 * Запуск: npm run seed
 */
async function seed() {
  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/invoices';
  const adminPassword = process.env.ADMIN_PASSWORD;
  const buchPassword = process.env.BUCH_PASSWORD;

  if (!adminPassword || !buchPassword) {
    console.error('Ошибки: задай ADMIN_PASSWORD и BUCH_PASSWORD в .env');
    process.exit(1);
  }

  await mongoose.connect(uri);
  console.log('Подключено к', uri);

  const users = [
    { username: 'admin' as const, password: adminPassword },
    { username: 'buch' as const, password: buchPassword },
  ];

  for (const u of users) {
    const password_hash = await bcrypt.hash(u.password, 10);
    await User.updateOne(
      { username: u.username },
      {
        $set: { password_hash, role: u.username },
        $setOnInsert: { created_at: new Date() },
      },
      { upsert: true }
    );
    console.log(`Upsert: ${u.username} — пароль обновлён`);
  }

  await mongoose.disconnect();
  console.log('Seed завершён');
}

seed().catch((e) => {
  console.error('Seed упал:', e);
  process.exit(1);
});