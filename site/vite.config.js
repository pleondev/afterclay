import { defineConfig } from 'vite'; import { fileURLToPath } from 'node:url';
const at = (f) => fileURLToPath(new URL(f, import.meta.url));
export default defineConfig({ worker: { format: 'es' }, base: process.env.BASE || '/', build: { target: 'es2022', chunkSizeWarningLimit: 900, rollupOptions: { input: { index: at('index.html'), demo: at('demo.html') } } } });
