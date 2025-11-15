import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { fileURLToPath, URL } from 'node:url'

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    }
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        // 避免 Windows/IPv6 下 localhost 解析异常导致偶发 Network Error
        target: 'http://127.0.0.1:8000',
        changeOrigin: true
      }
    }
  }
})
