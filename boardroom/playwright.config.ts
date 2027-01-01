import { defineConfig } from '@playwright/test';

export default defineConfig({ testDir: 'test/e2e', fullyParallel: true, workers: 4, outputDir: 'test-results', reporter: 'list' });
