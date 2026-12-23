import { useTranslation } from 'react-i18next';
import { useExtensionStore } from '@/stores/useExtensionStore';
import { cacheManager } from '@/core/cache';
import type { OperatingMode, TranslationProviderId, TTSProviderId } from '@/types';

export default function App() {
  const { t } = useTranslation();
  const { settings, updateSettings } = useExtensionStore();

  return (
    <div className="max-w-3xl mx-auto p-8 space-y-6">
      <header className="border-b border-[#2e323a] pb-4">
        <h1 className="text-2xl font-bold flex items-center gap-3">
          <span className="w-4 h-4 rounded-full bg-[#e53935]" />
          Giraffe AI Video Translator — {t('settings')}
        </h1>
      </header>

      <section className="bg-[#1b1d21] p-5 rounded-xl border border-[#2e323a] space-y-4">
        <h2 className="text-lg font-semibold">Működési mód / Operating Mode</h2>
        <select
          value={settings.operatingMode}
          onChange={(e) => updateSettings({ operatingMode: e.target.value as OperatingMode })}
          className="w-full bg-[#111214] border border-[#2e323a] rounded-lg px-3 py-2"
        >
          <option value="free_local">{t('modeFreeLocal')}</option>
          <option value="hybrid">{t('modeHybrid')}</option>
          <option value="premium_ai">{t('modePremium')}</option>
        </select>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm text-gray-400 mb-1">Translation Provider</label>
            <select
              value={settings.translationProvider}
              onChange={(e) =>
                updateSettings({ translationProvider: e.target.value as TranslationProviderId })
              }
              className="w-full bg-[#111214] border border-[#2e323a] rounded-lg px-3 py-2"
            >
              <option value="libretranslate">LibreTranslate (Free/Local)</option>
              <option value="ollama">Ollama (Local)</option>
              <option value="openai">OpenAI</option>
              <option value="gemini">Gemini</option>
              <option value="deepl">DeepL</option>
              <option value="openai-compatible">OpenAI-Compatible</option>
            </select>
          </div>

          <div>
            <label className="block text-sm text-gray-400 mb-1">TTS Provider</label>
            <select
              value={settings.ttsProvider}
              onChange={(e) => updateSettings({ ttsProvider: e.target.value as TTSProviderId })}
              className="w-full bg-[#111214] border border-[#2e323a] rounded-lg px-3 py-2"
            >
              <option value="web-speech">Web Speech API (Free)</option>
              <option value="piper-local">Piper TTS (Local)</option>
              <option value="openai-tts">OpenAI TTS</option>
              <option value="elevenlabs">ElevenLabs</option>
            </select>
          </div>
        </div>
      </section>

      <section className="bg-[#1b1d21] p-5 rounded-xl border border-[#2e323a] flex items-center justify-between">
        <div>
          <h2 className="font-semibold">{t('clearCache')}</h2>
          <p className="text-sm text-gray-400">IndexedDB subtitle, translation & audio cache</p>
        </div>
        <button
          onClick={() => void cacheManager.clearAll()}
          className="px-4 py-2 bg-[#e53935] hover:bg-[#d32f2f] rounded-lg text-sm font-medium"
        >
          {t('clearCache')}
        </button>
      </section>
    </div>
  );
}
