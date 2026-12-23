import type { SubtitleSegment } from '@/types';

export interface SearchMatch {
  segmentIndex: number;
  segmentId: string;
}

export function foldAccents(text: string): string {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

export function searchTranscript(
  segments: SubtitleSegment[],
  query: string,
  options: { caseSensitive?: boolean; accentInsensitive?: boolean } = {},
): SearchMatch[] {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const { caseSensitive = false, accentInsensitive = true } = options;
  let normQuery = caseSensitive ? trimmed : trimmed.toLowerCase();
  if (accentInsensitive) normQuery = foldAccents(normQuery);

  const matches: SearchMatch[] = [];
  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    const combined = `${seg.originalText} ${seg.translatedText ?? ''}`;
    let target = caseSensitive ? combined : combined.toLowerCase();
    if (accentInsensitive) target = foldAccents(target);

    if (target.includes(normQuery)) {
      matches.push({ segmentIndex: i, segmentId: seg.segmentId });
    }
  }
  return matches;
}

export function findActiveSegmentIndex(segments: SubtitleSegment[], currentTimeMs: number): number {
  let low = 0;
  let high = segments.length - 1;
  while (low <= high) {
    const mid = (low + high) >>> 1;
    const seg = segments[mid];
    if (currentTimeMs >= seg.startTimeMs && currentTimeMs <= seg.endTimeMs) {
      return mid;
    }
    if (currentTimeMs < seg.startTimeMs) {
      high = mid - 1;
    } else {
      low = mid + 1;
    }
  }
  return -1;
}
