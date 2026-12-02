/// <reference types="vitest/config" />
import { readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// The app reads the original COBOL sources from the repository root, one level up. The dev
// server may serve only those files (the ones src/lib/sources.ts imports), not the whole checkout.
const repoRoot = resolve(import.meta.dirname, '..')
const exampleSources = readdirSync(repoRoot, { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && !entry.name.startsWith('.') && entry.name !== 'react-app')
  .flatMap((dir) =>
    readdirSync(resolve(repoRoot, dir.name))
      .filter((file) => /\.(cbl|sql|txt)$/.test(file))
      .map((file) => resolve(repoRoot, dir.name, file)),
  )

export default defineConfig({
  base: './',
  plugins: [react()],
  server: {
    fs: { allow: [import.meta.dirname, ...exampleSources] },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    css: false,
  },
})
