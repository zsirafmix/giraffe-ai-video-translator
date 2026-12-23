import type { ExtensionSettings, SubtitleSegment } from '@/types';
import { cacheManager } from '@/core/cache';
import { costTracker } from '@/core/cost-tracker';
import { createTranslationAdapter } from '@/providers/translation/adapters';

async function withRetry<T>(fn: () => Promise<T>, retries = 2, baseDelayMs = 600): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, baseDelayMs * Math.pow(2, attempt)));
      }
    }
  }
  throw lastErr;
}

export class TranslationEngine {
  async translateSegments(
    segments: SubtitleSegment[],
    settings: ExtensionSettings,
    signal?: AbortSignal,
    batchSize = 15,
  ): Promise<SubtitleSegment[]> {
    const adapter = createTranslationAdapter(settings.translationProvider);
    const result = segments.map((s) => ({ ...s }));
    const uncachedIndices: number[] = [];

    for (let i = 0; i < result.length; i++) {
      const seg = result[i];
      const cacheKey = `${seg.videoId}:${seg.segmentId}:${settings.targetLanguage}:${settings.translationProvider}:${settings.translationModel}:${settings.translationMode}`;
      const cached = await cacheManager.getTranslation(cacheKey);
      if (cached) {
        seg.translatedText = cached;
        seg.targetLanguage = settings.targetLanguage;
        seg.processingStatus = 'translated';
        costTracker.recordCacheHit();
      } else {
        uncachedIndices.push(i);
      }
    }

    for (let start = 0; start < uncachedIndices.length; start += batchSize) {
      if (signal?.aborted) break;
      if (
        !adapter.isFreeOrLocal &&
        !costTracker.isWithinLimits(settings.dailyCostLimitUsd, settings.monthlyCostLimitUsd)
      ) {
        throw new Error('Cost limit reached');
      }

      const sliceIndices = uncachedIndices.slice(start, start + batchSize);
      const items = sliceIndices.map((idx) => ({
        segmentId: result[idx].segmentId,
        text: result[idx].originalText,
        durationMs: result[idx].endTimeMs - result[idx].startTimeMs,
      }));

      const res = await withRetry(() =>
        adapter.translateBatch({
          items,
          sourceLanguage: result[sliceIndices[0]]?.sourceLanguage || 'auto',
          targetLanguage: settings.targetLanguage,
          mode: settings.translationMode,
          model: settings.translationModel,
          apiKey: settings.apiKeys[settings.translationProvider],
          endpointUrl:
            settings.translationProvider === 'ollama'
              ? settings.customEndpoints.ollamaUrl
              : settings.translationProvider === 'libretranslate'
                ? settings.customEndpoints.libreTranslateUrl
                : settings.customEndpoints.openaiCompatibleUrl,
          signal,
        }),
      );

      let totalChars = 0;
      for (const idx of sliceIndices) {
        const seg = result[idx];
        const translated = res.translations[seg.segmentId];
        if (translated) {
          seg.translatedText = translated;
          seg.targetLanguage = settings.targetLanguage;
          seg.processingStatus = 'translated';
          totalChars += seg.originalText.length;
          const cacheKey = `${seg.videoId}:${seg.segmentId}:${settings.targetLanguage}:${settings.translationProvider}:${settings.translationModel}:${settings.translationMode}`;
          await cacheManager.setTranslation(cacheKey, seg.videoId, translated);
        }
      }
      costTracker.recordTranslation(settings.translationProvider, totalChars, res.tokensUsed ?? 0);
    }

    return result;
  }
}

export const translationEngine = new TranslationEngine();
