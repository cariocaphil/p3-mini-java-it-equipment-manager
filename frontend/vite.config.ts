import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  server: {
    // During `npm run dev`, forward API calls to the Spring Boot backend.
    proxy: { '/api': 'http://localhost:8080' },
  },
  build: {
    // Spring Boot serves this directory as static resources (and packages it into the JAR).
    // It is reserved for generated assets only: it is emptied on every build and gitignored.
    outDir: '../src/main/resources/static',
    emptyOutDir: true,
  },
  test: {
    environment: 'node',
  },
});
