import {z} from 'zod';

export const createPrintJobSchema = z.object({
    orderId: z.string().min(1, 'orderId is verplicht'),
    itemId: z.string().min(1, 'itemId is verplicht'),
    sku: z.string().min(1, 'sku is verplicht'),
    designUrl: z.string().url('designUrl moet een geldige URL zijn'),
});

export type CreatePrintJobInput = z.infer<typeof createPrintJobSchema>;
