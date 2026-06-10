import 'dotenv/config';
import express, { ErrorRequestHandler, NextFunction, RequestHandler } from 'express';
import { ServerResponse } from 'node:http';
import { JsonSourceRepository } from './database/json/json-source.repository';
import { SourceService } from './domains/sources/source.service';
import { SourcesController } from './domains/sources/sources.controller';
import { EventsController } from './domains/events/events.controller';
import { EventService } from './domains/events/event.service';
import { JsonEventRepository } from './database/json/json-event.repository';
import { DeliveryService } from './domains/events/delivery.service';
import { IdempotencyStore } from './database/memory/idempotency-store';

const app = express();
const PORT = parseInt(process.env.API_PORT as string || '4002');

app.use(express.json());

const sourceRepo = new JsonSourceRepository();
const eventRepo = new JsonEventRepository();
const idempotencyStore = new IdempotencyStore();

const sourceService = new SourceService(sourceRepo);
const eventService = new EventService(eventRepo);
const deliveryService = new DeliveryService(eventRepo, sourceRepo);

const sourcesController = new SourcesController(sourceService);
const eventsController = new EventsController(eventService, sourceService, deliveryService, idempotencyStore);

app.post('/api/sources', (req, res) => sourcesController.createSource(req, res));
app.post('/webhooks/:sourceId', (req, res) => eventsController.createEvent(req, res));
app.get('/api/events', (req, res) => eventsController.listEvents(req, res));
app.get('/api/events/:id', (req, res) => eventsController.getEvent(req, res));
app.post('/api/events/:id/retry', (req, res) => eventsController.retryEvent(req, res));

app.use((req, res) => {
  res.status(404).json({ error: `Route ${req.method} ${req.url} not found` });
});

const server = app.listen(PORT, () => {
  console.log(`API server listening on http://localhost:${PORT}`);
});

const shutdown = async (signal: string) => {
  console.log(`\n${signal} received, shutting down gracefully...`);
  server.close(async () => {
    console.log('HTTP server closed');
    process.exit(0);
  });
  setTimeout(() => {
    console.error('Forced shutdown');
    process.exit(1);
  }, 10000);
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
