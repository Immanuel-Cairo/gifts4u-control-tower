export type PrintJobStatus = 'RECEIVED' | 'PRINTING' | 'QUALITY_CHECK' | 'READY_TO_SHIP' | 'FAILED';

export interface PrintJobDTO {
	id: string;
	orderId: string;
	itemId: string;
	sku: string;
	designUrl: string;
	status: PrintJobStatus;
	receivedAt: string;
	printingStartedAt: string | null;
	readyAt: string | null;
	createdAt: string;
	updatedAt: string;

	statusHistory: PrintJobStatusHistoryDTO[];
}

export interface PrintJobStatusHistoryDTO {
	id: string;
	status: PrintJobStatus;
	changedAt: string;
	changedById: string;
	description: string | null;
}

// Vorm van het antwoord van GET /printz.
export interface PrintJobsResponseDTO {
	data: PrintJobDTO[];
	meta: { count: number };
}
