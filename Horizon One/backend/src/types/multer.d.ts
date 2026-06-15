declare module 'multer' {
  export type File = {
    originalname: string;
    mimetype: string;
  };

  export type FilenameCallback = (
    error: Error | null,
    filename: string,
  ) => void;

  export type FileFilterCallback = (
    error: Error | null,
    acceptFile: boolean,
  ) => void;

  export interface StorageEngine {}

  export interface DiskStorageOptions {
    destination?: string;
    filename?: (
      request: unknown,
      file: File,
      callback: FilenameCallback,
    ) => void;
  }

  export function diskStorage(options: DiskStorageOptions): StorageEngine;
}
