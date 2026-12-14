import type { PageServerLoad } from './$types';
import type { PrintJobDTO } from '#lib/DTO/printJobsDTO.ts';
import type { Transport } from '#lib/DTO/transportDTO.ts';
import { api } from '#lib/server/api.ts';
import { getTransports } from '#lib/server/transports.ts';

type Job = Pick<PrintJobDTO, 'orderId' | 'itemId' | 'sku' | 'status' | 'statusHistory'>;
type Line = Pick<Job, 'orderId' | 'itemId' | 'sku'> & {
	job?: Job;
	PRINTZ?: Transport;
	CUSTOMER?: Transport;
};
const key = (line: Line) => JSON.stringify([line.orderId, line.itemId]);

async function getJobs(fetch: typeof globalThis.fetch): Promise<Job[] | null> {
	try {
		const response = await api(fetch, '/printz', { signal: AbortSignal.timeout(6000) });
		if (!response.ok) return null;
		const { data }: { data: PrintJobDTO[] } = await response.json();
		return data.map(({ orderId, itemId, sku, status, statusHistory }) => ({
			orderId,
			itemId,
			sku,
			status,
			statusHistory
		}));
	} catch {
		return null;
	}
}

export const load: PageServerLoad = async ({ fetch, setHeaders }) => {
	setHeaders({ 'cache-control': 'private, no-store' });
	const [jobs, { shipments, warning }] = await Promise.all([getJobs(fetch), getTransports(fetch)]);
	const lines = new Map<string, Line>();
	for (const job of jobs ?? []) {
		const { orderId, itemId, sku } = job;
		lines.set(key(job), { orderId, itemId, sku, job });
	}
	const imports: Transport[] = [];
	for (const row of shipments) {
		if (row.leg === 'IMPORT') {
			imports.push(row);
			continue;
		}
		const { orderId, itemId, sku } = row;
		const line: Line = lines.get(key(row)) ?? { orderId, itemId, sku };
		line[row.leg] = row;
		lines.set(key(row), line);
	}
	return {
		lines: [...lines.values()],
		imports,
		warning: [warning, jobs === null ? 'Printz-status niet beschikbaar.' : '']
			.filter(Boolean)
			.join(' ')
	};
};
