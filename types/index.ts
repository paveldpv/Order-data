export type Role = 'admin' | 'buch';

export interface Position {
  name: string;
  quantity: string;
  price: string;
}

export interface OutgoingInvoiceDTO {
  _id: string;
  recipient: string;
  positions: Position[];
  total: number;
  files: FileDTO[];
  status: 'created' | 'invoiced' | 'paid';
  created_at: string;
  paid_at: string | null;
  created_by: string;
  updated_at: string;
}

export interface IncomingInvoiceDTO {
  _id: string;
  description: string;
  amount: number | null;
  files: FileDTO[];
  payment_files: FileDTO[];
  status: 'new' | 'paid';
  created_at: string;
  paid_at: string | null;
  created_by: string;
  updated_at: string;
}

export interface FileDTO {
  _id: string;
  original_name: string;
  mime_type: string;
  size: number;
  type: 'invoice' | 'payment' | 'requisite';
  uploaded_at: string;
}

export interface CommentDTO {
  _id: string;
  invoice_id: string;
  invoice_type: 'outgoing' | 'incoming';
  author: string;
  text: string;
  created_at: string;
}

export interface RequisiteDTO {
  _id: string;
  file: FileDTO;
  uploaded_at: string;
  uploaded_by: string;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  per_page: number;
  total_pages: number;
}

export const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 МБ
export const MAX_INVOICE_FILES = 10;
export const MAX_PAYMENT_FILES = 2;
export const ALLOWED_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'application/pdf',
];
export const PER_PAGE = 20;