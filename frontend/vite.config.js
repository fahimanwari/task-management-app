import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    proxy: {
      '/api': {
        target: process.env.VITE_API_BASE_URL || 'http://localhost:3002',
        changeOrigin: true,
        secure: false
      },
      '/uploads': {
        target: process.env.VITE_API_BASE_URL || 'http://localhost:3002',
        changeOrigin: true,
        secure: false
      },
      // Socket.IO over the same origin (works locally AND through one tunnel)
      '/socket.io': {
        target: process.env.VITE_API_BASE_URL || 'http://localhost:3002',
        changeOrigin: true,
        secure: false,
        ws: true
      }
    }
  },
  define: {
    'process.env.VITE_API_BASE_URL': JSON.stringify(process.env.VITE_API_BASE_URL || 'http://localhost:3002'),
    'process.env.VITE_SOCKET_URL': JSON.stringify(process.env.VITE_SOCKET_URL || 'http://localhost:3002'),
    'process.env.VITE_APP_ENV': JSON.stringify(process.env.VITE_APP_ENV || 'development')
  }
})
