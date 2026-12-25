import { AuditLog } from '@/models/AuditLog';

type AuditAction = 'create' | 'update' | 'delete' | 'pay' | 'comment' | 'upload';
type AuditEntity = 'outgoing' | 'incoming' | 'requisite' | 'comment';

export async function writeAudit(
  who: string,
  action: AuditAction,
  entity: AuditEntity,
  entity_id: string,
  meta = ''
): Promise<void> {
  try {
    await AuditLog.create({
      who,
      action,
      entity,
      entity_id,
      meta,
      created_at: new Date(),
    });
  } catch {
    // Аудит не должен ронять основной процесс
    console.error('[audit] Не удалось записать аудит', { who, action, entity });
  }
}