import type { CostMetrics } from '@/types';

const PRICING_PER_1M_CHARS: Record<string, number> = {
  openai: 1.5,
  gemini: 0.35,
  deepl: 20.0,
  google: 20.0,
  azure: 10.0,
  libretranslate: 0,
  ollama: 0,
  'openai-compatible': 0,
  'web-speech': 0,
  'piper-local': 0,
  'openai-tts': 15.0,
  elevenlabs: 180.0,
  'azure-speech': 16.0,
  'google-tts': 16.0,
  'amazon-polly': 16.0,
};

export class CostTracker {
  private metrics: CostMetrics;

  constructor(initial?: Partial<CostMetrics>) {
    const today = new Date().toISOString().slice(0, 10);
    this.metrics = {
      translatedCharacters: 0,
      tokensUsed: 0,
      synthesizedCharacters: 0,
      apiCallsCount: 0,
      cacheHitsSavedCalls: 0,
      estimatedSessionCostUsd: 0,
      estimatedDailyCostUsd: 0,
      estimatedMonthlyCostUsd: 0,
      lastResetDate: today,
      ...initial,
    };
  }

  recordTranslation(provider: string, chars: number, tokens = 0): void {
    const cost = (chars / 1_000_000) * (PRICING_PER_1M_CHARS[provider] ?? 0);
    this.metrics.translatedCharacters += chars;
    this.metrics.tokensUsed += tokens;
    this.metrics.apiCallsCount += 1;
    this.metrics.estimatedSessionCostUsd += cost;
    this.metrics.estimatedDailyCostUsd += cost;
    this.metrics.estimatedMonthlyCostUsd += cost;
  }

  recordTTS(provider: string, chars: number): void {
    const cost = (chars / 1_000_000) * (PRICING_PER_1M_CHARS[provider] ?? 0);
    this.metrics.synthesizedCharacters += chars;
    this.metrics.apiCallsCount += 1;
    this.metrics.estimatedSessionCostUsd += cost;
    this.metrics.estimatedDailyCostUsd += cost;
    this.metrics.estimatedMonthlyCostUsd += cost;
  }

  recordCacheHit(): void {
    this.metrics.cacheHitsSavedCalls += 1;
  }

  isWithinLimits(dailyLimitUsd: number, monthlyLimitUsd: number): boolean {
    if (dailyLimitUsd > 0 && this.metrics.estimatedDailyCostUsd >= dailyLimitUsd) return false;
    if (monthlyLimitUsd > 0 && this.metrics.estimatedMonthlyCostUsd >= monthlyLimitUsd) return false;
    return true;
  }

  getMetrics(): CostMetrics {
    return { ...this.metrics };
  }

  resetSession(): void {
    this.metrics.estimatedSessionCostUsd = 0;
  }
}

export const costTracker = new CostTracker();
