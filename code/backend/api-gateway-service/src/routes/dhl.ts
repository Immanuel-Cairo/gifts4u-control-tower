import { createServiceProxy } from './serviceProxy.js';

export const DHL_PATHS = ['/dhl'];

const target = process.env.DHL_SERVICE_URL || 'http://localhost:4003';

export const dhlProxy = createServiceProxy(DHL_PATHS, target, 'dhl-service');
