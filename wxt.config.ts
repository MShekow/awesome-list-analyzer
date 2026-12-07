import { defineConfig } from 'wxt';

export default defineConfig({
  manifestVersion: 3,
  manifest: {
    name: 'Awesome-List Analyzer',
    description: 'Mark stale and popular repos on awesome-list pages.',
    action: { default_title: 'Analyze this awesome list' },
    permissions: ['storage', 'activeTab', 'scripting'],
    browser_specific_settings: {
      gecko: { id: 'ala@awesome-list-analyzer.local', data_collection_permissions: { required: ['none'] } },
    } as any,
    host_permissions: ['https://api.github.com/*'],
  },
});
