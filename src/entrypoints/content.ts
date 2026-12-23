import { defineContentScript } from 'wxt/sandbox';
import { extractYouTubeVideoId, isYouTubeAdPlaying } from '@/integrations/youtube';
import { audioSyncEngine } from '@/core/audio-sync';
import { audioMixer } from '@/core/audio-mixer';
import { useExtensionStore } from '@/stores/useExtensionStore';

export default defineContentScript({
  matches: ['https://www.youtube.com/*', 'https://youtube.com/*', 'https://m.youtube.com/*'],
  main() {
    let lastUrl = location.href;

    const handleNavigation = () => {
      audioSyncEngine.stopAll();
      audioMixer.restoreOriginal();
      const { videoId, isShorts } = extractYouTubeVideoId(location.href);
      const title = document.title.replace(/ - YouTube$/, '');
      useExtensionStore.getState().setVideoContext(videoId, title, isShorts);
    };

    handleNavigation();

    // Listen to YouTube SPA navigation events
    window.addEventListener('yt-navigate-finish', handleNavigation);

    // Fallback URL observer for Shorts & dynamic transitions
    const observer = new MutationObserver(() => {
      if (location.href !== lastUrl) {
        lastUrl = location.href;
        handleNavigation();
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });

    // Attach to video element timeupdate
    setInterval(() => {
      const video = document.querySelector('video');
      if (!video) return;
      const state = useExtensionStore.getState();
      const timeMs = Math.round(video.currentTime * 1000);
      state.setCurrentTimeMs(timeMs);

      if (state.dubbingEnabled && !video.paused && !isYouTubeAdPlaying()) {
        audioMixer.attachVideo(video);
        void audioSyncEngine.syncToTime(
          timeMs,
          video.playbackRate,
          state.segments,
          state.settings,
        );
      }
    }, 150);
  },
});
