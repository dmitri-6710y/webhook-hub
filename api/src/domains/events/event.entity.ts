export type DeliveryAttempt = {
  at: string;
  statusCode: number | null;
  error: string | null;
}

export type DeliveryStatus = {
  status: 'pending' | 'delivered' | 'failed';
  attempts: DeliveryAttempt[];
  lastError: string | null;
}

export type Event = {
  id: string;
  sourceId: string;
  headers: {
    'content-type'?: string;
    'user-agent'?: string;
    'x-webhook-secret'?: string;
  };
  body: Record<string, unknown>|unknown[];
  receivedAt: string;
  delivery: DeliveryStatus;
}
