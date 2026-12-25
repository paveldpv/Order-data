import { OutgoingInvoice } from '@/models/OutgoingInvoice';
import { IncomingInvoice } from '@/models/IncomingInvoice';
import { FileDoc } from '@/models/File';
import { Comment } from '@/models/Comment';
import { Requisite } from '@/models/Requisite';
import type {
  OutgoingInvoiceDTO,
  IncomingInvoiceDTO,
  FileDTO,
  CommentDTO,
  RequisiteDTO,
} from '@/types';

/**
 * FactoryDTO — единая точка превращения entity в DTO для ответа API.
 * Сейчас маппит поля; позже сюда можно добавить маскировку/фильтрацию.
 */
export class FactoryDTO {
  static create(entity: unknown): unknown {
    // Определяем тип документа по наличию полей
    const doc = entity as Record<string, any>;

    if ('recipient' in doc && 'positions' in doc) {
      return this.toOutgoing(doc);
    }
    if ('payment_files' in doc) {
      return this.toIncoming(doc);
    }
    if ('stored_name' in doc || ('mime_type' in doc && 'path' in doc)) {
      return this.toFile(doc);
    }
    if ('text' in doc && 'author' in doc) {
      return this.toComment(doc);
    }
    // Fallback — как есть
    return entity;
  }

  private static toOutgoing(doc: any): OutgoingInvoiceDTO {
    return {
      _id: String(doc._id),
      recipient: doc.recipient,
      positions: (doc.positions ?? []).map((p: any) => ({
        name: p.name,
        quantity: p.quantity,
        price: p.price,
      })),
      total: doc.total,
      // В списках files — просто ObjectId (строки), документы подтягиваются только в getById (populate).
      // Маппим только настоящие объекты файлов.
      files: (doc.files ?? [])
        .filter((f: any) => f && typeof f === 'object' && 'original_name' in f)
        .map((f: any) => this.toFile(f)),
      status: doc.status,
      created_at: new Date(doc.created_at).toISOString(),
      paid_at: doc.paid_at ? new Date(doc.paid_at).toISOString() : null,
      created_by: doc.created_by,
      updated_at: new Date(doc.updated_at).toISOString(),
    };
  }

  private static toIncoming(doc: any): IncomingInvoiceDTO {
    const mapFiles = (arr: any[]) =>
      (arr ?? [])
        .filter((f: any) => f && typeof f === 'object' && 'original_name' in f)
        .map((f: any) => this.toFile(f));

    return {
      _id: String(doc._id),
      description: doc.description ?? '',
      amount: doc.amount ?? null,
      files: mapFiles(doc.files),
      payment_files: mapFiles(doc.payment_files),
      status: doc.status,
      created_at: new Date(doc.created_at).toISOString(),
      paid_at: doc.paid_at ? new Date(doc.paid_at).toISOString() : null,
      created_by: doc.created_by,
      updated_at: new Date(doc.updated_at).toISOString(),
    };
  }

  static toFile(doc: any): FileDTO {
    return {
      _id: String(doc._id),
      original_name: doc.original_name,
      mime_type: doc.mime_type,
      size: doc.size,
      type: doc.type,
      uploaded_at: new Date(doc.uploaded_at).toISOString(),
    };
  }

  private static toComment(doc: any): CommentDTO {
    return {
      _id: String(doc._id),
      invoice_id: String(doc.invoice_id),
      invoice_type: doc.invoice_type,
      author: doc.author,
      text: doc.text,
      created_at: new Date(doc.created_at).toISOString(),
    };
  }

  static toRequisite(doc: any, fileDoc?: any): RequisiteDTO {
    return {
      _id: String(doc._id),
      file: fileDoc ? this.toFile(fileDoc) : ({} as FileDTO),
      uploaded_at: new Date(doc.uploaded_at).toISOString(),
      uploaded_by: doc.uploaded_by,
    };
  }
}