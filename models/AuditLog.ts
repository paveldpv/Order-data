import mongoose, { Schema, Model } from 'mongoose';

export interface IAuditLog {
  _id: string;
  who: string;
  action: 'create' | 'update' | 'delete' | 'pay' | 'comment' | 'upload';
  entity: 'outgoing' | 'incoming' | 'requisite' | 'comment';
  entity_id: string;
  meta: string;
  created_at: Date;
}

const AuditLogSchema = new Schema<IAuditLog>(
  {
    who: { type: String, required: true },
    action: {
      type: String,
      enum: ['create', 'update', 'delete', 'pay', 'comment', 'upload'],
      required: true,
    },
    entity: { type: String, enum: ['outgoing', 'incoming', 'requisite', 'comment'], required: true },
    entity_id: { type: Schema.Types.ObjectId, required: true } as any,
    meta: { type: String, default: '' },
    created_at: { type: Date, default: Date.now },
  },
  { collection: 'audit_logs', timestamps: false }
);

AuditLogSchema.index({ created_at: -1 });

export const AuditLog: Model<IAuditLog> =
  mongoose.models.AuditLog || mongoose.model<IAuditLog>('AuditLog', AuditLogSchema);