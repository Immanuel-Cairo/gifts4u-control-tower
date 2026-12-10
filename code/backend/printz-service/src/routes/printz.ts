import {Router} from 'express';
import {printZService} from '../services/index.js';
import {asyncHandler} from '../middleware/errorHandling.js';
import {createPrintJobSchema} from "../validation/schemas.js";

export const printzRouter = Router();

printzRouter.get('/', asyncHandler(async (_req, res) => {
    const printJobs = await printZService.getPrintJobs();
    res.json({data: printJobs, meta: {count: printJobs.length}});
}));


printzRouter.post('/', asyncHandler(async (req, res) => {
    const data = createPrintJobSchema.parse(req.body);
    const auction = await printZService.create(data);
    res.status(201).json({data: auction});
}));