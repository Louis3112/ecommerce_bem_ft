/** A real enum, because the environment validation uses it as a value too. */
export enum StorageDriver {
  Local = 'local',
}

export const STORAGE_DRIVERS: string[] = Object.values(StorageDriver);

export const DEFAULT_UPLOAD_DIR = './uploads';
export const DEFAULT_PUBLIC_UPLOAD_URL = 'http://localhost:3000/uploads';
