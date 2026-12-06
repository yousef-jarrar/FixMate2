import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { readFileSync } from 'node:fs'

const images = JSON.parse(readFileSync(new URL('./static-images.json', import.meta.url), 'utf8'))

function cloudinaryStaticImages() {
  const replaceStaticPaths = (source) => source.replace(/\/fixmate\/[\w.-]+\.(?:webp|png)/g, path => images[path] ?? path)

  return {
    name: 'fixmate-static-images',
    enforce: 'pre',
    transformIndexHtml: { order: 'pre', handler: replaceStaticPaths },
    transform(source, id) {
      if (!id.endsWith('.css') || !source.includes('/fixmate/')) return
      return { code: replaceStaticPaths(source), map: null }
    },
  }
}

export default defineConfig({
  devtools: {
    // Remove this `apply` property to enable devtools for build as well
    apply: 'serve',
  },
  plugins: [cloudinaryStaticImages(), react()],
})
