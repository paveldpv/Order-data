import { IncomingInvoice } from '@/models/IncomingInvoice';
import { FileDoc } from '@/models/File';  // нужно для populate('files'/'payment_files')
import { writeAudit } from '@/lib/audit';
import { errorWinston, NotFoundError } from '@/lib/errors';
import { PER_PAGE } from '@/types';

export interface IncomingListParams {
  page?: number;
  per_page?: number;
  q?: string;
  status?: string;
  date_from?: string;
  date_to?: string;
  user: string;
}

/** Фильтр поиска входящих: regex по description. */
export function buildIncomingFilter(params: IncomingListParams): Record<string, unknown> {
  const filter: Record<string, unknown> = {};

  if (params.status && ['new', 'paid'].includes(params.status)) {
    filter.status = params.status;
  }

  if (params.date_from || params.date_to) {
    const range: Record<string, Date> = {};
    if (params.date_from) range.$gte = new Date(params.date_from);
    if (params.date_to) range.$lte = new Date(params.date_to + 'T23:59:59.999Z');
    filter.created_at = range;
  }

  if (params.q && params.q.trim()) {
    const safe = params.q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.description = { $regex: safe, $options: 'i' };
  }

  return filter;
}

export class IncomingService {
  static async getList(params: IncomingListParams) {
    try {
      const page = params.page ?? 1;
      const per_page = params.per_page ?? PER_PAGE;
      const filter = buildIncomingFilter(params);

      const total = await IncomingInvoice.countDocuments(filter);
      const items = await IncomingInvoice.find(filter)
        .sort({ created_at: -1 })
        .skip((page - 1) * per_page)
        .limit(per_page)
        .lean();

      return { items, total, page, per_page, total_pages: Math.ceil(total / per_page) };
    } catch (error) {
      throw new errorWinston(error, { context: 'IncomingService.getList', ...params });
    }
  }

  static async create(data: { description?: string; amount?: number | null }, user: string) {
    try {
      const invoice = await IncomingInvoice.create({
        description: data.description ?? '',
        amount: data.amount ?? null,
        files: [],
        payment_files: [],
        status: 'new',
        created_by: user,
        created_at: new Date(),
        updated_at: new Date(),
      });

      await writeAudit(user, 'create', 'incoming', String(invoice._id));

      return invoice;
    } catch (error) {
      throw new errorWinston(error, { context: 'IncomingService.create', user });
    }
  }

  static async getById(id: string) {
    try {
      const invoice = await IncomingInvoice.findById(id)
        .populate('files')
        .populate('payment_files')
        .lean();
      if (!invoice) throw new NotFoundError('Счёт не найден');
      return invoice;
    } catch (error) {
      if (error instanceof NotFoundError) throw error;
      throw new errorWinston(error, { context: 'IncomingService.getById', id });
    }
  }

  static async update(id: string, data: Partial<{ description: string; amount: number | null }>, user: string) {
    try {
      const invoice = await IncomingInvoice.findById(id);
      if (!invoice) throw new NotFoundError('Счёт не найден');

      if (data.description !== undefined) invoice.description = data.description;
      if (data.amount !== undefined) invoice.amount = data.amount;

      invoice.updated_at = new Date();
      await invoice.save();

      await writeAudit(user, 'update', 'incoming', id);

      return invoice;
    } catch (error) {
      if (error instanceof NotFoundError) throw error;
      throw new errorWinston(error, { context: 'IncomingService.update', id, user });
    }
  }

  static async markPaid(id: string, user: string) {
    try {
      const invoice = await IncomingInvoice.findById(id);
      if (!invoice) throw new NotFoundError('Счёт не найден');

      invoice.status = 'paid';
      invoice.paid_at = new Date();
      invoice.updated_at = new Date();
      await invoice.save();

      await writeAudit(user, 'pay', 'incoming', id, 'new → paid');

      return invoice;
    } catch (error) {
      if (error instanceof NotFoundError) throw error;
      throw new errorWinston(error, { context: 'IncomingService.markPaid', id, user });
    }
  }

  static async remove(id: string, user: string) {
    try {
      const invoice = await IncomingInvoice.findByIdAndDelete(id);
      if (!invoice) throw new NotFoundError('Счёт не найден');

      await writeAudit(user, 'delete', 'incoming', id);

      return invoice;
    } catch (error) {
      if (error instanceof NotFoundError) throw error;
      throw new errorWinston(error, { context: 'IncomingService.remove', id, user });
    }
  }
}