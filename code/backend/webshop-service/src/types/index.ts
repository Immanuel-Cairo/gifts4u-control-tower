export type CustomerType = 'B2B' | 'B2C';

export interface OrderLineInput {
  sku: string;
  quantity: number;
  photoName?: string;
  text?: string;
  printJobId?: string;
  lineStatus?: string;
}

export interface CreateOrderInput {
  orderNumber: string;
  expectedDeliveryDate: string;
  lines: OrderLineInput[];
}

export interface OrderLineSummary {
  id: string;
  sku: string;
  quantity: number;
  photoName: string | null;
  text: string | null;
  printJobId: string | null;
  lineStatus: string;
}

export interface OrderSummary {
  orderNumber: string;
  expectedDeliveryDate: string;
  status: string;
  receivedAt: string;
  lines: OrderLineSummary[];
}
