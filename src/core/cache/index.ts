import Dexie, { type Table } from 'dexie';
import type { SubtitleSegment } from '@/types';

export interface CachedSubtitleEntry {
  key: string; // `${videoId}:${sourceLang}`
  videoId: string;
  sourceLanguage: string;
  segments: SubtitleSegment[];
  lastAccessedAt: number;
  sizeBytes: number;
}

export interface CachedTranslationEntry {
  key: string; // `${videoId}:${segmentId}:${targetLang}:${provider}:${model}:${mode}`
  videoId: string;
  translatedText: string;
  lastAccessedAt: number;
  sizeBytes: number;
}

export interface CachedAudioEntry {
  key: string; // `${videoId}:${segmentId}:${targetLang}:${ttsProvider}:${voiceId}:${rate}`
  videoId: string;
  audioBuffer: ArrayBuffer;
  mimeType: string;
  durationMs: number;
  lastAccessedAt: number;
  sizeBytes: number;
}

class GiraffeDatabase extends Dexie {
  subtitles!: Table<CachedSubtitleEntry, string>;
  translations!: Table<CachedTranslationEntry, string>;
  audio!: Table<CachedAudioEntry, string>;

  constructor() {
    super('GiraffeAITranslatorDB');
    this.version(1).stores({
      subtitles: 'key, videoId, lastAccessedAt',
      translations: 'key, videoId, lastAccessedAt',
      audio: 'key, videoId, lastAccessedAt',
    });
  }
}

export class CacheManager {
  private db: GiraffeDatabase;
  private maxBytes: number;

  constructor(maxSizeMb = 250) {
    this.db = new GiraffeDatabase();
    this.maxBytes = maxSizeMb * 1024 * 1024;
  }

  setMaxSizeMb(mb: number): void {
    this.maxBytes = Math.max(10, mb) * 1024 * 1024;
  }

  async getSubtitles(videoId: string, sourceLanguage: string): Promise<SubtitleSegment[] | null> {
    const key = `${videoId}:${sourceLanguage}`;
    const entry = await this.db.subtitles.get(key);
    if (!entry) return null;
    await this.db.subtitles.update(key, { lastAccessedAt: Date.now() });
    return entry.segments;
  }

  async setSubtitles(
    videoId: string,
    sourceLanguage: string,
    segments: SubtitleSegment[],
  ): Promise<void> {
    const key = `${videoId}:${sourceLanguage}`;
    const sizeBytes = new Blob([JSON.stringify(segments)]).size;
    await this.db.subtitles.put({
      key,
      videoId,
      sourceLanguage,
      segments,
      lastAccessedAt: Date.now(),
      sizeBytes,
    });
    await this.enforceLimit();
  }

  async getTranslation(key: string): Promise<string | null> {
    const entry = await this.db.translations.get(key);
    if (!entry) return null;
    await this.db.translations.update(key, { lastAccessedAt: Date.now() });
    return entry.translatedText;
  }

  async setTranslation(key: string, videoId: string, translatedText: string): Promise<void> {
    const sizeBytes = new Blob([translatedText]).size;
    await this.db.translations.put({
      key,
      videoId,
      translatedText,
      lastAccessedAt: Date.now(),
      sizeBytes,
    });
    await this.enforceLimit();
  }

  async getAudio(key: string): Promise<CachedAudioEntry | null> {
    const entry = await this.db.audio.get(key);
    if (!entry) return null;
    await this.db.audio.update(key, { lastAccessedAt: Date.now() });
    return entry;
  }

  async setAudio(
    key: string,
    videoId: string,
    audioBuffer: ArrayBuffer,
    mimeType: string,
    durationMs: number,
  ): Promise<void> {
    await this.db.audio.put({
      key,
      videoId,
      audioBuffer,
      mimeType,
      durationMs,
      lastAccessedAt: Date.now(),
      sizeBytes: audioBuffer.byteLength,
    });
    await this.enforceLimit();
  }

  async getTotalSizeBytes(): Promise<number> {
    let total = 0;
    await this.db.subtitles.each((e) => {
      total += e.sizeBytes;
    });
    await this.db.translations.each((e) => {
      total += e.sizeBytes;
    });
    await this.db.audio.each((e) => {
      total += e.sizeBytes;
    });
    return total;
  }

  async clearAll(): Promise<void> {
    await Promise.all([
      this.db.subtitles.clear(),
      this.db.translations.clear(),
      this.db.audio.clear(),
    ]);
  }

  private async enforceLimit(): Promise<void> {
    const total = await this.getTotalSizeBytes();
    if (total <= this.maxBytes) return;

    // LRU eviction: evict oldest audio entries first, then translations
    const oldestAudio = await this.db.audio.orderBy('lastAccessedAt').limit(20).toArray();
    for (const item of oldestAudio) {
      await this.db.audio.delete(item.key);
    }
  }
}

export const cacheManager = new CacheManager();
