import {lineSchema, receiveImport, retryDispatches} from './services/HandoverService.js';
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import {warehouseRouter} from './routes/warehouse.js';
import {errorHandler} from './middleware/errorHandling.js';
import {requestLogger} from './middleware/requestLogger.js';

dotenv.config();

const PORT = process.env.PORT || 4004;
const NODE_ENV = process.env.NODE_ENV || 'development';

const app = express();

app.use(express.json());
app.use(cors());
app.use(requestLogger);

app.get('/health', (_req, res) => {
    res.json({status: 'ok', service: 'warehouse-service', environment: NODE_ENV});
});

app.use('/magazijn', warehouseRouter);

app.post('/internal/receipts', async (req, res) => {
    const token = process.env.HANDOVER_TOKEN;
    if (req.get('origin') || (token && req.get('authorization') !== 'Bearer ' + token)) {
      res.sendStatus(403);
      return;
    }
    const received = await receiveImport(lineSchema.parse(req.body));
    res.sendStatus(received ? 200 : 409);
});

async function retry() {
    await retryDispatches().catch(console.error);
    setTimeout(retry, 15000).unref();
}
void retry();

app.use(errorHandler);

app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
    console.log(`Environment: ${NODE_ENV}`);
});
