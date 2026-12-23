import { useEffect } from 'react';
import { browser } from 'wxt/browser';
import { useTranslation } from 'react-i18next';
import { Languages, Volume2, Subtitles, FileText, Settings } from 'lucide-react';
import { useExtensionStore } from '@/stores/useExtensionStore';

async function sendToActiveTab(message: { type: string; payload?: Record<string, unknown> }) {
  try {
    const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
    if (tab?.id) {
      return await browser.tabs.sendMessage(tab.id, message);
    }
  } catch {
    // Active tab may not be YouTube
  }
  return null;
}

export default function App() {
  const { t } = useTranslation();
  const {
    settings,
    subtitlesEnabled,
    dubbingEnabled,
    setSubtitlesEnabled,
    setDubbingEnabled,
    updateSettings,
  } = useExtensionStore();

  useEffect(() => {
    void sendToActiveTab({ type: 'GET_STATE' }).then((res: unknown) => {
      const data = res as {
        subtitlesEnabled?: boolean;
        dubbingEnabled?: boolean;
        settings?: Partial<typeof settings>;
      } | null;
      if (!data) return;
      if (typeof data.subtitlesEnabled === 'boolean') setSubtitlesEnabled(data.subtitlesEnabled);
      if (typeof data.dubbingEnabled === 'boolean') setDubbingEnabled(data.dubbingEnabled);
      if (data.settings) updateSettings(data.settings);
    });
  }, [setDubbingEnabled, setSubtitlesEnabled, updateSettings]);

  return (
    <div className="p-4 space-y-4 bg-[#111214] text-gray-100">
      <header className="flex items-center justify-between border-b border-[#2e323a] pb-3">
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-[#e53935]" />
          <h1 className="font-semibold text-sm tracking-wide">Giraffe AI Translator</h1>
        </div>
        <button
          onClick={() => browser.runtime.openOptionsPage()}
          className="p-1.5 rounded-lg hover:bg-[#25282e] text-gray-400 hover:text-white"
          title={t('settings')}
        >
          <Settings className="w-4 h-4" />
        </button>
      </header>

      <div className="space-y-3">
        <div className="flex items-center justify-between bg-[#1b1d21] p-3 rounded-xl border border-[#2e323a]">
          <div className="flex items-center gap-2.5">
            <Subtitles className="w-4 h-4 text-[#e53935]" />
            <span className="text-sm">{t('subtitles')}</span>
          </div>
          <input
            type="checkbox"
            checked={subtitlesEnabled}
            onChange={(e) => {
              const enabled = e.target.checked;
              setSubtitlesEnabled(enabled);
              void sendToActiveTab({ type: 'SET_SUBTITLES_ENABLED', payload: { enabled } });
            }}
            className="accent-[#e53935] w-4 h-4"
          />
        </div>

        <div className="flex items-center justify-between bg-[#1b1d21] p-3 rounded-xl border border-[#2e323a]">
          <div className="flex items-center gap-2.5">
            <Volume2 className="w-4 h-4 text-[#e53935]" />
            <span className="text-sm">{t('aiDubbing')}</span>
          </div>
          <input
            type="checkbox"
            checked={dubbingEnabled}
            onChange={(e) => {
              const enabled = e.target.checked;
              setDubbingEnabled(enabled);
              void sendToActiveTab({ type: 'SET_DUBBING_ENABLED', payload: { enabled } });
            }}
            className="accent-[#e53935] w-4 h-4"
          />
        </div>

        <div className="bg-[#1b1d21] p-3 rounded-xl border border-[#2e323a] space-y-2">
          <label className="flex items-center gap-2 text-xs text-gray-400">
            <Languages className="w-3.5 h-3.5" />
            {t('targetLanguage')}
          </label>
          <select
            value={settings.targetLanguage}
            onChange={(e) => {
              const targetLanguage = e.target.value;
              updateSettings({ targetLanguage });
              void sendToActiveTab({ type: 'UPDATE_SETTINGS', payload: { targetLanguage } });
            }}
            className="w-full bg-[#111214] border border-[#2e323a] rounded-lg px-2.5 py-1.5 text-sm"
          >
            <option value="hu">Magyar (hu)</option>
            <option value="en">English (en)</option>
            <option value="de">Deutsch (de)</option>
            <option value="fr">Français (fr)</option>
            <option value="es">Español (es)</option>
            <option value="ja">日本語 (ja)</option>
            <option value="ar">العربية (ar)</option>
          </select>
        </div>

        <div className="bg-[#1b1d21] p-3 rounded-xl border border-[#2e323a] space-y-2">
          <div className="flex justify-between text-xs text-gray-400">
            <span>{t('originalVolume')}</span>
            <span>{settings.originalVolume}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={settings.originalVolume}
            onChange={(e) => {
              const originalVolume = Number(e.target.value);
              updateSettings({ originalVolume });
              void sendToActiveTab({ type: 'UPDATE_SETTINGS', payload: { originalVolume } });
            }}
            className="w-full accent-[#e53935]"
          />
        </div>
      </div>

      <footer className="pt-2 border-t border-[#2e323a] flex justify-between items-center text-xs text-gray-400">
        <span className="flex items-center gap-1">
          <FileText className="w-3.5 h-3.5" />
          {settings.operatingMode === 'free_local' ? t('modeFreeLocal') : settings.operatingMode}
        </span>
        <span>v1.0.0</span>
      </footer>
    </div>
  );
}
