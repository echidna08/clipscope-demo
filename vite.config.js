import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from "path"

// https://vite.dev/config/
export default defineConfig({
  // GitHub Pages 같은 하위 경로에 올릴 때: VITE_BASE=clipscope-demo npm run build
  base: process.env.VITE_BASE ? `/${process.env.VITE_BASE.replace(/^\/+|\/+$/g, "")}/` : "/",
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    outDir: "dist",
    emptyOutDir: true,
  },

})
