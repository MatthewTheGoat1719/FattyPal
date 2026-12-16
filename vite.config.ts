import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  define: { __APP_VERSION__: JSON.stringify(process.env.npm_package_version) },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      // bls.json hoort erbij, zodat zoeken ook zonder internet werkt; het is groter dan de standaardgrens van 2 MB.
      workbox: { globPatterns: ['**/*.{js,css,html,png,json,wasm,webmanifest}'], maximumFileSizeToCacheInBytes: 8 * 1024 * 1024 },
      manifest: {
        name: 'FattyPal',
        short_name: 'FattyPal',
        lang: 'nl',
        display: 'standalone',
        start_url: '/',
        background_color: '#f4f4f6',
        theme_color: '#f4f4f6',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
        ],
      },
    }),
  ],
})
