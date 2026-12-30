import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { offline } from '@chroniques/common/offline';

export default defineConfig({
  base: '/chroniques-sheets/portraits/',
  plugins: [react(), offline({ name: 'chroniques-portraits' })],
  server: { port: 5175 },
  preview: { port: 4176 },
});
