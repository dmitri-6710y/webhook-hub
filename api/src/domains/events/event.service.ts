import { randomUUID, createHash } from "crypto";
import { DeliveryStatus, Event } from "./event.entity";
import { IEventRepository } from "./event.repository.interface";

export class EventService {
  constructor(private eventRepository: IEventRepository) { }

  async createEvent(
    sourceId: string,
    headers: {
      'content-type'?: string;
      'user-agent'?: string;
      'x-webhook-secret'?: string;
    },
    body: Record<string, unknown>|unknown[]
  ): Promise<Event> {
    const event: Event = {
      id: randomUUID(),
      sourceId: sourceId,
      headers: headers,
      body: body,
      receivedAt: new Date().toISOString(),
      delivery: {
        status: "pending",
        attempts: [],
        lastError: null,
      }
    }
    await this.eventRepository.save(event);
    return event;
  }

  async getEventById(id: string): Promise<Event | undefined> {
    return await this.eventRepository.findById(id);
  }

  async listEvents(filters: {
    sourceId?: string;
    status?: string;
    page?: number;
    limit?: number;
  }): Promise<{
    items: Event[];
    page: number;
    limit: number;
    total: number;
  }> {
    let deliveryStatus = filters.status;
    if (deliveryStatus === 'received') {
      deliveryStatus = 'pending';
    }
    const repositoryFilters: { sourceId?: string; status?: string; page?: number; limit?: number } = {};
    if (filters.sourceId !== undefined) repositoryFilters.sourceId = filters.sourceId;
    if (deliveryStatus !== undefined) repositoryFilters.status = deliveryStatus;
    if (filters.page !== undefined) repositoryFilters.page = filters.page;
    if (filters.limit !== undefined) repositoryFilters.limit = filters.limit;

    return this.eventRepository.findAll(repositoryFilters);
  }

  async updateDeliveryStatus(
    eventId: string,
    updater: (delivery: DeliveryStatus) => DeliveryStatus
  ): Promise<void> {
    await this.eventRepository.update(eventId, (event) => ({
      ...event,
      delivery: updater(event.delivery),
    }));
  }

}