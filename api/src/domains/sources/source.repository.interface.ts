import { Source } from './source.entity';

export interface ISourceRepository {
  save(source: Source): Promise<void>;
  findById(id: string): Promise<Source|undefined>;
  findAll(): Promise<Source[]>;
}