/// <reference types="vitest/config" />
import { realpathSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

/**
 * The folder as it is really spelled on the disk. Windows opens d:\projects and D:\Projects alike, but for Vite they are
 * two folders: React would be loaded twice, and the page would stay blank.
 */
const ROOT = realpathSync.native(fileURLToPath(new URL('.', import.meta.url)));

const BACKEND_URL = 'http://localhost:8080';

const API_PREFIXES = [
  '/authentication',
  '/users',
  '/accounts',
  '/cards',
  '/payments',
  '/bill-payments',
  '/receipts',
  '/exchange',
  '/exchange-rates',
  '/savings',
  '/cashback',
  '/credit-line',
  '/credit-applications',
  '/business',
  '/tax',
  '/notifications',
  '/support',
  '/admin',
];

export default defineConfig({
  root: ROOT,
  base: '/app/',
  plugins: [react()],
  resolve: {
    alias: {
      '@': join(ROOT, 'src'),
    },
  },
  server: {
    port: 5173,
    proxy: Object.fromEntries(API_PREFIXES.map((prefix) => [prefix, BACKEND_URL])),
  },
  build: {
    outDir: '../src/main/resources/static/app',
    emptyOutDir: true,
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    css: { modules: { classNameStrategy: 'non-scoped' } },
  },
});
