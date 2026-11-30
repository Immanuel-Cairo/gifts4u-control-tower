import { createServiceProxy } from './serviceProxy.js';

export const PRINTZ_PATHS = ['/printz'];

const target = process.env.PRINTZ_SERVICE_URL || 'http://localhost:4000';

export const printzProxy = createServiceProxy(PRINTZ_PATHS, target, 'printz-service');
