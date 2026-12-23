import { defineConfig } from 'wxt';
import tailwindcss from '@tailwindcss/vite';
import { resolve } from 'path';

export default defineConfig({
  srcDir: 'src',
  modules: ['@wxt-dev/module-react'],
  alias: {
    '@': resolve(__dirname, 'src'),
  },
  vite: () => ({
    plugins: [tailwindcss() as any],
  }),
  manifest: ({ browser }) => ({
    name: '__MSG_extName__',
    description: '__MSG_extDescription__',
    default_locale: 'en',
    permissions: ['storage', 'activeTab'],
    host_permissions: [
      'https://www.youtube.com/*',
      'https://youtube.com/*',
      'https://m.youtube.com/*',
      'https://*.googlevideo.com/*',
    ],
    icons: {
      16: 'icon/16.png',
      32: 'icon/32.png',
      48: 'icon/48.png',
      128: 'icon/128.png',
    },
    ...(browser === 'firefox'
      ? {
          browser_specific_settings: {
            gecko: {
              id: 'giraffe-ai-translator@giraffe.dev',
              strict_min_version: '121.0',
            },
          },
        }
      : {}),
  }),
});
