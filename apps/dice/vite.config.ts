import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { offline } from '@chroniques/common/offline';

export default defineConfig({
  base: '/chroniques-sheets/dice/',
  plugins: [react(), offline({ name: 'chroniques-dice' })],
  server: { port: 5174 },
  preview: { port: 4175 },
});
