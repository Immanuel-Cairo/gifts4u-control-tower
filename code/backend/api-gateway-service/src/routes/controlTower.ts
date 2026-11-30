import { createServiceProxy } from './serviceProxy.js';

export const CONTROL_TOWER_PATHS = ['/control-tower'];

const target = process.env.CONTROL_TOWER_SERVICE_URL || 'http://localhost:4004';

export const controlTowerProxy = createServiceProxy(CONTROL_TOWER_PATHS, target, 'control-tower-service');
