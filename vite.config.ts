import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// bball-scorebook.github.io is an organization site, so it is served from the root.
export default defineConfig({
  base: '/',
  plugins: [react(), tailwindcss()],
});
