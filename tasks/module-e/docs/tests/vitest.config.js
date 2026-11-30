import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['*.test.js'],
    globalSetup: './support/global-setup.js',
    // Все файлы работают с одной базой, поэтому по очереди
    fileParallelism: false,
    testTimeout: 10000,
    hookTimeout: 20000,
  },
});
