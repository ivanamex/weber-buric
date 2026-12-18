import { rmSync } from 'node:fs'
import { join } from 'node:path'

export const appPhotos = ['vainilla-1', 'luminous-1', 'luminous-2'].map(name => 'img/horses/club/' + name + '.webp')
const excluded = [...appPhotos, 'img/horses/club/sin-nombre']

// Vite copies public/ verbatim. Keep these originals out of the static deployment.
export function clubPhotos() {
  return {
    name: 'club-photo-visibility',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const path = new URL(req.url, 'http://localhost').pathname.slice(1)
        if (excluded.some(file => path === file || path.startsWith(file + '/'))) {
          res.statusCode = 404
          res.end()
        } else next()
      })
    },
    writeBundle({ dir }) {
      for (const file of excluded) rmSync(join(dir, file), { recursive: true, force: true })
    },
  }
}
