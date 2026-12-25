import { Requisite } from '@/models/Requisite';
import { FileDoc } from '@/models/File';
import { writeAudit } from '@/lib/audit';
import { errorWinston, NotFoundError } from '@/lib/errors';

export class RequisiteService {
  static async getList() {
    try {
      const items = await Requisite.find().sort({ uploaded_at: -1 }).populate('file').lean();
      return items;
    } catch (error) {
      throw new errorWinston(error, { context: 'RequisiteService.getList' });
    }
  }

  /** file уже сохранён FileService.saveOne(..., 'requisite') — тут только ссылка. */
  static async create(fileId: string, user: string) {
    try {
      const doc = await Requisite.create({
        file: fileId,
        uploaded_at: new Date(),
        uploaded_by: user,
      });

      await writeAudit(user, 'create', 'requisite', String(doc._id));

      return doc;
    } catch (error) {
      throw new errorWinston(error, { context: 'RequisiteService.create', user });
    }
  }

  static async remove(id: string, user: string) {
    try {
      const doc = await Requisite.findByIdAndDelete(id);
      if (!doc) throw new NotFoundError('Реквизит не найден');

      // Сам файл удаляем следом за ссылкой
      await FileDoc.findByIdAndDelete(doc.file);

      await writeAudit(user, 'delete', 'requisite', id);

      return doc;
    } catch (error) {
      if (error instanceof NotFoundError) throw error;
      throw new errorWinston(error, { context: 'RequisiteService.remove', id, user });
    }
  }
}