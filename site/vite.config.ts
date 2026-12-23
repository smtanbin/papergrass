import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const here = (p: string) => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig({
  root: here('.'),
  // Relative asset paths work both on GitHub Pages (/papergrass/) and locally.
  base: './',
  plugins: [react()],
  resolve: { alias: { papergrass: here('../src/index.ts') } },
  build: { outDir: here('./dist'), emptyOutDir: true },
});
