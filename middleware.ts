import { NextRequest, NextResponse } from 'next/server';

/**
 * Middleware: проверка НАЛИЧИЯ заголовков авторизации.
 * саму проверку пароля делает auth.service на каждом роуте.
 * Логин (/api/auth/login) исключён — там свои поля username/password.
 */
export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Разрешаем логин без заголовков
  if (pathname === '/api/auth/login') {
    return NextResponse.next();
  }

  const user = req.headers.get('X-User');
  const password = req.headers.get('X-Password');

  if (!user || !password) {
    return NextResponse.json({ error: 'Не авторизован' }, { status: 401 });
  }

  return NextResponse.next();
}

export const config = {
  matcher: '/api/:path*',
};