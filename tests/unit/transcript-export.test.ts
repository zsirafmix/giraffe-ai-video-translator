import { describe, it, expect } from 'vitest';
import { searchTranscript, findActiveSegmentIndex } from '@/core/transcript';
import { exportSubtitles, buildExportFilename } from '@/core/export';
import type { SubtitleSegment } from '@/types';

const sampleSegments: SubtitleSegment[] = [
  {
    segmentId: 'v1-0',
    videoId: 'v1',
    startTimeMs: 0,
    endTimeMs: 2000,
    originalText: 'Hello world',
    translatedText: 'Helló világ',
    sourceLanguage: 'en',
    targetLanguage: 'hu',
    processingStatus: 'translated',
  },
  {
    segmentId: 'v1-1',
    videoId: 'v1',
    startTimeMs: 2500,
    endTimeMs: 5000,
    originalText: 'Testing Hungarian accents',
    translatedText: 'Árvíztűrő tükörfúrógép',
    sourceLanguage: 'en',
    targetLanguage: 'hu',
    processingStatus: 'translated',
  },
];

describe('Transcript Search & Export', () => {
  it('performs accent-insensitive search in < 100ms', () => {
    const start = performance.now();
    const matches = searchTranscript(sampleSegments, 'arvizturo', { accentInsensitive: true });
    const elapsed = performance.now() - start;
    expect(matches).toHaveLength(1);
    expect(matches[0].segmentIndex).toBe(1);
    expect(elapsed).toBeLessThan(100);
  });

  it('finds active segment via binary search', () => {
    expect(findActiveSegmentIndex(sampleSegments, 1000)).toBe(0);
    expect(findActiveSegmentIndex(sampleSegments, 2200)).toBe(-1);
    expect(findActiveSegmentIndex(sampleSegments, 3000)).toBe(1);
  });

  it('exports valid SRT and VTT', () => {
    const srt = exportSubtitles(sampleSegments, {
      format: 'srt',
      contentMode: 'translated',
      includeTimestamps: true,
      videoTitle: 'Test Video',
      videoId: 'v1',
      languageCode: 'hu',
    });
    expect(srt).toContain('00:00:00,000 --> 00:00:02,000');
    expect(srt).toContain('Árvíztűrő tükörfúrógép');

    const filename = buildExportFilename({
      format: 'vtt',
      contentMode: 'bilingual',
      includeTimestamps: true,
      videoTitle: 'My Video!',
      videoId: 'v1',
      languageCode: 'hu',
    });
    expect(filename).toBe('My_Video_v1_hu.vtt');
  });
});
