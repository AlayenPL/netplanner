import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vitest/config'

// Konfiguracja Vite: React + Tailwind.
// `base: './'` pozwala hostować zbudowaną aplikację w dowolnym katalogu (np. GitHub Pages).
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
})
