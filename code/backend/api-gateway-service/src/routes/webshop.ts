import { createServiceProxy } from './serviceProxy.js';

export const WEBSHOP_PATHS = ['/webshop'];

const target = process.env.WEBSHOP_SERVICE_URL || 'http://localhost:4002';

export const webshopProxy = createServiceProxy(WEBSHOP_PATHS, target, 'webshop-service');
