import type { AudioMixerMode } from '@/types';

export class AudioMixer {
  private originalSavedVolume: number | null = null;
  private videoElement: HTMLVideoElement | null = null;
  private isDucking = false;

  attachVideo(video: HTMLVideoElement): void {
    this.videoElement = video;
    if (this.originalSavedVolume === null) {
      this.originalSavedVolume = video.volume;
    }
  }

  applyMix(mode: AudioMixerMode, originalVolPct: number, _dubVolPct: number): void {
    if (!this.videoElement) return;
    const baseVol = Math.max(0, Math.min(1, originalVolPct / 100));

    switch (mode) {
      case 'original_only':
        this.videoElement.volume = this.originalSavedVolume ?? 1;
        break;
      case 'dub_only':
        this.videoElement.volume = 0;
        break;
      case 'ducked_original':
        this.videoElement.volume = Math.min(baseVol, 0.2);
        break;
      case 'auto_ducking':
        this.videoElement.volume = this.isDucking ? Math.min(baseVol, 0.18) : baseVol;
        break;
      case 'custom_mix':
        this.videoElement.volume = baseVol;
        break;
    }
  }

  setDucking(active: boolean, mode: AudioMixerMode, originalVolPct: number): void {
    this.isDucking = active;
    if (mode === 'auto_ducking') {
      this.applyMix(mode, originalVolPct, 100);
    }
  }

  restoreOriginal(): void {
    if (this.videoElement && this.originalSavedVolume !== null) {
      this.videoElement.volume = this.originalSavedVolume;
    }
    this.originalSavedVolume = null;
    this.isDucking = false;
  }
}

export const audioMixer = new AudioMixer();
