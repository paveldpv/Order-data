
# API

## Заголовки (все роуты)
- `X-User: admin`
- `X-Password: xxx`

## Ответы
- Успех — `FactoryDTO.create(entity)`.
- Ошибка — `{ error: 'сообщение' }` + HTTP-код.

## Auth
| Метод | Путь | Тело | Ответ |
|---|---|---|---|
| POST | `/api/auth/login` | `{username, password}` | `{ok: true, role: 'admin'}` / 401 |

## Outgoing
| Метод | Путь | Тело | Что делает |
|---|---|---|---|
| GET | `/api/outgoing?page=1` | — | Список, 20 шт |
| POST | `/api/outgoing` | `{recipient, positions}` | Создать |
| GET | `/api/outgoing/:id` | — | Один |
| PATCH | `/api/outgoing/:id` | `{recipient?, positions?}` | Изменить |
| DELETE | `/api/outgoing/:id` | — | Удалить |
| POST | `/api/outgoing/:id/pay` | — | Оплачено |
| POST | `/api/outgoing/:id/files` | multipart | Файлы |

## Incoming
| Метод | Путь | Тело | Что делает |
|---|---|---|---|
| GET | `/api/incoming?page=1` | — | Список |
| POST | `/api/incoming` | `{description?, amount?}` | Создать |
| GET | `/api/incoming/:id` | — | Один |
| PATCH | `/api/incoming/:id` | — | Изменить |
| DELETE | `/api/incoming/:id` | — | Удалить |
| POST | `/api/incoming/:id/pay` | — | Оплачено |
| POST | `/api/incoming/:id/files` | multipart | Файлы счёта |
| POST | `/api/incoming/:id/payment-files` | multipart | Платёжки |

## Comments
| Метод | Путь | Тело | Что делает |
|---|---|---|---|
| GET | `/api/comments?invoice_type=outgoing&invoice_id=xxx` | — | Список |
| POST | `/api/comments` | `{invoice_id, invoice_type, text}` | Добавить |

## Files
| Метод | Путь | Что делает |
|---|---|---|
| POST | `/api/files/:id` | Отдать файл (blob) |
| DELETE | `/api/files/:id` | Удалить |

## Requisites
| Метод | Путь | Тело | Что делает |
|---|---|---|---|
| GET | `/api/requisites` | — | Список |
| POST | `/api/requisites` | multipart | Загрузить |
| DELETE | `/api/requisites/:id` | — | Удалить |

## Пагинация

```json
{ "items": [], "total": 245, "page": 1, "per_page": 20, "total_pages": 13 }
```

## Пример запроса

```bash
curl -X POST http://localhost:3000/api/outgoing \
  -H "X-User: admin" \
  -H "X-Password: admin123" \
  -H "Content-Type: application/json" \
  -d '{"recipient":"ООО Ромашка","positions":[{"name":"Сайт","quantity":"1","price":"50000"}]}'
```