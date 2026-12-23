import react from '@vitejs/plugin-react'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import { StartShell } from './src/ui/StartShell'

export default defineConfig({
  define: { __APP_VERSION__: JSON.stringify(process.env.npm_package_version) },
  plugins: [
    react(),
    {
      // Het laadscherm staat al in de pagina zelf, zodat je bij het openen nooit naar een leeg scherm kijkt.
      name: 'laadscherm',
      transformIndexHtml(html) {
        const empty = '<div id="root"></div>'
        if (!html.includes(empty)) throw new Error('index.html: plek voor het laadscherm niet gevonden')
        return html.replace(empty, `<div id="root">${renderToStaticMarkup(createElement(StartShell))}</div>`)
      },
    },
    VitePWA({
      registerType: 'autoUpdate',
      // bls.json en winkel.txt horen erbij, zodat zoeken ook zonder internet werkt; het is groter dan de standaardgrens van 2 MB.
      workbox: { importScripts: ['push.js'], globPatterns: ['**/*.{js,css,html,png,json,wasm,webmanifest,txt,svg}'], maximumFileSizeToCacheInBytes: 12 * 1024 * 1024 },
      manifest: {
        name: 'FattyPal',
        short_name: 'FattyPal',
        lang: 'nl',
        display: 'standalone',
        start_url: '/',
        background_color: '#1f2b3a',
        theme_color: '#1f2b3a',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
        ],
      },
    }),
  ],
})
