import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      '/api': 'http://localhost:4174',
      '/auth': 'http://localhost:4174',
      '/template-user': 'http://localhost:4174',
      '/template-source': 'http://localhost:4174',
    },
  },
  build: {
    rollupOptions: {
      input: {
        main: 'index.html',
        sideA: 'template-apps/side-a/index.html',
        clientStyle: 'template-apps/clientstyle/index.html',
      },
    },
  },
})
