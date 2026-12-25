import mongoose, { Schema, Model } from 'mongoose';

export interface IIncomingInvoice {
  _id: string;
  description: string; // может быть ''
  amount: number | null;
  files: string[]; // до 10
  payment_files: string[]; // до 2
  status: 'new' | 'paid';
  created_at: Date;
  paid_at: Date | null;
  created_by: string;
  updated_at: Date;
}

const IncomingInvoiceSchema = new Schema<IIncomingInvoice>(
  {
    description: { type: String, default: '' },
    amount: { type: Number, default: null },
    files: [{ type: Schema.Types.ObjectId, ref: 'FileDoc' }],
    payment_files: [{ type: Schema.Types.ObjectId, ref: 'FileDoc' }],
    status: { type: String, enum: ['new', 'paid'], default: 'new' },
    created_at: { type: Date, default: Date.now },
    paid_at: { type: Date, default: null },
    created_by: { type: String, required: true },
    updated_at: { type: Date, default: Date.now },
  },
  { collection: 'incoming_invoices', timestamps: false }
);

IncomingInvoiceSchema.index({ description: 'text' });
IncomingInvoiceSchema.index({ status: 1, created_at: -1 });

export const IncomingInvoice: Model<IIncomingInvoice> =
  mongoose.models.IncomingInvoice ||
  mongoose.model<IIncomingInvoice>('IncomingInvoice', IncomingInvoiceSchema);