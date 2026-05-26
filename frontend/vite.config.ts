import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Proxy all 7 TES endpoints (plus /health) to the Express backend.
// This eliminates CORS issues in development — the browser sees one origin.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/task': 'http://localhost:3000',
      '/entity': 'http://localhost:3000',
      '/list': 'http://localhost:3000',
      '/get': 'http://localhost:3000',
      '/count': 'http://localhost:3000',
      '/all': 'http://localhost:3000',
      '/options': 'http://localhost:3000',
      '/health': 'http://localhost:3000',
    },
  },
});
