import { execSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// The version in the footer, worked out from the history rather than typed in.
//
// The first commit in this repository is "Shipped Version 1.0!", so the game
// has been 1.x from the beginning and every commit since is a minor release:
// 1.<commits after that one>. Nothing to remember to bump, and the number in a
// player's footer always points at an exact commit, which is the whole use of
// putting it there. The short hash rides along for the same reason.
//
// If git is not there, or this is a copy of the source with no history, both
// come back null and the footer simply leaves the version out.
const git = (cmd) => {
  try {
    return execSync(cmd, { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim() || null
  } catch {
    return null
  }
}

const commits = Number(git('git rev-list --count HEAD'))
const version = Number.isFinite(commits) && commits > 0 ? `1.${commits - 1}` : null
const build = git('git rev-parse --short HEAD')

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
  },
  define: {
    __GAME_VERSION__: JSON.stringify(version),
    __GAME_BUILD__: JSON.stringify(build)
  }
})
