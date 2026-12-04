import type { StorageAdapter } from './interface';
import { LocalStorageAdapter } from './localAdapter';
import { GoogleSheetsAdapter } from './sheetsAdapter';

let storageInstance: StorageAdapter | null = null;

export function initializeStorage(apiEndpoint?: string): StorageAdapter {
  if (apiEndpoint && apiEndpoint.trim() !== '') {
    storageInstance = new GoogleSheetsAdapter(apiEndpoint);
  } else {
    storageInstance = new LocalStorageAdapter();
  }
  return storageInstance;
}

export function getStorage(): StorageAdapter {
  if (!storageInstance) {
    // Default to local storage if not initialized
    storageInstance = new LocalStorageAdapter();
  }
  return storageInstance;
}

export type { StorageAdapter };
export { LocalStorageAdapter, GoogleSheetsAdapter };
