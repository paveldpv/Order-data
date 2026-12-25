import mongoose, { Schema, Model } from 'mongoose';

export interface IFileDoc {
  _id: string;
  original_name: string;
  stored_name: string;
  mime_type: string;
  size: number;
  path: string;
  uploaded_by: string;
  uploaded_at: Date;
  type: 'invoice' | 'payment' | 'requisite';
}

const FileSchema = new Schema<IFileDoc>(
  {
    original_name: { type: String, required: true },
    stored_name: { type: String, required: true },
    mime_type: { type: String, required: true },
    size: { type: Number, required: true },
    path: { type: String, required: true },
    uploaded_by: { type: String, required: true },
    uploaded_at: { type: Date, default: Date.now },
    type: { type: String, enum: ['invoice', 'payment', 'requisite'], required: true },
  },
  { collection: 'files', timestamps: false }
);

export const FileDoc: Model<IFileDoc> =
  mongoose.models.FileDoc || mongoose.model<IFileDoc>('FileDoc', FileSchema);