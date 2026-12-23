import { describe, it, expect } from 'vitest';
import {
  decodeHtmlEntities,
  parseVTT,
  parseYouTubeJSON3,
  parseYouTubeXML,
} from '@/core/subtitles';

describe('Subtitle Extraction Engine', () => {
  it('decodes HTML entities properly', () => {
    expect(decodeHtmlEntities('Hello &amp; welcome &quot;friend&quot; &#39;test&#39;')).toBe(
      'Hello & welcome "friend" \'test\'',
    );
  });

  it('parses VTT and deduplicates rolling captions', () => {
    const vtt = `WEBVTT

00:00:01.000 --> 00:00:03.000
Szia világ

00:00:03.000 --> 00:00:05.000
Szia világ! Hogy vagy?
`;
    const segs = parseVTT(vtt, 'vid1', 'hu');
    expect(segs).toHaveLength(1);
    expect(segs[0].originalText).toBe('Szia világ! Hogy vagy?');
    expect(segs[0].startTimeMs).toBe(1000);
    expect(segs[0].endTimeMs).toBe(5000);
  });

  it('parses YouTube JSON3 format', () => {
    const json3 = JSON.stringify({
      events: [
        { tStartMs: 500, dDurationMs: 1500, segs: [{ utf8: 'Első ' }, { utf8: 'mondat' }] },
        { tStartMs: 2500, dDurationMs: 2000, segs: [{ utf8: 'Második mondat' }] },
      ],
    });
    const segs = parseYouTubeJSON3(json3, 'vid2', 'hu');
    expect(segs).toHaveLength(2);
    expect(segs[0].originalText).toBe('Első mondat');
    expect(segs[1].startTimeMs).toBe(2500);
  });

  it('parses YouTube XML format', () => {
    const xml = `<transcript><text start="1.5" dur="2.0">Árvíztűrő tükörfúrógép</text></transcript>`;
    const segs = parseYouTubeXML(xml, 'vid3', 'hu');
    expect(segs).toHaveLength(1);
    expect(segs[0].originalText).toBe('Árvíztűrő tükörfúrógép');
    expect(segs[0].startTimeMs).toBe(1500);
    expect(segs[0].endTimeMs).toBe(3500);
  });
});
