import type { TTSAdapter, TTSSynthesizeRequest, TTSSynthesizeResult } from './base';

export class WebSpeechTTSAdapter implements TTSAdapter {
  readonly id = 'web-speech' as const;
  readonly isFreeOrLocal = true;

  async synthesize(req: TTSSynthesizeRequest): Promise<TTSSynthesizeResult> {
    // Web Speech API synthesizes directly at playback time; estimate duration
    const words = req.text.trim().split(/\s+/).length;
    const estimatedMs = Math.max(800, Math.round((words / (2.5 * req.rate)) * 1000));
    return {
      mimeType: 'audio/webspeech',
      durationMs: estimatedMs,
      isWebSpeech: true,
    };
  }
}

export class OpenAITTSAdapter implements TTSAdapter {
  readonly id = 'openai-tts' as const;
  readonly isFreeOrLocal = false;

  async synthesize(req: TTSSynthesizeRequest): Promise<TTSSynthesizeResult> {
    const res = await fetch('https://api.openai.com/v1/audio/speech', {
      method: 'POST',
      signal: req.signal,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${req.apiKey ?? ''}`,
      },
      body: JSON.stringify({
        model: 'tts-1',
        input: req.text,
        voice: req.voiceId || 'alloy',
        speed: Math.min(4.0, Math.max(0.25, req.rate)),
        response_format: 'mp3',
      }),
    });
    if (!res.ok) throw new Error(`OpenAI TTS failed: ${res.status}`);
    const audioBuffer = await res.arrayBuffer();
    return { audioBuffer, mimeType: 'audio/mpeg', durationMs: 0 };
  }
}

export class ElevenLabsTTSAdapter implements TTSAdapter {
  readonly id = 'elevenlabs' as const;
  readonly isFreeOrLocal = false;

  async synthesize(req: TTSSynthesizeRequest): Promise<TTSSynthesizeResult> {
    const voiceId = req.voiceId || '21m00Tcm4TlvDq8ikWAM';
    const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`, {
      method: 'POST',
      signal: req.signal,
      headers: {
        'Content-Type': 'application/json',
        'xi-api-key': req.apiKey ?? '',
      },
      body: JSON.stringify({
        text: req.text,
        model_id: 'eleven_multilingual_v2',
      }),
    });
    if (!res.ok) throw new Error(`ElevenLabs TTS failed: ${res.status}`);
    const audioBuffer = await res.arrayBuffer();
    return { audioBuffer, mimeType: 'audio/mpeg', durationMs: 0 };
  }
}

export class PiperLocalTTSAdapter implements TTSAdapter {
  readonly id = 'piper-local' as const;
  readonly isFreeOrLocal = true;

  async synthesize(req: TTSSynthesizeRequest): Promise<TTSSynthesizeResult> {
    const baseUrl = req.endpointUrl || 'http://localhost:5002';
    const res = await fetch(`${baseUrl}/api/tts`, {
      method: 'POST',
      signal: req.signal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: req.text, voice: req.voiceId }),
    });
    if (!res.ok) throw new Error(`Piper TTS failed: ${res.status}`);
    const audioBuffer = await res.arrayBuffer();
    return { audioBuffer, mimeType: 'audio/wav', durationMs: 0 };
  }
}

export function createTTSAdapter(id: string): TTSAdapter {
  switch (id) {
    case 'openai-tts':
      return new OpenAITTSAdapter();
    case 'elevenlabs':
      return new ElevenLabsTTSAdapter();
    case 'piper-local':
      return new PiperLocalTTSAdapter();
    case 'web-speech':
    default:
      return new WebSpeechTTSAdapter();
  }
}
