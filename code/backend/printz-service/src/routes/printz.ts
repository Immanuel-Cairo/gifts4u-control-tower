import {Router} from 'express';
import {z} from 'zod';
import {printZService} from '../services/index.js';
import {asyncHandler} from '../middleware/errorHandling.js';

export const printzRouter = Router();

const createPrintJobSchema = z.object({
    orderId: z.string().trim().min(1),
    itemId: z.string().trim().min(1),
    sku: z.string().trim().min(1),
    designUrl: z.string().trim().url(),
});

printzRouter.get('/', asyncHandler(async (_req, res) => {
    const printJobs = await printZService.getPrintJobs();
    res.json({data: printJobs, meta: {count: printJobs.length}});
}));

/** Printverzoek vanuit de webshop: één orderregel = één printopdracht. */
printzRouter.post('/', asyncHandler(async (req, res) => {
    const input = createPrintJobSchema.parse(req.body);
    const printJob = await printZService.createPrintJob(input);
    res.status(201).json({data: printJob});
}));
