import { z } from 'zod';

export const positionSchema = z.object({
  name: z.string().min(1, 'Обязательное поле'),
  quantity: z.string().min(1, 'Обязательное поле'),
  price: z.string().min(1, 'Обязательное поле'),
});

export const createOutgoingSchema = z.object({
  recipient: z.string().min(1, 'Обязательное поле'),
  positions: z.array(positionSchema).min(1, 'Минимум одна позиция'),
});

export const updateOutgoingSchema = z.object({
  recipient: z.string().min(1).optional(),
  positions: z.array(positionSchema).min(1).optional(),
});

export const createIncomingSchema = z.object({
  description: z.string().optional(),
  amount: z.number().nullable().optional(),
});

export const updateIncomingSchema = z.object({
  description: z.string().optional(),
  amount: z.number().nullable().optional(),
});

export const commentSchema = z.object({
  invoice_id: z.string().min(1),
  invoice_type: z.enum(['outgoing', 'incoming']),
  text: z.string().min(1, 'Обязательное поле'),
});

export const searchQuerySchema = z.object({
  q: z.string().optional(),
  status: z.string().optional(),
  date_from: z.string().optional(),
  date_to: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
});

export type CreateOutgoingInput = z.infer<typeof createOutgoingSchema>;
export type UpdateOutgoingInput = z.infer<typeof updateOutgoingSchema>;
export type CreateIncomingInput = z.infer<typeof createIncomingSchema>;
export type UpdateIncomingInput = z.infer<typeof updateIncomingSchema>;
export type CommentInput = z.infer<typeof commentSchema>;