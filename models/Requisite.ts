import mongoose, { Schema, Model } from 'mongoose';

export interface IRequisite {
  _id: string;
  file: string; // ObjectId -> File
  uploaded_at: Date;
  uploaded_by: string;
}

const RequisiteSchema = new Schema<IRequisite>(
  {
    file: { type: Schema.Types.ObjectId, ref: 'FileDoc', required: true } as any,
    uploaded_at: { type: Date, default: Date.now },
    uploaded_by: { type: String, required: true },
  },
  { collection: 'requisites', timestamps: false }
);

export const Requisite: Model<IRequisite> =
  mongoose.models.Requisite || mongoose.model<IRequisite>('Requisite', RequisiteSchema);