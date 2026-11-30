import { z } from 'zod';

export class HttpError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

export const orderRequestSchema = z
  .object({
    customerType: z.enum(['B2B', 'B2C']),
    lines: z
      .array(z.object({ sku: z.string().min(1).max(64), quantity: z.number().int().positive().max(1_000_000) }))
      .min(1)
      .max(100),
    designVersion: z.string().min(1).max(100),
    promisedDeliveryDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  })
  .strict();

export type OrderRequest = z.infer<typeof orderRequestSchema>;

export function parseOrderRequest(input: unknown): OrderRequest {
  const result = orderRequestSchema.safeParse(input);
  if (!result.success) {
    throw new HttpError(422, 'VALIDATION', `Ongeldige order: ${result.error.issues[0]?.message ?? 'controleer de velden'}.`);
  }
  return result.data;
}
