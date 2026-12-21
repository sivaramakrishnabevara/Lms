import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const apiTarget = env.VITE_API_TARGET || (mode === 'test' ? 'http://localhost' : 'https://lms.childinfo.in');

  return {
    plugins: [react()],
    server: {
      port: 5173,
      proxy: {
        '/lms_v3': {
          target: apiTarget,
          changeOrigin: true,
        },
      },
    },
  };
});
