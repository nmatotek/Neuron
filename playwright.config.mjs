import { devices } from '@playwright/test';

// Every edition's layout runs in Chromium. The web copy (GitHub Pages) also runs in WebKit set up as
// an iPhone, since Safari's engine is what iPhones use.
export default {
  testDir: 'tests', timeout: 60000, outputDir: process.env.PW_OUT || 'test-results',
  projects: [
    { name: 'chromium', testMatch: /(layout|web)\.spec\.mjs/, use: { browserName: 'chromium' } },
    { name: 'iphone-webkit', testMatch: /web\.spec\.mjs/, use: { ...devices['iPhone 13'] } },
  ],
};
