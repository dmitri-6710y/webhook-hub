import path from "path";
import { ISourceRepository } from "../../domains/sources/source.repository.interface";
import { getSourcesJsonPath, readJson, writeJson } from "../../utils/json-database-utils";
import { Source } from "../../domains/sources/source.entity";

export class JsonSourceRepository implements ISourceRepository {
  private filePath = getSourcesJsonPath();

  async save(source: Source): Promise<void> {
    const sources = await this.readAll();
    sources.push(source);
    await writeJson(this.filePath, sources);
  }

  async findById(id: string): Promise<Source | undefined> {
    const sources = await this.readAll();
    return sources.find(source => source.id == id);
  }

  async findAll(): Promise<Source[]> {
    return await this.readAll();
  }

  private async readAll(): Promise<Source[]> {
    return readJson<Source[]>(this.filePath, []);
  }
}