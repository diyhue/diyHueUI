import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react-swc'

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const bridgeUrl = env.BRIDGE_URL

  if (mode === 'development' && !env.BRIDGE_URL) {
    throw new Error('Set BRIDGE_URL in .env.local before starting the development server.')
  }

  return {
    build: {
      rollupOptions: {
        output: {
          entryFileNames: 'assets/[name].js',
          chunkFileNames: 'assets/[name].js',
          assetFileNames: 'assets/[name].[ext]',
        },
      },
    },
    base: '/',
    plugins: [react()],
    server: {
      ...(bridgeUrl && {
        proxy: {
          '/bridge': {
            target: bridgeUrl,
            changeOrigin: true,
            rewrite: (path) => path.replace(/^\/bridge/, ''),
          },
          '/login': {
            target: bridgeUrl,
            changeOrigin: true,
          },
          '/assets': {
            target: bridgeUrl,
            changeOrigin: true,
          },
        },
      }),
      fs: {
        // Allow serving files from one level up to the project root
        allow: ['..'],
      },
    },
    css: {
      preprocessorOptions: {
        scss: {
          api: 'modern-compiler' // or "modern"
        }
      }
    }
  }
})
