import { OutgoingInvoice } from '@/models/OutgoingInvoice';
import { FileDoc } from '@/models/File';  // нужно для populate('files')
import { writeAudit } from '@/lib/audit';
import { errorWinston, NotFoundError } from '@/lib/errors';
import { PER_PAGE } from '@/types';

export interface ListParams {
  page?: number;
  per_page?: number;
  q?: string;
  status?: string;
  date_from?: string;
  date_to?: string;
  user: string;
}

/**
 * Собирает Mongo-фильтр из параметров поиска.
 * q — регистронезависимый regex по recipient/названиям позиций.
 */
export function buildOutgoingFilter(params: ListParams): Record<string, unknown> {
  const filter: Record<string, unknown> = {};

  if (params.status && ['created', 'invoiced', 'paid'].includes(params.status)) {
    filter.status = params.status;
  }

  if (params.date_from || params.date_to) {
    const range: Record<string, Date> = {};
    if (params.date_from) range.$gte = new Date(params.date_from);
    if (params.date_to) range.$lte = new Date(params.date_to + 'T23:59:59.999Z');
    filter.created_at = range;
  }

  if (params.q && params.q.trim()) {
    // Экранируем regexp-спецсимволы, чтобы запрос не сломал поиск
    const safe = params.q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const rx = { $regex: safe, $options: 'i' };
    filter.$or = [{ recipient: rx }, { 'positions.name': rx }];
  }

  return filter;
}

export class OutgoingService {
  static async getList(params: ListParams) {
    try {
      const page = params.page ?? 1;
      const per_page = params.per_page ?? PER_PAGE;
      const filter = buildOutgoingFilter(params);

      const total = await OutgoingInvoice.countDocuments(filter);
      const items = await OutgoingInvoice.find(filter)
        .sort({ created_at: -1 })
        .skip((page - 1) * per_page)
        .limit(per_page)
        .lean();

      return { items, total, page, per_page, total_pages: Math.ceil(total / per_page) };
    } catch (error) {
      throw new errorWinston(error, { context: 'OutgoingService.getList', ...params });
    }
  }

  static async create(data: { recipient: string; positions: Array<{ name: string; quantity: string; price: string }> }, user: string) {
    try {
      const total = data.positions.reduce(
        (s, p) => s + Number(p.quantity) * Number(p.price),
        0
      );

      const invoice = await OutgoingInvoice.create({
        recipient: data.recipient,
        positions: data.positions.map((p) => ({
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

      await writeAudit(user, 'create', 'outgoing', String(invoice._id));

      return invoice;
    } catch (error) {
      throw new errorWinston(error, { context: 'OutgoingService.create', user });
    }
  }

  static async getById(id: string) {
    try {
      const invoice = await OutgoingInvoice.findById(id)
        .populate('files')
        .lean();
      if (!invoice) throw new NotFoundError('Счёт не найден');
      return invoice;
    } catch (error) {
      if (error instanceof NotFoundError) throw error;
      throw new errorWinston(error, { context: 'OutgoingService.getById', id });
    }
  }

  static async update(id: string, data: Partial<{ recipient: string; positions: Array<{ name: string; quantity: string; price: string }> }>, user: string) {
    try {
      const invoice = await OutgoingInvoice.findById(id);
      if (!invoice) throw new NotFoundError('Счёт не найден');

      if (data.recipient !== undefined) invoice.recipient = data.recipient;
      if (data.positions !== undefined) {
        invoice.positions = data.positions.map((p) => ({
          name: p.name,
          quantity: String(p.quantity),
          price: String(p.price),
        }));
        invoice.total = invoice.positions.reduce(
          (s, p) => s + Number(p.quantity) * Number(p.price),
          0
        );
      }

      invoice.updated_at = new Date();
      await invoice.save();

      await writeAudit(user, 'update', 'outgoing', id);

      return invoice;
    } catch (error) {
      if (error instanceof NotFoundError) throw error;
      throw new errorWinston(error, { context: 'OutgoingService.update', id, user });
    }
  }

  static async markPaid(id: string, user: string) {
    try {
      const invoice = await OutgoingInvoice.findById(id);
      if (!invoice) throw new NotFoundError('Счёт не найден');

      const oldStatus = invoice.status;
      invoice.status = 'paid';
      invoice.paid_at = new Date();
      invoice.updated_at = new Date();
      await invoice.save();

      await writeAudit(user, 'pay', 'outgoing', id, `${oldStatus} → paid`);

      return invoice;
    } catch (error) {
      if (error instanceof NotFoundError) throw error;
      throw new errorWinston(error, { context: 'OutgoingService.markPaid', id, user });
    }
  }

  static async setInvoiced(id: string, user: string) {
    try {
      const invoice = await OutgoingInvoice.findById(id);
      if (!invoice) throw new NotFoundError('Счёт не найден');

      invoice.status = 'invoiced';
      invoice.updated_at = new Date();
      await invoice.save();

      await writeAudit(user, 'update', 'outgoing', id, 'created → invoiced');

      return invoice;
    } catch (error) {
      if (error instanceof NotFoundError) throw error;
      throw new errorWinston(error, { context: 'OutgoingService.setInvoiced', id, user });
    }
  }

  static async remove(id: string, user: string) {
    try {
      const invoice = await OutgoingInvoice.findByIdAndDelete(id);
      if (!invoice) throw new NotFoundError('Счёт не найден');

      await writeAudit(user, 'delete', 'outgoing', id);

      return invoice;
    } catch (error) {
      if (error instanceof NotFoundError) throw error;
      throw new errorWinston(error, { context: 'OutgoingService.remove', id, user });
    }
  }
}