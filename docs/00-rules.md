# ПРАВИЛА ПРОЕКТА (читать первым!)

## 1. Язык в коде — ТОЛЬКО латиница

### Идентификаторы
- **camelCase** — переменные, функции, TS-поля: `invoiceTotal`, `getInvoices`.
- **snake_case** — поля БД: `created_at`, `paid_at`, `created_by`.
- **UPPER_SNAKE_CASE** — константы: `MAX_FILE_SIZE`.

### Что можно на русском
- UI-тексты: `<Button>Сохранить</Button>`, `<label>Кому</label>`.
- Значения строк: `recipient: "ООО Ромашка"`.
- Комментарии в коде.

### Пример
```typescript
// ❌ ПЛОХО
{ кому: string, позиции: [{ название: string }] }

// ✅ ХОРОШО
{ recipient: string, positions: [{ name: string }] }
2. Один промпт = одна задача = один файл
Не проси "сделай всю фичу" — проси "создай файл X".

Никаких .py, .sh, .js-скриптов для генерации кода. Только .ts/.tsx.

3. Стиль кода
Сервисы
Класс со статическими методами.

Вся бизнес-логика — в сервисе.

Ошибки — throw new errorWinston(error, { context, ... }).

API-роуты
Тонкие: getAuth(req) → сервис → FactoryDTO.create() → ответ.

Ошибки → errorWinston.toResponse(error).

DTO
FactoryDTO.create(entity) — пока возвращает entity.

Валидация
Zod в src/schemas/validater/.

Клиент — после нажатия Сохранить.

Сервер — в роуте перед сервисом.

4. Никакого шифрования
Данные в БД — открытым текстом.

Пароли — bcrypt-хеши в БД (единственное хеширование).

5. Запрещено
Создавать файлы вне src/, docs/, scripts/, public/.

Менять package.json, tsconfig.json, next.config.js без разрешения.

Удалять файлы без разрешения.

Писать кириллицу в идентификаторах.

Создавать .py/.sh/.js-генераторы.

any без необходимости.

Добавлять библиотеки без согласования.

6. Что читать в первую очередь
docs/00-rules.md

docs/02-spec.md

docs/04-db-models.md

docs/05-api.md

docs/08-architecture.md

docs/12-reference-files.md