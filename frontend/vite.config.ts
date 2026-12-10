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
        christmasPortfolio: 'template-apps/christmas-portfolio/christmas-portfolio/index.html',
        doraemon3d: 'template-apps/doraemon-3d/doraemon/index.html',
        emberPortfolio: 'template-apps/ember-portfolio/ember-portfolio/index.html',
        nightPortfolio: 'template-apps/night-portfolio/night-portfolio/index.html',
        pokemonPortfolio: 'template-apps/pokemon-portfolio/pokemon-portfolio/index.html',
        portfolio: 'template-apps/portfolio/portfolio/index.html',
        portfolioTemplate: 'template-apps/portfolio-template/portfolio-template/index.html',
        splitPortfolio: 'template-apps/split-portfolio/split-portfolio/index.html',
      },
    },
  },
})
