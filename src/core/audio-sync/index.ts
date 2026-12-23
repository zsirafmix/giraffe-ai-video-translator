import type { ExtensionSettings, SubtitleSegment } from '@/types';
import { cacheManager } from '@/core/cache';
import { costTracker } from '@/core/cost-tracker';
import { createTTSAdapter } from '@/providers/tts/adapters';
import { audioMixer } from '@/core/audio-mixer';

export class AudioSyncEngine {
  private audioCtx: AudioContext | null = null;
  private activeSource: AudioBufferSourceNode | null = null;
  private lastPlayedSegmentId: string | null = null;
  private currentDriftMs = 0;
  private abortController: AbortController | null = null;

  private ensureContext(): AudioContext {
    if (!this.audioCtx) {
      this.audioCtx = new AudioContext();
    }
    if (this.audioCtx.state === 'suspended') {
      void this.audioCtx.resume();
    }
    return this.audioCtx;
  }

  stopAll(): void {
    this.abortController?.abort();
    this.abortController = null;
    if (this.activeSource) {
      try {
        this.activeSource.stop();
      } catch {
        // ignore if already stopped
      }
      this.activeSource = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    this.lastPlayedSegmentId = null;
  }

  getSyncDriftMs(): number {
    return this.currentDriftMs;
  }

  async syncToTime(
    currentTimeMs: number,
    playbackRate: number,
    segments: SubtitleSegment[],
    settings: ExtensionSettings,
  ): Promise<void> {
    const active = segments.find(
      (s) => currentTimeMs >= s.startTimeMs && currentTimeMs <= s.endTimeMs,
    );
    if (!active) {
      audioMixer.setDucking(false, settings.audioMixerMode, settings.originalVolume);
      return;
    }

    if (active.segmentId === this.lastPlayedSegmentId) return;
    this.lastPlayedSegmentId = active.segmentId;
    this.currentDriftMs = Math.round(currentTimeMs - active.startTimeMs);

    const textToSpeak = active.translatedText || active.originalText;
    if (!textToSpeak) return;

    const adapter = createTTSAdapter(settings.ttsProvider);
    if (adapter.id === 'web-speech') {
      this.playWebSpeech(textToSpeak, settings, playbackRate);
      return;
    }

    const cacheKey = `${active.videoId}:${active.segmentId}:${settings.targetLanguage}:${settings.ttsProvider}:${settings.voiceProfile.voiceId}:${settings.voiceProfile.rate}`;
    let cached = await cacheManager.getAudio(cacheKey);
    if (!cached) {
      this.abortController = new AbortController();
      const res = await adapter.synthesize({
        text: textToSpeak,
        language: settings.targetLanguage,
        voiceId: settings.voiceProfile.voiceId,
        rate: settings.voiceProfile.rate * playbackRate,
        pitch: settings.voiceProfile.pitch,
        apiKey: settings.apiKeys[settings.ttsProvider],
        endpointUrl: settings.customEndpoints.piperUrl,
        signal: this.abortController.signal,
      });
      if (res.audioBuffer) {
        costTracker.recordTTS(settings.ttsProvider, textToSpeak.length);
        await cacheManager.setAudio(
          cacheKey,
          active.videoId,
          res.audioBuffer,
          res.mimeType,
          res.durationMs,
        );
        cached = await cacheManager.getAudio(cacheKey);
      }
    } else {
      costTracker.recordCacheHit();
    }

    if (cached?.audioBuffer) {
      await this.playArrayBuffer(cached.audioBuffer, settings, playbackRate);
    }
  }

  private playWebSpeech(text: string, settings: ExtensionSettings, playbackRate: number): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = settings.targetLanguage;
    utter.rate = Math.min(2.5, Math.max(0.5, settings.voiceProfile.rate * playbackRate));
    utter.pitch = settings.voiceProfile.pitch;
    utter.volume = settings.dubVolume / 100;
    utter.onstart = () =>
      audioMixer.setDucking(true, settings.audioMixerMode, settings.originalVolume);
    utter.onend = () =>
      audioMixer.setDucking(false, settings.audioMixerMode, settings.originalVolume);
    window.speechSynthesis.speak(utter);
  }

  private async playArrayBuffer(
    buffer: ArrayBuffer,
    settings: ExtensionSettings,
    playbackRate: number,
  ): Promise<void> {
    const ctx = this.ensureContext();
    const decoded = await ctx.decodeAudioData(buffer.slice(0));
    const source = ctx.createBufferSource();
    source.buffer = decoded;
    source.playbackRate.value = playbackRate;

    const gain = ctx.createGain();
    gain.gain.value = settings.dubVolume / 100;
    source.connect(gain);
    gain.connect(ctx.destination);

    audioMixer.setDucking(true, settings.audioMixerMode, settings.originalVolume);
    source.onended = () => {
      audioMixer.setDucking(false, settings.audioMixerMode, settings.originalVolume);
    };
    this.activeSource = source;
    source.start(0);
  }
}

export const audioSyncEngine = new AudioSyncEngine();
