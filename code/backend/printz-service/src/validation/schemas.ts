import {z} from 'zod';

export const createPrintJobSchema = z.object({
    orderId: z.string().trim().min(1, 'orderId is verplicht'),
    itemId: z.string().trim().min(1, 'itemId is verplicht'),
    sku: z.string().trim().min(1, 'sku is verplicht'),
    designUrl: z.string().trim().url('designUrl moet een geldige URL zijn'),
});

export const updateStatusSchema = z.object({
    status: z.enum(['RECEIVED', 'PRINTING', 'QUALITY_CHECK', 'READY_TO_SHIP', 'FAILED'], {
        message: 'status moet een geldige printstatus zijn',
    }),

    description: z.string().trim().max(500, 'beschrijving mag maximaal 500 tekens zijn')
        .optional()
        .transform((value) => value || undefined),
});

// Filter op de overzichtspagina (?filter=...). Ontbreekt het of is het onbekend, dan 'bezig'.
export const printJobsFilterSchema = z.object({
    filter: z.enum(['bezig', 'afgerond']).catch('bezig'),
});

export type CreatePrintJobInput = z.infer<typeof createPrintJobSchema>;
export type UpdateStatusInput = z.infer<typeof updateStatusSchema>;
export type PrintJobsFilter = z.infer<typeof printJobsFilterSchema>['filter'];
