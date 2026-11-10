// @ts-check
import vercel from '@astrojs/vercel';
import { defineConfig } from 'astro/config';
import { loadEnv } from 'vite';

// PUBLIC_SITE_URL es el dominio final, por ejemplo https://garabatoregalos.com
const { PUBLIC_SITE_URL } = loadEnv('', process.cwd(), 'PUBLIC_');

// https://astro.build/config
export default defineConfig({
  site: PUBLIC_SITE_URL,
  output: 'server',
  adapter: vercel(),
});
