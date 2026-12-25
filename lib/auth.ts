import { NextRequest } from 'next/server';
import { UnauthorizedError } from './errors';

/**
 * Достаёт логин/пароль из заголовков запроса.
 * Middleware уже проверило наличие обоих заголовков,
 * здесь только валидируем формат и возвращаем.
 */
export function getAuth(req: NextRequest): { user: string; password: string } {
  const user = req.headers.get('X-User');
  const password = req.headers.get('X-Password');

  if (!user || !password) {
    throw new UnauthorizedError();
  }

  return { user, password };
}