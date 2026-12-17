import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { getServerEnv } from "@/lib/config/env";

export interface FileStorage {
  save(key: string, data: Buffer): Promise<string>;
  read(key: string): Promise<Buffer>;
  delete(key: string): Promise<void>;
}

/**
 * Resolves a storage key inside the base directory while preventing path traversal.
 */
function resolveSafePath(baseDir: string, key: string): string {
  const resolvedBase = path.resolve(baseDir);
  const normalizedKey = key.replace(/^[/\\]+/, "");
  const target = path.resolve(resolvedBase, normalizedKey);

  if (target !== resolvedBase && !target.startsWith(`${resolvedBase}${path.sep}`)) {
    throw new Error(`Invalid storage key (path traversal rejected): ${key}`);
  }
  return target;
}

/**
 * Local filesystem implementation of FileStorage.
 */
export class LocalFileStorage implements FileStorage {
  private readonly baseDir: string;

  constructor(baseDir?: string) {
    this.baseDir = baseDir ?? getServerEnv().STORAGE_LOCAL_DIR;
  }

  async save(key: string, data: Buffer): Promise<string> {
    const target = resolveSafePath(this.baseDir, key);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, data);
    return key;
  }

  async read(key: string): Promise<Buffer> {
    const target = resolveSafePath(this.baseDir, key);
    return readFile(target);
  }

  async delete(key: string): Promise<void> {
    const target = resolveSafePath(this.baseDir, key);
    await rm(target, { force: true });
  }
}

export function getFileStorage(): FileStorage {
  return new LocalFileStorage();
}
