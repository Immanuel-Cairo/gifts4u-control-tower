import 'dotenv/config';
import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { asyncHandler } from '../middleware/errorHandling.js';
import { acceptOrder } from '../services/acceptOrder.js';
import { WebshopService } from '../services/WebshopService.js';
import { parseOrderRequest } from '../validation.js';

export const webshopRouter = Router();

const controlTowerUrl = process.env.CONTROL_TOWER_URL || 'http://localhost:4004';
const serviceKey = process.env.CONTROL_TOWER_SERVICE_KEY || 'local-demo-service-key-change-me-1234567890';
const orderService = new WebshopService({
    findMany: () => prisma.order.findMany({orderBy: {receivedAt: 'desc'}}),
});

webshopRouter.get('/orders', asyncHandler(async (_req, res) => {
    const orders = await orderService.getAllOrders();
    res.json({data: orders, meta: {count: orders.length}});
}));

webshopRouter.post('/orders', asyncHandler(async (req, res) => {
    const input = parseOrderRequest(req.body);
    const result = await acceptOrder(input, {
        orders: {
            create: async (order) => {
                await prisma.order.create({
                    data: {
                        id: order.id,
                        orderNumber: order.orderNumber,
                        customerType: order.customerType,
                        sku: order.sku,
                        quantity: order.quantity,
                        promisedDeliveryDate: new Date(`${order.promisedDeliveryDate}T00:00:00Z`),
                        statusHistory: {
                            create: {
                                id: randomUUID(),
                                status: 'RECEIVED',
                                changedAt: new Date(),
                                changedById: 'webshop-systeem',
                            },
                        },
                    },
                });
            },
        },
        events: {
            publish: async (event) => {
                const response = await fetch(`${controlTowerUrl}/control-tower/events`, {
                    method: 'POST',
                    headers: {
                        'content-type': 'application/json',
                        'x-service-key': serviceKey,
                    },
                    body: JSON.stringify(event),
                });
                if (!response.ok) {
                    throw new Error(`Control Tower returned ${response.status}`);
                }
            },
        },
    });
    res.status(201).json(result);
}));
