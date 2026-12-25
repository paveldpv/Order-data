import mongoose, { Schema, Model } from 'mongoose';

export interface IComment {
  _id: string;
  invoice_id: string;
  invoice_type: 'outgoing' | 'incoming';
  author: string; // 'admin' | 'buch'
  text: string;
  created_at: Date;
}

const CommentSchema = new Schema<IComment>(
  {
    invoice_id: { type: Schema.Types.ObjectId, required: true } as any,
    invoice_type: { type: String, enum: ['outgoing', 'incoming'], required: true },
    author: { type: String, required: true },
    text: { type: String, required: true },
    created_at: { type: Date, default: Date.now },
  },
  { collection: 'comments', timestamps: false }
);

CommentSchema.index({ invoice_type: 1, invoice_id: 1, created_at: 1 });

export const Comment: Model<IComment> =
  mongoose.models.Comment || mongoose.model<IComment>('Comment', CommentSchema);