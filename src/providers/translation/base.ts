import type { TranslationMode, TranslationProviderId } from '@/types';

export interface TranslationBatchItem {
  segmentId: string;
  text: string;
  durationMs: number;
}

export interface TranslationRequest {
  items: TranslationBatchItem[];
  sourceLanguage: string;
  targetLanguage: string;
  mode: TranslationMode;
  model: string;
  apiKey?: string;
  endpointUrl?: string;
  signal?: AbortSignal;
}

export interface TranslationResponse {
  translations: Record<string, string>;
  tokensUsed?: number;
}

export interface TranslationAdapter {
  readonly id: TranslationProviderId;
  readonly isFreeOrLocal: boolean;
  translateBatch(req: TranslationRequest): Promise<TranslationResponse>;
}
