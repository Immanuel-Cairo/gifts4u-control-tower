// Load .env before the route modules are evaluated: they read CAR_SERVICE_URL/AUTH_SERVICE_URL at import time
import 'dotenv/config';
import express from 'express';
import {dhlProxy} from './routes/dhl.js';
import cors from 'cors';
import {printzProxy, PRINTZ_PATHS} from './routes/printz.js';
import {warehouseProxy, WAREHOUSE_PATHS} from './routes/warehouse.js';
import {authProxy, AUTH_PATHS} from './routes/auth.js';
import {errorHandler} from './middleware/errorHandling.js';

const PORT = process.env.PORT || 3000;
const NODE_ENV = process.env.NODE_ENV || 'development';

const app = express();

app.use(express.json());
app.use(cors());

app.get('/health', (_req, res) => {
    res.json({
        status: 'ok',
        service: 'api-gateway-service',
        environment: NODE_ENV,
        upstreams: {
            printzService: process.env.PRINTZ_SERVICE_URL || 'http://localhost:4000',
            warehouseService: process.env.WAREHOUSE_SERVICE_URL || 'http://localhost:4004',
            authService: process.env.AUTH_SERVICE_URL || 'http://localhost:4001',
        },
    });
});

app.use(authProxy);
app.use(printzProxy);
app.use(warehouseProxy);
app.use(dhlProxy);

app.use((_req, res) => {
    res.status(404).json({error: 'Not found'});
});

app.use(errorHandler);

app.listen(PORT, () => {
    const printzServiceUrl = process.env.PRINTZ_SERVICE_URL || 'http://localhost:4000';
    const warehouseServiceUrl = process.env.WAREHOUSE_SERVICE_URL || 'http://localhost:4004';
    const authUrl = process.env.AUTH_SERVICE_URL || 'http://localhost:4001';
    console.log(`API gateway running at http://localhost:${PORT}`);
    console.log(`Environment: ${NODE_ENV}`);
    AUTH_PATHS.forEach((path) => console.log(`→ ${path.padEnd(14)} → ${authUrl} (public)`));
    PRINTZ_PATHS.forEach((path) => console.log(`→ ${path.padEnd(14)} → ${printzServiceUrl} (public)`));
    WAREHOUSE_PATHS.forEach((path) => console.log(`→ ${path.padEnd(14)} → ${warehouseServiceUrl} (public)`));
});
