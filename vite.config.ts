import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

// mode 'artifact' = 미리보기용 단일 HTML, 기본 = 앱(APK·PC) 빌드
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: mode === 'artifact' ? [react(), viteSingleFile()] : [react()],
  build: {
    target: 'es2019',
    outDir: mode === 'artifact' ? 'dist-artifact' : 'dist',
    assetsInlineLimit: mode === 'artifact' ? 100000000 : 4096,
    chunkSizeWarningLimit: 2000,
  },
  server: { port: 5173, strictPort: true },
  clearScreen: false,
}));
