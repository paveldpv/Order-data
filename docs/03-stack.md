# Стек

| Слой | Технология |
|---|---|
| Фреймворк | Next.js 15 (App Router) |
| Язык | TypeScript |
| БД | MongoDB |
| ODM | Mongoose |
| UI | Ant Design |
| Стейт | zustand |
| Даты | date-fns |
| Валидация | Zod |
| PWA | manifest.json + иконки |
| Деплой | Docker + docker-compose |
| Хостинг | VPS РФ |

## НЕ используем
- Tailwind
- Redis
- JWT/сессии
- Redux
- Prisma
- SW-кеш
- **Шифрование** (убрано)

## Шрифты
- **Comfortaa** — UI.
- **Inter / system-ui** — цифры, таблицы.

## Именование (ВАЖНО)
- **TS-код** — camelCase: `invoiceTotal`, `getInvoices`.
- **Поля БД** — snake_case: `created_at`, `recipient_name`.
- **Константы** — UPPER_SNAKE: `MAX_FILE_SIZE`.
- **Русский** — только UI-тексты и значения строк.

## Поиск
- Полнотекстовый поиск по счетам: серверный (Mongo regex, insensitive).
- Фильтры: текст (recipient/description/позиции), статус, период дат.
-debounce 400мс на клиенте.