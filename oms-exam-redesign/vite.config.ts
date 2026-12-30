import { defineConfig } from 'vite'
import tailwindcss from 'tailwindcss'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))

export default defineConfig({
  root: HERE,
  base: './',
  plugins: [],
  esbuild: {
    jsx: 'automatic',
  },
  resolve: {
    alias: {
      '@': path.resolve(HERE, 'src'),
    },
  },
  css: {
    postcss: {
      plugins: [tailwindcss({ config: path.resolve(HERE, 'tailwind.config.cjs') })],
    },
  },
  server: {
    host: '127.0.0.1',
    port: 4173,
    strictPort: true,
  },
  preview: {
    host: '127.0.0.1',
    port: 4173,
    strictPort: true,
  },
})
