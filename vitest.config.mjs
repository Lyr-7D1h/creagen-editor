import path from 'path'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'jsdom',
    globals: true,
  },
  resolve: {
    alias: {
      '@ui': path.resolve(import.meta.dirname, 'src/ui'),
    },
  },
  define: {
    CREAGEN_LOG_LEVEL: 4,
  },
})
