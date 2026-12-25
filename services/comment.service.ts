import { Comment } from '@/models/Comment';
import { writeAudit } from '@/lib/audit';
import { errorWinston } from '@/lib/errors';

export class CommentService {
  static async getList(invoice_type: 'outgoing' | 'incoming', invoice_id: string) {
    try {
      const items = await Comment.find({ invoice_type, invoice_id })
        .sort({ created_at: 1 })
        .lean();
      return items;
    } catch (error) {
      throw new errorWinston(error, { context: 'CommentService.getList', invoice_id });
    }
  }

  static async create(data: { invoice_id: string; invoice_type: 'outgoing' | 'incoming'; text: string }, user: string) {
    try {
      const comment = await Comment.create({
        invoice_id: data.invoice_id,
        invoice_type: data.invoice_type,
        author: user,
        text: data.text,
        created_at: new Date(),
      });

      await writeAudit(user, 'comment', 'comment', String(comment._id), `${data.invoice_type}/${data.invoice_id}`);

      return comment;
    } catch (error) {
      throw new errorWinston(error, { context: 'CommentService.create', user });
    }
  }
}