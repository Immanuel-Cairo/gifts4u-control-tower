export interface ControlTowerOrder {
	orderId: string;
	status: string;
	source: string;
	occurredAt: string;
	receivedAt: string;
	data: {
		customerType: string;
		lines: { sku: string; quantity: number }[];
		promisedDeliveryDate: string;
	};
	eta: string | null;
}

export interface ControlTowerException {
	exceptionId: string;
	eventId: string;
	source: string;
	cause: string;
	owner: string;
	nextAction: string;
	urgency: 'low' | 'medium' | 'high';
	affectedOrderIds: string[];
	state: 'open';
	occurredAt: string;
	receivedAt: string;
}
