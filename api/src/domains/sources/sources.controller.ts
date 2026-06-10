import { Request, Response } from "express";
import { CreateResourceDto } from "./dto/create-resource.dto";
import { SourceService } from "./source.service";

export class SourcesController {
  constructor(private sourceService: SourceService) { }

  async createSource(req: Request, res: Response): Promise<void> {
    try {
      const sourceDto: CreateResourceDto = req.body;
      const source = await this.sourceService.createSource(sourceDto);
      const ingestUrl = `http://localhost:${process.env.API_PORT || 4002}/webhooks/${source.id}`;
      res.status(201).json({
        id: source.id,
        name: source.name,
        ingestUrl,
        hasSecret: source.hasSecret,
      })
    } catch (error: any) {
      if (error.message.includes('name must be 1-64 characters')) {
        res.status(400).json({ error: error.message });
      } else {
        console.error(error);
        res.status(500).json({ error: 'Internal server error' });
      }
    }
  }
}