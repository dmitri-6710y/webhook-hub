import { Event } from './event.entity';

export interface IEventRepository {
  save(event: Event): Promise<void>;
  findById(id: string): Promise<Event|undefined>;
  findAll(filters?: {
    sourceId?: string;
    status?: string;
    page?: number,
    limit?: number
  }): Promise<{
    items: Event[];
    page: number;
    limit: number;
    total: number;
  }>;
  update(id: string, updater: (event: Event) => Event): Promise<void>;
}