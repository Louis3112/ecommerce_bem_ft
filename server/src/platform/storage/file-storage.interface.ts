/**
 * Where uploaded bytes go. Only one implementation exists today (local disk),
 * and the controller and services only ever see this interface, so adding object
 * storage later means one new class and one new case in the factory. Every
 * new method here is a contract all drivers must honor, including `list`: the
 * orphan sweep depends on it, so an S3 driver lists by prefix or it is not
 * a driver.
 */
export interface StoredFile {
  key: string;
  url: string;
}

export interface FileToStore {
  key: string;
  body: Buffer;
  contentType: string;
}

export interface FileStorage {
  put(file: FileToStore): Promise<StoredFile>;
  remove(key: string): Promise<void>;
  list(prefix: string): Promise<string[]>;
}

export const FILE_STORAGE = Symbol('FILE_STORAGE');
