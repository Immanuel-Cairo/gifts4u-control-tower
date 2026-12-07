import {Router} from 'express';
import {warehouseService} from '../services/index.js';
import { asyncHandler } from '../middleware/errorHandling.js';

export const warehouseRouter = Router();

warehouseRouter.get('/', asyncHandler(async (_req, res) => {
    const blankProducts = await warehouseService.getAllBlankProducts();
    res.json({data: blankProducts, meta: {count: blankProducts.length}});
}));
