import { openDB, IDBPDatabase } from 'idb';

const DB_NAME = 'podcast-editor-db';
const DB_VERSION = 1;

type StoreName = 'projects' | 'tracks' | 'audioBuffers' | 'audioClips' | 'chapters' | 'commandSnapshots' | 'peakBlobs';

let dbInstance: IDBPDatabase | null = null;

export async function getDB(): Promise<IDBPDatabase> {
  if (dbInstance) {
    return dbInstance;
  }
  dbInstance = await openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains('projects')) {
        const projectsStore = db.createObjectStore('projects', { keyPath: 'id' });
        projectsStore.createIndex('name', 'name');
        projectsStore.createIndex('updatedAt', 'updatedAt');
      }

      if (!db.objectStoreNames.contains('tracks')) {
        const tracksStore = db.createObjectStore('tracks', { keyPath: 'id' });
        tracksStore.createIndex('projectId', 'projectId');
      }

      if (!db.objectStoreNames.contains('audioBuffers')) {
        const audioBuffersStore = db.createObjectStore('audioBuffers', { keyPath: 'id' });
        audioBuffersStore.createIndex('projectId', 'projectId');
      }

      if (!db.objectStoreNames.contains('audioClips')) {
        const audioClipsStore = db.createObjectStore('audioClips', { keyPath: 'id' });
        audioClipsStore.createIndex('trackId', 'trackId');
      }

      if (!db.objectStoreNames.contains('chapters')) {
        const chaptersStore = db.createObjectStore('chapters', { keyPath: 'id' });
        chaptersStore.createIndex('projectId', 'projectId');
        chaptersStore.createIndex('time', 'time');
      }

      if (!db.objectStoreNames.contains('commandSnapshots')) {
        db.createObjectStore('commandSnapshots', { keyPath: 'projectId' });
      }

      if (!db.objectStoreNames.contains('peakBlobs')) {
        db.createObjectStore('peakBlobs', { keyPath: 'bufferId' });
      }
    },
  });
  return dbInstance;
}

export class DBWrapper {
  static async get<T>(store: StoreName, key: string): Promise<T | undefined> {
    const db = await getDB();
    return db.get(store, key);
  }

  static async getAll<T>(store: StoreName): Promise<T[]> {
    const db = await getDB();
    return db.getAll(store);
  }

  static async getFromIndex<T>(store: StoreName, index: string, key: IDBValidKey): Promise<T[]> {
    const db = await getDB();
    return db.getAllFromIndex(store, index, key);
  }

  static async put<T>(store: StoreName, value: T): Promise<string> {
    const db = await getDB();
    return db.put(store, value) as Promise<string>;
  }

  static async putMany<T>(store: StoreName, values: T[]): Promise<void> {
    const db = await getDB();
    const tx = db.transaction(store, 'readwrite');
    const promises = values.map((value) => tx.store.put(value));
    await Promise.all(promises);
    await tx.done;
  }

  static async delete(store: StoreName, key: string): Promise<void> {
    const db = await getDB();
    await db.delete(store, key);
  }

  static async deleteFromIndex(store: StoreName, index: string, key: IDBValidKey): Promise<void> {
    const db = await getDB();
    const tx = db.transaction(store, 'readwrite');
    const storeObj = tx.objectStore(store);
    const indexObj = storeObj.index(index);
    const cursor = await indexObj.openCursor(key);
    while (cursor) {
      await cursor.delete();
      cursor.continue();
    }
    await tx.done;
  }
}
