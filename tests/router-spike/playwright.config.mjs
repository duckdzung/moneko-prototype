import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir:'.',testMatch:'router-spike.spec.mjs',workers:1,timeout:30000,
  reporter:'list',use:{headless:true},
  webServer:{command:'node node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port 4175 --strictPort',url:'http://127.0.0.1:4175',reuseExistingServer:false}
});
