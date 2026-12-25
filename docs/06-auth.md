
# Авторизация (без шифрования)

## Фронт
1. Логин + пароль → `POST /api/auth/login`.
2. Успех → сохраняем `{user, password, role}` в zustand (память).
3. **F5 = разлогин.** zustand не персистится.
4. Заголовки: `X-User`, `X-Password`.

## Сервер
1. Middleware — проверка **наличия** двух заголовков.
2. `getAuth(req)` → `{user, password}`.
3. `auth.service.ts`: `bcrypt.compare(password, user.password_hash)`.
4. Неверно → `UnauthorizedError` (401).

## ENV
MONGODB_URI=mongodb://mongo:27017/invoices
ADMIN_PASSWORD=admin123
BUCH_PASSWORD=buch123
NODE_ENV=production


## Seed (идемпотентный)
`npm run seed`:
1. Читает `ADMIN_PASSWORD`, `BUCH_PASSWORD` из ENV.
2. Делает bcrypt-хеши.
3. `upsert` для `admin` и `buch` — обновляет пароли при каждом запуске.

Логины захардкожены (`admin`, `buch`). Пароли — из ENV.

## F5 = разлогин
Никаких cookie/localStorage/sessionStorage для авторизации.
Всё в zustand. Перезагрузка — сброс.

## Middleware
```typescript
// src/middleware.ts
import { NextRequest, NextResponse } from 'next/server';

export function middleware(req: NextRequest) {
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
```