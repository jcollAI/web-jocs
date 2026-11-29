import { defineConfig, devices } from '@playwright/test';

const baseURL=process.env.PLAYWRIGHT_BASE_URL??'http://localhost:3000';
export default defineConfig({
  testDir:'tests/e2e',
  timeout:30000,
  expect:{timeout:6500},
  fullyParallel:true,
  forbidOnly:Boolean(process.env.CI),
  retries:process.env.CI?1:0,
  workers:process.env.CI?2:3,
  use:{
    ...devices['Desktop Chrome'], baseURL, trace:'retain-on-failure',
    launchOptions:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:undefined,
  },
  webServer:process.env.PLAYWRIGHT_BASE_URL?undefined:{
    command:'npm run start -- --hostname 0.0.0.0 --port 3000',url:baseURL+'/en',reuseExistingServer:!process.env.CI,timeout:90000,
  },
});
