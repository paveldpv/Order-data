# Модели БД (Mongoose)

Поля — snake_case, латиница.

## User
```typescript
{
  _id: ObjectId,
  username: string,           // 'admin' | 'buch'
  password_hash: string,      // bcrypt
  role: 'admin' | 'buch',
  created_at: Date
}

OutgoingInvoice

{
  _id: ObjectId,
  recipient: string,
  positions: [{
    name: string,
    quantity: string,         // строкой, чтобы не терять "1.5"
    price: string
  }],
  total: number,
  files: [ObjectId],          // → File
  status: 'created' | 'invoiced' | 'paid',
  created_at: Date,
  paid_at: Date | null,
  created_by: string,         // 'admin' | 'buch'
  updated_at: Date
}

IncomingInvoice
{
  _id: ObjectId,
  description: string,        // может быть ''
  amount: number | null,
  files: [ObjectId],          // до 10
  payment_files: [ObjectId],  // до 2
  status: 'new' | 'paid',
  created_at: Date,
  paid_at: Date | null,
  created_by: string,
  updated_at: Date
}

Comment
{
  _id: ObjectId,
  invoice_id: ObjectId,
  invoice_type: 'outgoing' | 'incoming',
  author: string,             // 'admin' | 'buch'
  text: string,
  created_at: Date
}

File
{
  _id: ObjectId,
  original_name: string,
  stored_name: string,
  mime_type: string,
  size: number,
  path: string,
  uploaded_by: string,
  uploaded_at: Date,
  type: 'invoice' | 'payment' | 'requisite'
}

Requisite
{
  _id: ObjectId,
  file: ObjectId,             // → File
  uploaded_at: Date,
  uploaded_by: string
}

AuditLog

{
  _id: ObjectId,
  who: string,
  action: 'create' | 'update' | 'delete' | 'pay' | 'comment' | 'upload',
  entity: 'outgoing' | 'incoming' | 'requisite' | 'comment',
  entity_id: ObjectId,
  meta: string,
  created_at: Date
}


Пример документа OutgoingInvoice
{
  "_id": "65f1a...",
  "recipient": "ООО Ромашка",
  "positions": [
    { "name": "Разработка сайта", "quantity": "1", "price": "50000" },
    { "name": "Хостинг", "quantity": "12", "price": "500" }
  ],
  "total": 56000,
  "files": [],
  "status": "created",
  "created_at": "2026-11-13T10:00:00.000Z",
  "paid_at": null,
  "created_by": "admin",
  "updated_at": "2026-11-13T10:00:00.000Z"
}