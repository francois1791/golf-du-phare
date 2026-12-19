// Réglages des tests dans le navigateur (Playwright).
// Chromium tourne partout ; WebKit (le moteur de Safari) se lance sur le Mac : « npx playwright install webkit » une fois.
import { defineConfig, devices } from '@playwright/test';

const PORT = +(process.env.TEE_PORT || 8765);
const IPHONE = devices['iPhone 15']; // 393 × 852 points, écran tactile
const { defaultBrowserType, ...iphone } = IPHONE;

export default defineConfig({
  testDir: 'e2e',
  outputDir: 'resultats',
  timeout: 180_000,
  expect: { timeout: 20_000 },
  fullyParallel: false,
  workers: +(process.env.TEE_WORKERS || 2),
  retries: 0,
  reporter: [['list'], ['html', { outputFolder: 'rapport-playwright', open: 'never' }]],
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    locale: 'fr-FR',
    timezoneId: 'Europe/Paris',
    permissions: ['geolocation'],
    geolocation: { latitude: 43.49178, longitude: -1.54502, accuracy: 5 }, // club-house du Golf du Phare
    serviceWorkers: 'block',   // les tests hors ligne le réactivent
    screenshot: 'only-on-failure',
    trace: 'off',
  },
  projects: [
    { name: 'chromium', use: { ...iphone, browserName: 'chromium', deviceScaleFactor: 1,
      launchOptions: { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] } } },
    { name: 'webkit', use: { ...IPHONE } },
  ],
  webServer: { command: 'node outils/serveur.mjs', url: `http://127.0.0.1:${PORT}/beta/`, reuseExistingServer: true, timeout: 20_000 },
});
