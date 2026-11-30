import {Router} from 'express';
import {printZService} from '../services/index.js';
import {asyncHandler} from '../middleware/errorHandling.js';

export const printzRouter = Router();

printzRouter.get('/', asyncHandler(async (_req, res) => {
    const jobs = await printZService.getAllOrders();
    res.json({data: jobs, meta: {count: jobs.length}});
}));

printzRouter.get('/health', asyncHandler(async (_req, res) => {
    res.json({status: 'ok', service: 'printz-service', jobs: (await printZService.getAllOrders()).length});
}));
