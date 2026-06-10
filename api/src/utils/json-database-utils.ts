import { readFile, writeFile } from "fs/promises";
import path from "path";

export function getSourcesJsonPath(): string {
  const projectRoot = path.resolve(__dirname, '../..');
  return path.join(projectRoot, 'data', 'sources.json');
}

export function getEventsJsonPath(): string {
  const projectRoot = path.resolve(__dirname, '../..');
  return path.join(projectRoot, 'data', 'events.json');
}

export async function readJson<T>(filePath: string, defaultValue: T): Promise<T> {
  try {
    const data = await readFile(filePath, 'utf-8');
    if (!data.trim()) return defaultValue;
    return JSON.parse(data);
  } catch (err: any) {
    if (err.code === 'ENOENT') return defaultValue;
    throw err;
  }

}

export async function writeJson<T>(filePath: string, data: T): Promise<void> {
  await writeFile(filePath, JSON.stringify(data, null, 2))
}