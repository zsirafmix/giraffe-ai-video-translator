import type { TTSProviderId } from '@/types';

export interface TTSSynthesizeRequest {
  text: string;
  language: string;
  voiceId: string;
  rate: number;
  pitch: number;
  apiKey?: string;
  endpointUrl?: string;
  signal?: AbortSignal;
}

export interface TTSSynthesizeResult {
  audioBuffer?: ArrayBuffer;
  mimeType: string;
  durationMs: number;
  isWebSpeech?: boolean;
}

export interface TTSAdapter {
  readonly id: TTSProviderId;
  readonly isFreeOrLocal: boolean;
  synthesize(req: TTSSynthesizeRequest): Promise<TTSSynthesizeResult>;
}
