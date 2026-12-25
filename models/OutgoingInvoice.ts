import mongoose, { Schema, Model } from 'mongoose';

export interface IPosition {
  name: string;
  quantity: string; // строкой, чтобы не терять "1.5"
  price: string;
}

export interface IOutgoingInvoice {
  _id: string;
  recipient: string;
  positions: IPosition[];
  total: number;
  files: string[]; // ObjectId -> File
  status: 'created' | 'invoiced' | 'paid';
  created_at: Date;
  paid_at: Date | null;
  created_by: string; // 'admin' | 'buch'
  updated_at: Date;
}

const PositionSchema = new Schema<IPosition>(
  {
    name: { type: String, required: true },
    quantity: { type: String, required: true },
    price: { type: String, required: true },
  },
  { _id: false }
);

const OutgoingInvoiceSchema = new Schema<IOutgoingInvoice>(
  {
    recipient: { type: String, required: true },
    positions: { type: [PositionSchema], required: true },
    total: { type: Number, required: true },
    files: [{ type: Schema.Types.ObjectId, ref: 'FileDoc' }],
    status: { type: String, enum: ['created', 'invoiced', 'paid'], default: 'created' },
    created_at: { type: Date, default: Date.now },
    paid_at: { type: Date, default: null },
    created_by: { type: String, required: true },
    updated_at: { type: Date, default: Date.now },
  },
  { collection: 'outgoing_invoices', timestamps: false }
);

OutgoingInvoiceSchema.index({ recipient: 'text' });
OutgoingInvoiceSchema.index({ status: 1, created_at: -1 });

export const OutgoingInvoice: Model<IOutgoingInvoice> =
  mongoose.models.OutgoingInvoice ||
  mongoose.model<IOutgoingInvoice>('OutgoingInvoice', OutgoingInvoiceSchema);