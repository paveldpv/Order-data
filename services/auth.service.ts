import bcrypt from 'bcryptjs';
import { User } from '@/models/User';
import { errorWinston, UnauthorizedError } from '@/lib/errors';
import type { Role } from '@/types';

export class AuthService {
  /**
   * Проверка логина/пароля. Пароль хранится как bcrypt-хеши в БД.
   * Возвращает роль пользователя.
   */
  static async login(username: string, password: string): Promise<{ ok: true; role: Role }> {
    try {
      const user = await User.findOne({ username });
      if (!user) {
        throw new UnauthorizedError('Неверный логин или пароль');
      }

      const valid = await bcrypt.compare(password, user.password_hash);
      if (!valid) {
        throw new UnauthorizedError('Неверный логин или пароль');
      }

      return { ok: true, role: user.role as Role };
    } catch (error) {
      if (error instanceof UnauthorizedError) throw error;
      throw new errorWinston(error, { context: 'AuthService.login', username });
    }
  }

  /**
   * Полная проверка для middleware-style аутентификации на каждом роуте.
   * Бросает UnauthorizedError если неверно.
   */
  static async verify(userHeader: string, password: string): Promise<Role> {
    try {
      const user = await User.findOne({ username: userHeader });
      if (!user) {
        throw new UnauthorizedError();
      }
      const valid = await bcrypt.compare(password, user.password_hash);
      if (!valid) {
        throw new UnauthorizedError();
      }
      return user.role as Role;
    } catch (error) {
      if (error instanceof UnauthorizedError) throw error;
      throw new errorWinston(error, { context: 'AuthService.verify', userHeader });
    }
  }
}