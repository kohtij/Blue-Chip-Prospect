import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// The logos, flags and trophies in public/img don't change while the game
// runs. The dev server tells the browser to check every one of them again each
// time it's shown, which is why a crest could take a moment to appear on a new
// screen. This lets the browser keep them for a week instead. A file that
// isn't there is left alone, so a logo that's missing now can still turn up
// once `npm run images` has fetched it.
const keepImages = {
  name: 'keep-images',
  configureServer(server) {
    const publicDir = server.config.publicDir
    server.middlewares.use((req, res, next) => {
      const path = (req.url || '').split('?')[0]
      if (path.startsWith('/img/')) {
        let file
        try { file = join(publicDir, decodeURIComponent(path)) } catch { /* a malformed address */ }
        if (file && existsSync(file)) {
          const keep = 'public, max-age=604800, immutable'
          const setHeader = res.setHeader.bind(res)
          res.setHeader = (name, value) =>
            setHeader(name, String(name).toLowerCase() === 'cache-control' ? keep : value)
          setHeader('Cache-Control', keep)
        }
      }
      next()
    })
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), keepImages],
  build: {
    rolldownOptions: {
      output: {
        // React in a file of its own. It changes far less often than the game
        // does, so a returning player's browser keeps it across updates.
        codeSplitting: {
          groups: [{ name: 'react', test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/ }]
        }
      }
    }
  }
})
