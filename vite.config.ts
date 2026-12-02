/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// base måste matcha repots namn för GitHub Pages: https://stohl.github.io/odla2/
export default defineConfig({
  base: '/odla2/',
  plugins: [react(), tailwindcss()],
  test: {
    environment: 'node',
  },
})
