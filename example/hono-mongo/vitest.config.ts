import { defineConfig } from 'vitest/config'

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    testTimeout: 60_000,
    fileParallelism: false,
    setupFiles: ['dotenv/config']
  }
})
