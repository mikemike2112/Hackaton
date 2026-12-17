import { existsSync, readFileSync } from 'node:fs'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// HTTPS solo se i certificati mkcert esistono (scripts/certs.ps1)
const cert = '../certs/localhost.pem'
const key = '../certs/localhost-key.pem'
const https = existsSync(cert) && existsSync(key)
  ? { cert: readFileSync(cert), key: readFileSync(key) }
  : undefined

export default defineConfig({
  plugins: [react(), tailwindcss()],
  envDir: '..',
  server: {
    port: 5173,
    host: true, // raggiungibile dal LAN
    https,
    // Docker su Windows: i bind mount non emettono eventi file → polling
    watch: process.env.DOCKER === 'true' ? { usePolling: true } : undefined,
  },
})
