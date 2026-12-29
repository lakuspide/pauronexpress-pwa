import { Injectable } from '@angular/core';
import type { PhotoStoragePort } from '../../core/ports/photo-storage.port';

const DB_NAME = 'pauronexpress_photos';
const DB_VERSION = 1;
const STORE_NAME = 'photos';

/**
 * IndexedDB-backed photo blob storage with an in-memory fallback for
 * environments without IndexedDB (SSR, private browsing, tests).
 */
@Injectable({ providedIn: 'root' })
export class IndexedDbPhotoStorage implements PhotoStoragePort {
  private dbPromise: Promise<IDBDatabase | null> | null = null;
  private readonly memory = new Map<string, Blob>();

  private openDb(): Promise<IDBDatabase | null> {
    if (this.dbPromise) return this.dbPromise;
    this.dbPromise = new Promise<IDBDatabase | null>((resolve) => {
      if (typeof indexedDB === 'undefined') {
        resolve(null);
        return;
      }
      try {
        const request = indexedDB.open(DB_NAME, DB_VERSION);
        request.onupgradeneeded = () => {
          const db = request.result;
          if (!db.objectStoreNames.contains(STORE_NAME)) {
            db.createObjectStore(STORE_NAME);
          }
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => resolve(null);
        request.onblocked = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
    return this.dbPromise;
  }

  async put(id: string, blob: Blob): Promise<void> {
    const db = await this.openDb();
    if (!db) {
      this.memory.set(id, blob);
      return;
    }
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(blob, id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => {
        this.memory.set(id, blob);
        resolve();
      };
    });
  }

  async get(id: string): Promise<Blob | null> {
    const db = await this.openDb();
    if (!db) return this.memory.get(id) ?? null;
    return new Promise<Blob | null>((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const request = tx.objectStore(STORE_NAME).get(id);
      request.onsuccess = () => resolve((request.result as Blob | undefined) ?? null);
      request.onerror = () => resolve(this.memory.get(id) ?? null);
    });
  }

  async delete(id: string): Promise<void> {
    this.memory.delete(id);
    const db = await this.openDb();
    if (!db) return;
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  }

  async deleteMany(ids: readonly string[]): Promise<void> {
    await Promise.all(ids.map((id) => this.delete(id)));
  }
}
