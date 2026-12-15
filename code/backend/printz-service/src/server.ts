import {prisma} from './lib/prisma.js';
import {printZService} from './services/index.js';
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import {printzRouter} from './routes/printz.js';
import {errorHandler} from './middleware/errorHandling.js';
import {requestLogger} from './middleware/requestLogger.js';

dotenv.config();

const PORT = process.env.PORT || 4000;
const NODE_ENV = process.env.NODE_ENV || 'development';

const app = express();

app.use(express.json());
// Voor het statusformulier op de overzichtspagina (application/x-www-form-urlencoded).
app.use(express.urlencoded({extended: false}));
app.use(cors());
app.use(requestLogger);

app.get('/health', (_req, res) => {
    res.json({status: 'ok', service: 'printz-service', environment: NODE_ENV});
});

app.use('/printz', printzRouter);

app.post('/internal/receipts', async (req, res) => {
    const token = process.env.HANDOVER_TOKEN;
    if (req.get('origin') || (token && req.get('authorization') !== 'Bearer ' + token)) {
      res.sendStatus(403);
      return;
    }
    const {orderId, itemId, sku} = req.body ?? {};
    if (typeof itemId !== 'string') {
        res.sendStatus(400);
        return;
    }
    const design = await prisma.pendingDesign.findUnique({where: {itemId}});
    if (!design || design.orderId !== orderId || design.sku !== sku) {
        // Bestaande opdrachten van vóór de migratie waren al in productie.
        const existing = await prisma.printJob.findUnique({where: {itemId}});
        res.sendStatus(existing && existing.orderId === orderId && existing.sku === sku ? 200 : 409);
        return;
    }
    await printZService.createPrintJob(design);
    res.sendStatus(200);
});

app.use(errorHandler);

app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
    console.log(`Environment: ${NODE_ENV}`);
});
