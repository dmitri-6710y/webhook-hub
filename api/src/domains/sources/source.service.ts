import { randomUUID, createHash } from "crypto";
import { CreateResourceDto } from "./dto/create-resource.dto";
import { Source } from "./source.entity";
import { ISourceRepository } from "./source.repository.interface";

export class SourceService {
  constructor(private sourceRepository: ISourceRepository) { }

  async createSource(dto: CreateResourceDto): Promise<Source> {
    if (!dto.name || dto.name.length < 1 || dto.name.length > 64) {
      throw new Error('Invalid name');
    }
    const secretHash = dto.secret ? createHash('sha256').update(dto.secret).digest('hex') : null;
    const source: Source = {
      id: randomUUID(),
      name: dto.name,
      secret: secretHash,
      subscriberUrl: dto.subscriberUrl || process.env.SUBSCRIBER_URL!,
      hasSecret: dto.secret ? true : false,
      createdAt: new Date().toISOString(),
    };
    await this.sourceRepository.save(source);
    return source;
  }

  async getSourceById(id: string): Promise<Source | undefined> {
    return await this.sourceRepository.findById(id);
  }
}