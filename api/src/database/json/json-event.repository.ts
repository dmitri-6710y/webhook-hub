import path from "path";
import { getEventsJsonPath, readJson, writeJson } from "../../utils/json-database-utils";
import { Event } from "../../domains/events/event.entity";
import { IEventRepository } from "../../domains/events/event.repository.interface";

export class JsonEventRepository implements IEventRepository {
  private filePath = getEventsJsonPath();

  async save(event: Event): Promise<void> {
    const events = await this.readAll();
    events.push(event);
    await writeJson(this.filePath, events);
  }

  async findById(id: string): Promise<Event | undefined> {
    const events = await this.readAll();
    return events.find(event => event.id == id);
  }

  async findAll(filters?: {
    sourceId?: string;
    status?: string;
    page?: number,
    limit?: number
  }): Promise<{
    items: Event[];
    page: number;
    limit: number;
    total: number;
  }> {
    let events = await this.readAll();

    if (filters?.sourceId) {
      events = events.filter(e => e.sourceId === filters.sourceId);
    }

    if (filters?.status) {
      let deliveryStatus = filters.status;
      if (deliveryStatus === 'received') {
        deliveryStatus = 'pending';
      }
      events = events.filter(e => e.delivery.status === deliveryStatus);
    }

    events.sort((a, b) => new Date(b.receivedAt).getTime() - new Date(a.receivedAt).getTime());

    const page = Math.max(1, filters?.page || 1);
    const limit = Math.min(100, Math.max(1, filters?.limit || 20));
    const total = events.length;
    const start = (page - 1) * limit;
    const items = events.slice(start, start + limit);

    return { items, page, limit, total };
  }

  async update(id: string, updater: (event: Event) => Event): Promise<void> {
    const events = await this.readAll();
    const index = events.findIndex(event => event.id === id);

    if (index === -1) {
      throw new Error(`Event with id ${id} not found`);
    }
    const updatedEvent = updater(events[index] as Event);
    events[index] = updatedEvent;
    await writeJson(this.filePath, events);
  }

  private async readAll(): Promise<Event[]> {
    return readJson<Event[]>(this.filePath, []);
  }
}