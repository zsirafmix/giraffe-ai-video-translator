import type { SubtitleSegment } from '@/types';

const HTML_ENTITIES: Record<string, string> = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
  '&apos;': "'",
  '&nbsp;': ' ',
};

export function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&(amp|lt|gt|quot|apos|nbsp|#39);/g, (m) => HTML_ENTITIES[m] ?? m)
    .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(Number(dec)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
}

export function parseTimestampToMs(ts: string): number {
  const clean = ts.trim().replace(',', '.');
  const parts = clean.split(':').map(Number);
  if (parts.length === 3) {
    return Math.round((parts[0] * 3600 + parts[1] * 60 + parts[2]) * 1000);
  }
  if (parts.length === 2) {
    return Math.round((parts[0] * 60 + parts[1]) * 1000);
  }
  return 0;
}

export function parseVTT(vtt: string, videoId: string, sourceLanguage: string): SubtitleSegment[] {
  const lines = vtt.replace(/\r\n/g, '\n').split('\n');
  const segments: SubtitleSegment[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i].trim();
    if (line.includes('-->')) {
      const [startStr, endStr] = line.split('-->').map((s) => s.trim().split(' ')[0]);
      const startTimeMs = parseTimestampToMs(startStr);
      const endTimeMs = parseTimestampToMs(endStr);
      i++;
      const textLines: string[] = [];
      while (i < lines.length && lines[i].trim() !== '') {
        textLines.push(lines[i].trim().replace(/<[^>]+>/g, ''));
        i++;
      }
      const rawText = decodeHtmlEntities(textLines.join(' ').replace(/\s+/g, ' ').trim());
      if (rawText) {
        segments.push({
          segmentId: `${videoId}-${segments.length}`,
          videoId,
          startTimeMs,
          endTimeMs,
          originalText: rawText,
          sourceLanguage,
          processingStatus: 'pending',
        });
      }
    }
    i++;
  }
  return normalizeSegments(segments);
}

export function parseSRT(srt: string, videoId: string, sourceLanguage: string): SubtitleSegment[] {
  return parseVTT(srt, videoId, sourceLanguage);
}

export function parseYouTubeJSON3(
  jsonStr: string,
  videoId: string,
  sourceLanguage: string,
): SubtitleSegment[] {
  const data = JSON.parse(jsonStr) as {
    events?: Array<{
      tStartMs?: number;
      dDurationMs?: number;
      segs?: Array<{ utf8?: string }>;
    }>;
  };
  const segments: SubtitleSegment[] = [];
  for (const ev of data.events ?? []) {
    if (!ev.segs || ev.tStartMs === undefined) continue;
    const text = decodeHtmlEntities(
      ev.segs
        .map((s) => s.utf8 ?? '')
        .join('')
        .replace(/\n/g, ' ')
        .replace(/\s+/g, ' ')
        .trim(),
    );
    if (!text) continue;
    const startTimeMs = ev.tStartMs;
    const endTimeMs = startTimeMs + (ev.dDurationMs ?? 2000);
    segments.push({
      segmentId: `${videoId}-${segments.length}`,
      videoId,
      startTimeMs,
      endTimeMs,
      originalText: text,
      sourceLanguage,
      processingStatus: 'pending',
    });
  }
  return normalizeSegments(segments);
}

export function parseYouTubeXML(
  xmlStr: string,
  videoId: string,
  sourceLanguage: string,
): SubtitleSegment[] {
  const segments: SubtitleSegment[] = [];
  const regex = /<text\s+start="([^"]+)"(?:\s+dur="([^"]+)")?[^>]*>([\s\S]*?)<\/text>/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(xmlStr)) !== null) {
    const startTimeMs = Math.round(parseFloat(match[1]) * 1000);
    const durMs = match[2] ? Math.round(parseFloat(match[2]) * 1000) : 2000;
    const text = decodeHtmlEntities(
      match[3]
        .replace(/<[^>]+>/g, '')
        .replace(/\s+/g, ' ')
        .trim(),
    );
    if (text) {
      segments.push({
        segmentId: `${videoId}-${segments.length}`,
        videoId,
        startTimeMs,
        endTimeMs: startTimeMs + durMs,
        originalText: text,
        sourceLanguage,
        processingStatus: 'pending',
      });
    }
  }
  return normalizeSegments(segments);
}

/**
 * Removes duplicate rolling-caption fragments and merges short broken fragments
 * into coherent segments while preserving accurate timestamps.
 */
export function normalizeSegments(segments: SubtitleSegment[]): SubtitleSegment[] {
  if (segments.length === 0) return [];
  const deduped: SubtitleSegment[] = [];

  for (const seg of segments) {
    const prev = deduped[deduped.length - 1];
    if (prev && prev.originalText === seg.originalText) {
      prev.endTimeMs = Math.max(prev.endTimeMs, seg.endTimeMs);
      continue;
    }
    // Handle rolling auto-captions where next segment starts with previous text
    if (prev && seg.originalText.startsWith(prev.originalText) && seg.startTimeMs - prev.startTimeMs < 3000) {
      prev.originalText = seg.originalText;
      prev.endTimeMs = Math.max(prev.endTimeMs, seg.endTimeMs);
      continue;
    }
    deduped.push({ ...seg, segmentId: `${seg.videoId}-${deduped.length}` });
  }

  return deduped;
}
