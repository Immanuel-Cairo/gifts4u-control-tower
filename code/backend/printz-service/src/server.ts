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

app.use(errorHandler);

app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
    console.log(`Environment: ${NODE_ENV}`);
});
