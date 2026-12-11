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

app.use(errorHandler);

app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
    console.log(`Environment: ${NODE_ENV}`);
});
