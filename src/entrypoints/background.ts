import { defineBackground } from 'wxt/sandbox';
import { browser } from 'wxt/browser';

export default defineBackground(() => {
  browser.runtime.onMessage.addListener((message: unknown, _sender, sendResponse) => {
    const msg = message as { type?: string } | null;
    if (msg?.type === 'GET_STATUS') {
      sendResponse({ ok: true, version: '1.0.0' });
    }
    return true;
  });
});
