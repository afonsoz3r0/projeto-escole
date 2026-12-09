import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Em desenvolvimento o site corre na 5180 e os pedidos /api vão para o servidor (5181).
// Em produção é o próprio servidor (server/index.mjs) que serve a pasta dist/ e a API.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5180,
    strictPort: true,
    allowedHosts: ['.ts.net'],
    proxy: { '/api': 'http://127.0.0.1:5181' },
  },
  build: { chunkSizeWarningLimit: 2000 },
})
