// @ts-check
import react from '@astrojs/react';
import vercel from '@astrojs/vercel';
import { defineConfig } from 'astro/config';
import { loadEnv } from 'vite';

// PUBLIC_SITE_URL es el dominio final, por ejemplo https://garabatoregalos.com
const { PUBLIC_SITE_URL } = loadEnv('', process.cwd(), 'PUBLIC_');

// https://astro.build/config
export default defineConfig({
  site: PUBLIC_SITE_URL,
  output: 'server',
  integrations: [react()],
  // Sin esto, en desarrollo el navegador recibe react-dom en CJS y falla la hidratación de las islas.
  vite: {
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', '@astrojs/react-renderer/client.js'],
    },
  },
  adapter: vercel(),
});
