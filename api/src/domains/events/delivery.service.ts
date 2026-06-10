import { ISourceRepository } from "../sources/source.repository.interface";
import { IEventRepository } from "./event.repository.interface";
import { Event } from "./event.entity";
import { Source } from "../sources/source.entity";
import { createHmac } from "node:crypto";

export class DeliveryService {
  constructor(
    private eventRepository: IEventRepository,
    private sourceRepository: ISourceRepository,
  ) { }

  async startDelivery(eventId: string): Promise<void> {
    const event = await this.eventRepository.findById(eventId);
    if (!event) return;
    const source = await this.sourceRepository.findById(event.sourceId);
    if (!source) return;

    if (event.delivery.status === 'delivered') return;

    await this.attemptDelivery(event, source.subscriberUrl, 0, source.secret);
  }

  private async attemptDelivery(
    event: Event,
    subscriberUrl: string,
    attemptNumber: number,
    sourceSecret?: string | null
  ): Promise<void> {
    const maxAttempts = 3;
    const delays = [1000, 3000, 9000];

    const payload = {
      eventId: event.id,
      sourceId: event.sourceId,
      payload: event.body,
      receivedAt: event.receivedAt,
    };

    const bodyString = JSON.stringify(payload);

    const signingSecret = sourceSecret || process.env.WEBHOOK_SIGNATURE_SECRET;
    let signature: string | undefined;
    if (signingSecret) {
      const hmac = createHmac('sha256', signingSecret);
      hmac.update(bodyString);
      signature = hmac.digest('hex');
    }

    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (signature) headers['X-Signature'] = signature;


    let statusCode: number | null = null;
    let errorMsg: string | null = null;
    let ok = false;

    try {
      const response = await fetch(subscriberUrl, {
        method: 'POST',
        headers: headers,
        body: bodyString,
      });
      statusCode = response.status;
      ok = response.ok;
      if (!ok) {
        errorMsg = `HTTP ${response.status}`;
      }
    } catch (err: any) {
      errorMsg = err.message;
    }

    const attempt = {
      at: new Date().toISOString(),
      statusCode: statusCode,
      error: errorMsg,
    };

    await this.eventRepository.update(event.id, (event) => {
      const newAttempts = [...event.delivery.attempts, attempt];
      let newStatus = event.delivery.status;
      let newLastError = event.delivery.lastError;

      if (ok) {
        newStatus = 'delivered';
        newLastError = null;
      } else {
        if (attemptNumber + 1 >= maxAttempts) {
          newStatus = 'failed';
          newLastError = errorMsg;
        } else {
          newStatus = 'pending';
          newLastError = errorMsg;
        }
      }

      return {
        ...event,
        delivery: {
          ...event.delivery,
          status: newStatus,
          attempts: newAttempts,
          lastError: newLastError,
        },
      };
    });

    if (!ok && attemptNumber + 1 < maxAttempts) {
      setTimeout(() => {
        this.eventRepository.findById(event.id).then(updatedEvent => {
          if (updatedEvent) {
            this.attemptDelivery(updatedEvent, subscriberUrl, attemptNumber + 1);
          }
        });
      }, delays[attemptNumber]);
    }
  }

  async retryDelivery(eventId: string): Promise<void> {
    await this.eventRepository.update(eventId, event => ({
      ...event,
      delivery: {
        status: 'pending',
        attempts: [...event.delivery.attempts],
        lastError: null,
      },
    }));
    await this.startDelivery(eventId);
  }
}