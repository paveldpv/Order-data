import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import { FileDoc } from '@/models/File';
import { OutgoingInvoice } from '@/models/OutgoingInvoice';
import { IncomingInvoice } from '@/models/IncomingInvoice';
import { writeAudit } from '@/lib/audit';
import { errorWinston, NotFoundError, ValidationError } from '@/lib/errors';
import { ALLOWED_MIME_TYPES, MAX_FILE_SIZE, MAX_INVOICE_FILES, MAX_PAYMENT_FILES } from '@/types';

// Файлы кладём во внешний каталог UPLOADS_DIR (по умолчанию public/uploads).
// На NAS переживёт пересборку образа, потому что том примонтируется сюда.
const UPLOADS_DIR = process.env.UPLOADS_DIR || path.join(process.cwd(), 'public', 'uploads');

export class FileService {
  /** Валидация и сохранение одного файла из multipart-формы. */
  static async saveOne(file: File, uploader: string, type: 'invoice' | 'payment' | 'requisite') {
    if (!ALLOWED_MIME_TYPES.includes(file.type)) {
      throw new ValidationError(`Недопустимый формат: ${file.type}. Разрешены jpg/png/webp/gif/pdf`);
    }
    if (file.size > MAX_FILE_SIZE) {
      throw new ValidationError('Файл больше 10 МБ');
    }

    // Уникальное имя на диске — никогда не перезаписываем чужой файл
    const ext = path.extname(file.name).toLowerCase() || '.bin';
    const stored_name = `${Date.now()}_${crypto.randomBytes(8).toString('hex')}${ext}`;

    await fs.mkdir(UPLOADS_DIR, { recursive: true });
    const buffer = Buffer.from(await file.arrayBuffer());
    await fs.writeFile(path.join(UPLOADS_DIR, stored_name), buffer);

    const doc = await FileDoc.create({
      original_name: file.name,
      stored_name,
      mime_type: file.type,
      size: file.size,
      path: `/api/files/${stored_name}`,
      uploaded_by: uploader,
      uploaded_at: new Date(),
      type,
    });

    await writeAudit(uploader, 'upload', 'outgoing', String(doc._id), file.name);

    return doc;
  }

  /** Привязка файлов счёта к исходящему счёту (с лимитом 10). */
  static async attachToOutgoing(invoiceId: string, files: File[], user: string) {
    const invoice = await OutgoingInvoice.findById(invoiceId);
    if (!invoice) throw new NotFoundError('Счёт не найден');

    if (invoice.files.length + files.length > MAX_INVOICE_FILES) {
      throw new ValidationError(`Максимум ${MAX_INVOICE_FILES} файлов на счёт`);
    }

    for (const f of files) {
      const doc = await this.saveOne(f, user, 'invoice');
      invoice.files.push(String(doc._id));
    }

    // Статус НЕ трогаем — переход created → invoiced делает бухгалтер явно

    invoice.updated_at = new Date();
    await invoice.save();

    return invoice;
  }

  /** Привязка файлов входящего счёта / платёжек. */
  static async attachToIncoming(invoiceId: string, files: File[], user: string, kind: 'invoice' | 'payment') {
    const invoice = await IncomingInvoice.findById(invoiceId);
    if (!invoice) throw new NotFoundError('Счёт не найден');

    const target = kind === 'invoice' ? invoice.files : invoice.payment_files;
    const limit = kind === 'invoice' ? MAX_INVOICE_FILES : MAX_PAYMENT_FILES;

    if (target.length + files.length > limit) {
      throw new ValidationError(`Максимум ${limit} файлов`);
    }

    for (const f of files) {
      const doc = await this.saveOne(f, user, kind);
      target.push(String(doc._id));
    }

    invoice.updated_at = new Date();
    await invoice.save();

    return invoice;
  }

  /** Чтение файла с диска для отдачи в ответ. Принимает ObjectId или stored_name. */
  static async readStored(idOrName: string) {
    // Пробуем найти по _id (ObjectId), если не выходит — по stored_name
    let doc;
    try {
      doc = await FileDoc.findById(idOrName).lean();
    } catch {
      // Не ObjectId, ищем по stored_name
      doc = await FileDoc.findOne({ stored_name: idOrName }).lean();
    }

    if (!doc) throw new NotFoundError('Файл не найден в БД');

    // Защита от path traversal
    const safeName = path.basename(doc.stored_name);
    const fullPath = path.join(UPLOADS_DIR, safeName);

    try {
      const buffer = await fs.readFile(fullPath);
      return { 
        buffer, 
        mime_type: doc.mime_type, 
        original_name: doc.original_name 
      };
    } catch {
      throw new NotFoundError('Файл не найден на диске');
    }
  }

  /** Удаление файла с диска и из БД. Принимает ObjectId или stored_name. */
  static async remove(idOrName: string, user: string) {
    // Пробуем найти по _id, если не выходит — по stored_name
    let doc;
    try {
      doc = await FileDoc.findById(idOrName);
    } catch {
      doc = await FileDoc.findOne({ stored_name: idOrName });
    }

    if (!doc) throw new NotFoundError('Файл не найден');

    const safeName = path.basename(doc.stored_name);
    await FileDoc.findByIdAndDelete(doc._id);

    try {
      await fs.unlink(path.join(UPLOADS_DIR, safeName));
    } catch {
      // Файла уже нет на диске — не считаем ошибкой
    }

    await writeAudit(user, 'delete', 'outgoing', String(doc._id), doc.original_name);

    return doc;
  }
}