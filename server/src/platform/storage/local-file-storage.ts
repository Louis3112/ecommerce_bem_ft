import { mkdir, readdir, rm, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { Injectable, Logger } from '@nestjs/common';
import type {
  FileStorage,
  FileToStore,
  StoredFile,
} from './file-storage.interface.js';

@Injectable()
export class LocalFileStorage implements FileStorage {
  private readonly logger = new Logger(LocalFileStorage.name);
  private readonly root: string;
  private readonly publicUrl: string;

  constructor(directory: string, publicUrl: string) {
    this.root = resolve(directory);
    this.publicUrl = publicUrl.replace(/\/+$/, '');
  }

  async put(file: FileToStore): Promise<StoredFile> {
    const target = this.pathFor(file.key);

    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, file.body);

    return { key: file.key, url: `${this.publicUrl}/${file.key}` };
  }

  async remove(key: string): Promise<void> {
    try {
      await rm(this.pathFor(key), { force: true });
    } catch (error) {
      this.logger.warn(`Could not remove ${key}: ${(error as Error).message}`);
    }
  }

  async list(prefix: string): Promise<string[]> {
    let entries: string[];

    try {
      entries = await readdir(join(this.root, prefix));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        return [];
      }

      throw error;
    }

    return entries.map((entry) => `${prefix}${entry}`);
  }

  /**
   * A key from the database should never escape the upload directory, so any
   * traversal attempt is rejected rather than resolved.
   */
  private pathFor(key: string): string {
    const target = resolve(join(this.root, key));

    if (!target.startsWith(`${this.root}/`)) {
      throw new Error(
        `Refusing to touch ${key}, which escapes the upload directory`,
      );
    }

    return target;
  }
}
