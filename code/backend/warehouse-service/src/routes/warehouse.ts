import {dispatch, lineSchema} from '../services/HandoverService.js';
import {Router} from 'express';
import {warehouseService} from '../services/index.js';
import { asyncHandler } from '../middleware/errorHandling.js';

export const warehouseRouter = Router();

warehouseRouter.get('/', asyncHandler(async (_req, res) => {
    const blankProducts = await warehouseService.getAllBlankProducts();
    res.json({data: blankProducts, meta: {count: blankProducts.length}});
}));

/**
 * Voorraadcheck voor de webshop: /magazijn/stock/:sku
 * SKU's bevatten spaties, dus de client moet ze URL-encoden.
 */
warehouseRouter.get('/stock/:sku', asyncHandler(async (req, res) => {
    const sku = req.params.sku;
    const stock = await warehouseService.getStockBySku(sku);

    if (!stock) {
        res.status(404).json({
            error: {code: 'UNKNOWN_SKU', message: `Onbekende SKU: ${sku}`},
        });
        return;
    }

    res.json({data: stock});
}));

warehouseRouter.post('/dispatch', asyncHandler(async (req, res) => {
    const data = await dispatch(lineSchema.parse(req.body));
    if (!data) {
        res.status(409).json({error: {message: 'Voorraad of orderregel is gewijzigd.'}});
        return;
    }
    res.status(data.sent ? 201 : 202).json({data});
}));
