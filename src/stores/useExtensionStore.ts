import { create } from 'zustand';
import type { ExtensionSettings, SubtitleSegment, SubtitleTrackInfo } from '@/types';

export const DEFAULT_SETTINGS: ExtensionSettings = {
  operatingMode: 'free_local',
  uiLanguage: 'hu',
  theme: 'dark',
  targetLanguage: 'hu',
  translationProvider: 'libretranslate',
  translationModel: 'llama3.2',
  translationMode: 'natural',
  ttsProvider: 'web-speech',
  voiceProfile: {
    provider: 'web-speech',
    voiceId: 'default',
    voiceName: 'Default',
    rate: 1.0,
    pitch: 1.0,
    volume: 100,
  },
  subtitleDisplayMode: 'bilingual',
  subtitleStyle: {
    fontSize: 20,
    fontFamily: 'Inter, system-ui, sans-serif',
    textColor: '#ffffff',
    backgroundColor: '#111214',
    backgroundOpacity: 0.78,
    textShadow: true,
    outline: true,
    lineHeight: 1.35,
    position: 'bottom',
    maxLineLength: 60,
  },
  audioMixerMode: 'auto_ducking',
  originalVolume: 100,
  dubVolume: 100,
  preloadAheadSeconds: 45,
  maxCacheSizeMb: 250,
  dailyCostLimitUsd: 2.0,
  monthlyCostLimitUsd: 20.0,
  maxAutoVideoDurationMinutes: 120,
  fallbackToLocalOnLimit: true,
  allowPaidApis: false,
  debugMode: false,
  apiKeys: {},
  customEndpoints: {
    ollamaUrl: 'http://localhost:11434',
    libreTranslateUrl: 'http://localhost:5000',
    piperUrl: 'http://localhost:5002',
    openaiCompatibleUrl: 'http://localhost:8080/v1',
  },
};

interface ExtensionState {
  settings: ExtensionSettings;
  videoId: string | null;
  videoTitle: string;
  isShorts: boolean;
  tracks: SubtitleTrackInfo[];
  segments: SubtitleSegment[];
  subtitlesEnabled: boolean;
  dubbingEnabled: boolean;
  transcriptOpen: boolean;
  currentTimeMs: number;
  statusMessage: string | null;
  updateSettings: (partial: Partial<ExtensionSettings>) => void;
  setVideoContext: (videoId: string | null, title: string, isShorts: boolean) => void;
  setTracks: (tracks: SubtitleTrackInfo[]) => void;
  setSegments: (segments: SubtitleSegment[]) => void;
  setSubtitlesEnabled: (enabled: boolean) => void;
  setDubbingEnabled: (enabled: boolean) => void;
  setTranscriptOpen: (open: boolean) => void;
  setCurrentTimeMs: (ms: number) => void;
  setStatusMessage: (msg: string | null) => void;
}

export const useExtensionStore = create<ExtensionState>((set) => ({
  settings: DEFAULT_SETTINGS,
  videoId: null,
  videoTitle: '',
  isShorts: false,
  tracks: [],
  segments: [],
  subtitlesEnabled: true,
  dubbingEnabled: false,
  transcriptOpen: false,
  currentTimeMs: 0,
  statusMessage: null,
  updateSettings: (partial) =>
    set((state) => ({ settings: { ...state.settings, ...partial } })),
  setVideoContext: (videoId, videoTitle, isShorts) =>
    set({ videoId, videoTitle, isShorts }),
  setTracks: (tracks) => set({ tracks }),
  setSegments: (segments) => set({ segments }),
  setSubtitlesEnabled: (subtitlesEnabled) => set({ subtitlesEnabled }),
  setDubbingEnabled: (dubbingEnabled) => set({ dubbingEnabled }),
  setTranscriptOpen: (transcriptOpen) => set({ transcriptOpen }),
  setCurrentTimeMs: (currentTimeMs) => set({ currentTimeMs }),
  setStatusMessage: (statusMessage) => set({ statusMessage }),
}));
