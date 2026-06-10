import { Request, Response } from "express";
import { EventService } from "./event.service";
import { SourceService } from "../sources/source.service";
import { createHash, timingSafeEqual } from "node:crypto";
import { DeliveryService } from "./delivery.service";
import { IdempotencyStore } from "../../database/memory/idempotency-store";

export class EventsController {
  constructor(
    private eventService: EventService,
    private sourceService: SourceService,
    private deliveryService: DeliveryService,
    private idempotencyStore: IdempotencyStore,
  ) { }

  async createEvent(req: Request, res: Response): Promise<void> {
    try {
      const source = await this.sourceService.getSourceById(req.params.sourceId as string);
      if (source === undefined) {
        res.status(404);
        return;
      }
      if (source!.hasSecret) {
        const provided = req.headers['x-webhook-secret'] as string;
        if (!provided) {
          res.status(401).json({
            error: 'Unauthorized',
            code: 'UNAUTHORIZED'
          });
          return;
        } 
        const providedHash = createHash('sha256').update(provided).digest('hex');
        const isEqual = timingSafeEqual(
          Buffer.from(providedHash, 'hex'),
          Buffer.from(source!.secret!, 'hex')
        );
        if (!isEqual) {
          res.status(401).json({
            error: 'Unauthorized',
            code: 'UNAUTHORIZED'
          });
          return;
        }
      }

      const idempotencyKey = req.headers['idempotency-key'] as string | undefined;
      if (idempotencyKey) {
          const existingEventId = this.idempotencyStore.get(idempotencyKey, source.id);
          if (existingEventId) {
              res.status(202).json({
                  eventId: existingEventId,
                  status: "already processed",
              });
              return;
          }
      }

      const headers: { 'content-type'?: string; 'user-agent'?: string; 'x-webhook-secret'?: string } = {};

      if (req.headers['content-type']) {
        headers['content-type'] = req.headers['content-type'] as string;
      }
      if (req.headers['user-agent']) {
        headers['user-agent'] = req.headers['user-agent'] as string;
      }
      if (req.headers['x-webhook-secret']) {
        headers['x-webhook-secret'] = '***';
      }

      const event = await this.eventService.createEvent(
        source!.id,
        headers,
        req.body,
      );

      if (idempotencyKey) {
        this.idempotencyStore.set(idempotencyKey, source.id, event.id);
      }

      await this.deliveryService.startDelivery(event.id).catch(console.error)

      res.status(202).json({
        eventId: event.id,
        status: "received",
      });
    } catch (error: any) {
      console.error(error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  async listEvents(req: Request, res: Response): Promise<void> {
    try {
      const { sourceId, status, page, limit } = req.query;
      
      const filters: { sourceId?: string; status?: string; page?: number; limit?: number } = {};
      if (sourceId !== undefined) filters.sourceId = sourceId as string;
      if (status !== undefined) filters.status = status as string;
      if (page !== undefined) filters.page = Number(page);
      if (limit !== undefined) filters.limit = Number(limit);
      
      const result = await this.eventService.listEvents(filters);
      res.json(result);
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  async getEvent(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const event = await this.eventService.getEventById(id as string);
      if (!event) {
        res.status(404).json({ error: 'Event not found' });
        return;
      }
      res.json(event);
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  async retryEvent(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const event = await this.eventService.getEventById(id as string);
      if (!event) {
        res.status(404).json({ error: 'Event not found' });
        return;
      }
      await this.deliveryService.retryDelivery(id as string);
      res.status(202).json({ message: 'retry queued' });
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }

}