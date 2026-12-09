import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const frontendRoot = fileURLToPath(new URL('.', import.meta.url))

export default defineConfig({
  plugins: [react()],
  build: {
    rolldownOptions: {
      input: {
        index: resolve(frontendRoot, 'index.html'),
        login: resolve(frontendRoot, 'login.html'),
        register: resolve(frontendRoot, 'register.html'),
      },
    },
  },
})
