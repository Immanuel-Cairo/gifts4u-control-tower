import {Router} from 'express';
import {printZService} from '../services/index.js';
import {asyncHandler} from '../middleware/errorHandling.js';

export const printzRouter = Router();

printzRouter.get('/', asyncHandler(async (_req, res) => {
    const printJobs = await printZService.getPrintJobs();
    res.json({data: printJobs, meta: {count: printJobs.length}});
}));