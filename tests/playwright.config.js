// Testy běží proti statickému serveru nad složkou s aplikací (o úroveň výš).
const { defineConfig, devices } = require('@playwright/test');

module.exports = defineConfig({
  testDir: '.',
  timeout: 60_000,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: 'http://localhost:8123', trace: 'off' },
  webServer: {
    command: 'python3 -m http.server 8123 --directory ..',
    url: 'http://localhost:8123/index.html',
    reuseExistingServer: !process.env.CI,
  },
  projects: [
    { name: 'pocitac', use: { ...devices['Desktop Chrome'] } },
    { name: 'telefon', use: { ...devices['Pixel 7'] } },
  ],
});
