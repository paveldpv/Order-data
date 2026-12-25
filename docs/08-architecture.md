# Архитектура

## Принципы
- Роут тонкий: `getAuth` → сервис → `FactoryDTO` → ответ.
- Сервис — вся логика, статические методы, бросает `errorWinston`.
- `errorWinston` — заглушка сейчас, Winston позже.
- `FactoryDTO.create(entity)` — пока возвращает `entity`.
- Zod в `src/schemas/validater/`.

## Структура папок

```
src/
app/
(auth)/login/page.tsx
(app)/
layout.tsx
outgoing/page.tsx
incoming/page.tsx
options/page.tsx
api/
auth/login/route.ts
outgoing/
route.ts
[id]/
route.ts
pay/route.ts
files/route.ts
incoming/
route.ts
[id]/
route.ts
pay/route.ts
files/route.ts
payment-files/route.ts
comments/route.ts
files/[id]/route.ts
requisites/
route.ts
[id]/route.ts
layout.tsx
page.tsx
components/
ui/ Button, Input, Modal, Fieldset, Badge, Tooltip
invoice/ InvoiceCard, InvoiceForm, PositionRow, FileDropzone
files/ FileList, FilePreview, FileUploadZone
comments/ CommentList, CommentInput
services/
invoice.service.ts
comment.service.ts
file.service.ts
requisite.service.ts
auth.service.ts
audit.service.ts
models/
User.ts
OutgoingInvoice.ts
IncomingInvoice.ts
Comment.ts
File.ts
Requisite.ts
AuditLog.ts
schemas/validater/
invoice.schema.ts
comment.schema.ts
auth.schema.ts
requisite.schema.ts
dto/FactoryDTO.ts
lib/
db.ts
auth.ts
errorWinston.ts
errors.ts
audit.ts
store/auth.ts
middleware.ts
types/index.ts
scripts/seed.ts
public/
uploads/
manifest.json
icons/
Dockerfile
docker-compose.yml
.env



## Эталонный сервис
```typescript
// src/services/invoice.service.ts
import { OutgoingInvoice } from '@/models/OutgoingInvoice';
import { AuditLog } from '@/models/AuditLog';
import { errorWinston, NotFoundError } from '@/lib/errors';

export class InvoiceService {
  static async getList({ page = 1, per_page = 20, user }: {
    page?: number; per_page?: number; user: string;
  }) {
    try {
      const total = await OutgoingInvoice.countDocuments();
      const items = await OutgoingInvoice
        .find()
        .sort({ created_at: -1 })
        .skip((page - 1) * per_page)
        .limit(per_page)
        .lean();

      return {
        items,
        total,
        page,
        per_page,
        total_pages: Math.ceil(total / per_page),
      };
    } catch (error) {
      throw new errorWinston(error, { context: 'InvoiceService.getList', user, page });
    }
  }

  static async create({ data, user }: {
    data: { recipient: string; positions: Array<{ name: string; quantity: number|string; price: number|string }> };
    user: string;
  }) {
    try {
      const total = data.positions.reduce(
        (s, p) => s + Number(p.quantity) * Number(p.price),
        0
      );

      const invoice = await OutgoingInvoice.create({
        recipient: data.recipient,
        positions: data.positions.map(p => ({
          name: p.name,
          quantity: String(p.quantity),
          price: String(p.price),
        })),
        total,
        status: 'created',
        created_by: user,
        created_at: new Date(),
        updated_at: new Date(),
      });

      await AuditLog.create({
        who: user, action: 'create', entity: 'outgoing',
        entity_id: invoice._id, meta: '', created_at: new Date(),
      });

      return invoice;
    } catch (error) {
      throw new errorWinston(error, { context: 'InvoiceService.create', user });
    }
  }

  static async markPaid({ id, user }: { id: string; user: string }) {
    try {
      const invoice = await OutgoingInvoice.findById(id);
      if (!invoice) throw new NotFoundError('Счёт не найден');

      invoice.status = 'paid';
      invoice.paid_at = new Date();
      invoice.updated_at = new Date();
      await invoice.save();

      await AuditLog.create({
        who: user, action: 'pay', entity: 'outgoing',
        entity_id: invoice._id, meta: 'created → paid', created_at: new Date(),
      });

      return invoice;
    } catch (error) {
      throw new errorWinston(error, { context: 'InvoiceService.markPaid', user, invoiceId: id });
    }
  }

  static async remove({ id, user }: { id: string; user: string }) {
    try {
      const invoice = await OutgoingInvoice.findByIdAndDelete(id);
      if (!invoice) throw new NotFoundError('Счёт не найден');

      await AuditLog.create({
        who: user, action: 'delete', entity: 'outgoing',
        entity_id: invoice._id, meta: '', created_at: new Date(),
      });

      return invoice;
    } catch (error) {
      throw new errorWinston(error, { context: 'InvoiceService.remove', user, invoiceId: id });
    }
  }
}


// src/app/api/outgoing/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { InvoiceService } from '@/services/invoice.service';
import { getAuth } from '@/lib/auth';
import { errorWinston } from '@/lib/errors';
import { FactoryDTO } from '@/dto/FactoryDTO';

export async function GET(req: NextRequest) {
  try {
    const { user } = getAuth(req);
    const page = Number(req.nextUrl.searchParams.get('page') || 1);
    const result = await InvoiceService.getList({ page, per_page: 20, user });
    return NextResponse.json(result);
  } catch (error) {
    return errorWinston.toResponse(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const { user } = getAuth(req);
    const body = await req.json();
    const invoice = await InvoiceService.create({ data: body, user });
    return NextResponse.json(FactoryDTO.create(invoice), { status: 201 });
  } catch (error) {
    return errorWinston.toResponse(error);
  }
}

### errorWinston (заглушка)

```typescript
// src/lib/errors.ts
export class AppError extends Error {
  constructor(message: string, public status: number = 500) {
    super(message);
    this.name = 'AppError';
  }
}

export class NotFoundError extends AppError {
  constructor(message = 'Не найдено') { super(message, 404); }
}

export class ForbiddenError extends AppError {
  constructor(message = 'Доступ запрещён') { super(message, 403); }
}

export class UnauthorizedError extends AppError {
  constructor(message = 'Не авторизован') { super(message, 401); }
}

export class errorWinston extends Error {
  public readonly originalError: unknown;
  public readonly context: Record<string, unknown>;

  constructor(originalError: unknown, context: Record<string, unknown> = {}) {
    const message = originalError instanceof Error
      ? originalError.message : String(originalError);
    super(message);
    this.name = 'errorWinston';
    this.originalError = originalError;
    this.context = context;
    // Позже: winston.error(...)
  }

  static toResponse(error: unknown) {
    const status = error instanceof AppError ? error.status : 500;
    const message = error instanceof Error ? error.message : 'Ошибка сервера';
    return NextResponse.json({ error: message }, { status });
  }
}
```