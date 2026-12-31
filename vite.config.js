import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
export default defineConfig({ plugins: [react(), VitePWA({
  registerType: 'autoUpdate', includeAssets: ['icon.svg'],
  manifest: { name: 'Tijuana Alerta 664', short_name: 'Alerta 664', lang: 'es-MX', display: 'standalone',
    theme_color: '#12283a', background_color: '#f4f6f7', icons: [{ src: 'icon.svg', sizes: 'any', type: 'image/svg+xml' }] }
})] })
