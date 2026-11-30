import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import basicSsl from '@vitejs/plugin-basic-ssl'

// HTTPS=1 npm run dev:https  -> sertifikat self-signed, perlu buat sensor di HP
export default defineConfig({
  // GitHub Pages project site: BASE_PATH=/heads-up/ npm run build
  base: process.env.BASE_PATH || '/',
  plugins: [react(), tailwindcss(), ...(process.env.HTTPS === '1' ? [basicSsl()] : [])],
  // allowedHosts: true supaya bisa diakses lewat tunnel (cloudflared/ngrok)
  server: { host: true, port: 5173, allowedHosts: true },
  preview: { host: true, port: 4173, allowedHosts: true },
})
