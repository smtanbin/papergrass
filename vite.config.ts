/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  resolve: { alias: { papergrass: fileURLToPath(new URL('./src/index.ts', import.meta.url)) } },
  build: {
    lib: { entry: 'src/index.ts', formats: ['es'], fileName: 'papergrass', cssFileName: 'papergrass' },
    rollupOptions: { external: ['react', 'react-dom', 'react-dom/client', 'react/jsx-runtime'] },
    sourcemap: true,
  },
  test: { environment: 'jsdom', globals: true, setupFiles: 'test/setup.ts' },
});
