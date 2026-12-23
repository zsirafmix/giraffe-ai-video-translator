import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

const resources = {
  hu: {
    translation: {
      appName: 'Giraffe AI Video Translator',
      sourceLanguage: 'Forrásnyelv',
      targetLanguage: 'Célnyelv',
      subtitles: 'Feliratok',
      bilingualMode: 'Kétnyelvű mód',
      aiDubbing: 'AI Szinkron',
      voice: 'Hang',
      originalVolume: 'Eredeti hangerő',
      dubVolume: 'Szinkron hangerő',
      transcript: 'Átirat',
      export: 'Exportálás',
      settings: 'Beállítások',
      searchPlaceholder: 'Keresés az átiratban...',
      autoFollow: 'Automatikus követés',
      noSubtitles: 'Ehhez a videóhoz nem érhető el felirat.',
      loadingSubtitles: 'Feliratok betöltése...',
      translating: 'Fordítás folyamatban...',
      clearCache: 'Gyorsítótár törlése',
      modeFreeLocal: 'Ingyenes / Helyi',
      modeHybrid: 'Hibrid',
      modePremium: 'Prémium AI',
      summarize: 'Videó összefoglalása',
    },
  },
  en: {
    translation: {
      appName: 'Giraffe AI Video Translator',
      sourceLanguage: 'Source Language',
      targetLanguage: 'Target Language',
      subtitles: 'Subtitles',
      bilingualMode: 'Bilingual Mode',
      aiDubbing: 'AI Dubbing',
      voice: 'Voice',
      originalVolume: 'Original Volume',
      dubVolume: 'Dub Volume',
      transcript: 'Transcript',
      export: 'Export',
      settings: 'Settings',
      searchPlaceholder: 'Search transcript...',
      autoFollow: 'Auto-follow',
      noSubtitles: 'No subtitles available for this video.',
      loadingSubtitles: 'Loading subtitles...',
      translating: 'Translating...',
      clearCache: 'Clear Cache',
      modeFreeLocal: 'Free / Local',
      modeHybrid: 'Hybrid',
      modePremium: 'Premium AI',
      summarize: 'Summarize Video',
    },
  },
};

i18n.use(initReactI18next).init({
  resources,
  lng: 'hu',
  fallbackLng: 'en',
  interpolation: {
    escapeValue: false,
  },
});

export default i18n;
