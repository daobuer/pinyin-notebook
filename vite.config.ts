import { defineConfig } from 'vite';

const port = Number.parseInt(process.env.DEPLOY_RUN_PORT || '5000', 10);

export default defineConfig({
  build: {
    target: 'es2019',
    cssTarget: 'es2015',
  },
  server: {
    port,
    host: '0.0.0.0',
    allowedHosts: true,
    hmr: {
      overlay: true,
      path: '/hot/vite-hmr',
      port: 6000,
      clientPort: 443,
      timeout: 30000,
    },
    watch: {
      usePolling: true,
      interval: 100,
    }
  },
});
