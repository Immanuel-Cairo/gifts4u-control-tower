import {z} from 'zod';
import {prisma} from '../lib/prisma.js';

export const lineSchema = z.object({
    orderId: z.string().trim().min(1),
    itemId: z.string().trim().min(1),
    sku: z.string().trim().min(1),
    quantity: z.number().int().positive(),
});
type Line = z.infer<typeof lineSchema>;

async function send(line: Line) {
    const dhl = process.env.DHL_SERVICE_URL || 'http://localhost:4003';
    const {orderId, itemId, sku, quantity} = line;
    const response = await fetch(dhl + '/internal/transports', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(process.env.HANDOVER_TOKEN ? { Authorization: 'Bearer ' + process.env.HANDOVER_TOKEN } : {}),
        },
        body: JSON.stringify({orderId, itemId, sku, quantity, leg: 'PRINTZ'}),
        signal: AbortSignal.timeout(3000),
    }).catch(() => null);
    if (!response?.ok) return false;
    await prisma.dispatch.update({where: {itemId}, data: {sent: true}});
    return true;
}

export async function dispatch(line: Line) {
    const row = await prisma.$transaction(async tx => {
        const existing = await tx.dispatch.findUnique({where: {itemId: line.itemId}});
        if (existing) return existing;
        const stock = await tx.blankProduct.updateMany({
            where: {sku: line.sku, status: 'AVAILABLE', stockQuantity: {gte: line.quantity}},
            data: {stockQuantity: {decrement: line.quantity}},
        });
        if (!stock.count) return null;
        return tx.dispatch.create({data: line});
    });
    if (!row || row.orderId !== line.orderId || row.sku !== line.sku || row.quantity !== line.quantity) {
        return null;
    }
    return {itemId: row.itemId, sent: row.sent || await send(row)};
}

export async function retryDispatches() {
    const rows = await prisma.dispatch.findMany({where: {sent: false}});
    for (const row of rows) await send(row);
}

export async function receiveImport({itemId, sku, quantity}: Line) {
    return prisma.$transaction(async tx => {
        const existing = await tx.importReceipt.findUnique({where: {itemId}});
        if (existing) return existing.sku === sku && existing.quantity === quantity;
        const stock = await tx.blankProduct.updateMany({
            where: {sku, status: {not: 'DISCONTINUED'}},
            data: {stockQuantity: {increment: quantity}, status: 'AVAILABLE'},
        });
        if (!stock.count) return false;
        await tx.importReceipt.create({data: {itemId, sku, quantity}});
        return true;
    });
}
