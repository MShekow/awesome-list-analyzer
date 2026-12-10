import { resolve } from 'node:path';
import { defineConfig } from 'wxt';

export default defineConfig({
  modules: ['@wxt-dev/auto-icons'],
  autoIcons: { baseIconPath: resolve('logo.svg'), developmentIndicator: false },
  manifestVersion: 3,
  zip: {
    includeSources: [
      'entrypoints',
      'lib',
      'logo.svg',
      'package.json',
      'pnpm-lock.yaml',
      'tsconfig.json',
      'wxt.config.ts',
      'README.md',
      'LICENSE',
    ],
    excludeSources: ['**/*.test.ts'],
  },
  manifest: {
    name: 'Awesome-List Analyzer',
    short_name: 'Awesome Analyzer',
    description: 'Easily identify popular and healthy projects on awesome-list pages.',
    action: { default_title: 'Analyze this awesome list' },
    permissions: ['storage', 'activeTab', 'scripting'],
    browser_specific_settings: {
      gecko: {
        id: 'ala@awesome-list-analyzer.local',
        strict_min_version: '140.0',
        data_collection_permissions: { required: ['authenticationInfo', 'websiteContent'] },
      },
      gecko_android: { strict_min_version: '142.0' },
    } as any,
    host_permissions: ['https://api.github.com/*'],
    homepage_url: "https://github.com/MShekow/awesome-list-analyzer"
  },
});
