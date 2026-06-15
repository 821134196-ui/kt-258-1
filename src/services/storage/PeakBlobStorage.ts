import { getDB } from './IDBService';

interface PeakBlobRecord {
  bufferId: string;
  minBlob: Blob;
  maxBlob: Blob;
}

export class PeakBlobStorage {
  static async storePeaks(
    bufferId: string,
    peakMin: Float32Array,
    peakMax: Float32Array
  ): Promise<void> {
    const minBlob = new Blob([peakMin.buffer], { type: 'application/octet-stream' });
    const maxBlob = new Blob([peakMax.buffer], { type: 'application/octet-stream' });
    const db = await getDB();
    const record: PeakBlobRecord = { bufferId, minBlob, maxBlob };
    await db.put('peakBlobs', record);
  }

  static async loadPeaks(
    bufferId: string
  ): Promise<{ min: Float32Array; max: Float32Array } | null> {
    const db = await getDB();
    const record = await db.get('peakBlobs', bufferId) as PeakBlobRecord | undefined;
    if (!record) {
      return null;
    }
    const [minBuffer, maxBuffer] = await Promise.all([
      record.minBlob.arrayBuffer(),
      record.maxBlob.arrayBuffer(),
    ]);
    return {
      min: new Float32Array(minBuffer),
      max: new Float32Array(maxBuffer),
    };
  }

  static async deletePeaks(bufferId: string): Promise<void> {
    const db = await getDB();
    await db.delete('peakBlobs', bufferId);
  }
}

export const peakBlobStorage = new PeakBlobStorage();
