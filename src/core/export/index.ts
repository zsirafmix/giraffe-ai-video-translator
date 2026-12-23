import type { ExportFormat, SubtitleSegment } from '@/types';
import { sanitizeText } from '@/core/security';

export type ExportContentMode = 'original' | 'translated' | 'bilingual';

export interface ExportOptions {
  format: ExportFormat;
  contentMode: ExportContentMode;
  includeTimestamps: boolean;
  videoTitle: string;
  videoId: string;
  languageCode: string;
}

function formatMs(ms: number, separator: '.' | ','): string {
  const totalSec = Math.floor(ms / 1000);
  const hours = Math.floor(totalSec / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  const millis = ms % 1000;
  const pad2 = (n: number) => String(n).padStart(2, '0');
  const pad3 = (n: number) => String(n).padStart(3, '0');
  return `${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)}${separator}${pad3(millis)}`;
}

function getSegmentText(seg: SubtitleSegment, mode: ExportContentMode): string {
  if (mode === 'original') return seg.originalText;
  if (mode === 'translated') return seg.translatedText || seg.originalText;
  return seg.translatedText ? `${seg.originalText}\n${seg.translatedText}` : seg.originalText;
}

export function buildExportFilename(opts: ExportOptions): string {
  const safeTitle = opts.videoTitle
    .replace(/[^a-zA-Z0-9\u00C0-\u024F_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 60);
  return `${safeTitle || 'video'}_${opts.videoId}_${opts.languageCode}.${opts.format}`;
}

export function exportSubtitles(segments: SubtitleSegment[], opts: ExportOptions): string {
  switch (opts.format) {
    case 'srt':
      return segments
        .map(
          (s, i) =>
            `${i + 1}\n${formatMs(s.startTimeMs, ',')} --> ${formatMs(s.endTimeMs, ',')}\n${getSegmentText(s, opts.contentMode)}`,
        )
        .join('\n\n');

    case 'vtt':
      return (
        'WEBVTT\n\n' +
        segments
          .map(
            (s) =>
              `${formatMs(s.startTimeMs, '.')} --> ${formatMs(s.endTimeMs, '.')}\n${getSegmentText(s, opts.contentMode)}`,
          )
          .join('\n\n')
      );

    case 'json':
      return JSON.stringify(
        {
          videoId: opts.videoId,
          videoTitle: opts.videoTitle,
          languageCode: opts.languageCode,
          segments,
        },
        null,
        2,
      );

    case 'csv': {
      const header = 'startTimeMs,endTimeMs,originalText,translatedText\n';
      const rows = segments.map((s) => {
        const orig = `"${s.originalText.replace(/"/g, '""')}"`;
        const trans = `"${(s.translatedText ?? '').replace(/"/g, '""')}"`;
        return `${s.startTimeMs},${s.endTimeMs},${orig},${trans}`;
      });
      return header + rows.join('\n');
    }

    case 'md':
      return (
        `# ${opts.videoTitle} (${opts.videoId})\n\n` +
        segments
          .map((s) => {
            const ts = opts.includeTimestamps ? `**[${formatMs(s.startTimeMs, '.')}]** ` : '';
            return `${ts}${getSegmentText(s, opts.contentMode).replace(/\n/g, '  \n')}`;
          })
          .join('\n\n')
      );

    case 'html': {
      const items = segments
        .map((s) => {
          const ts = opts.includeTimestamps ? `<span class="ts">[${formatMs(s.startTimeMs, '.')}]</span> ` : '';
          return `<p>${ts}${sanitizeText(getSegmentText(s, opts.contentMode)).replace(/\n/g, '<br/>')}</p>`;
        })
        .join('\n');
      return `<!DOCTYPE html><html lang="${sanitizeText(opts.languageCode)}"><head><meta charset="utf-8"><title>${sanitizeText(opts.videoTitle)}</title></head><body><h1>${sanitizeText(opts.videoTitle)}</h1>${items}</body></html>`;
    }

    case 'txt':
    default:
      return segments
        .map((s) => {
          const ts = opts.includeTimestamps ? `[${formatMs(s.startTimeMs, '.')}] ` : '';
          return `${ts}${getSegmentText(s, opts.contentMode)}`;
        })
        .join('\n');
  }
}
