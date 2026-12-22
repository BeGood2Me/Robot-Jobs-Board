import path from 'node:path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: {
      '@robot-jobs-board/config': path.resolve(__dirname, '../config/src/index.ts'),
      '@robot-jobs-board/config/paid-posting': path.resolve(__dirname, '../config/src/paid-posting.ts'),
    },
  },
});