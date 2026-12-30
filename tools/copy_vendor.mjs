import fs from 'node:fs'
import path from 'node:path'

function copyDir(src, dest) {
  fs.mkdirSync(dest, { recursive: true })
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name)
    const d = path.join(dest, entry.name)
    if (entry.isDirectory()) copyDir(s, d)
    else fs.copyFileSync(s, d)
  }
}

// Font Awesome 6/7 local self-hosting (zero CDN)
const faCssDir = path.resolve('public/static/vendor/fontawesome/css')
const faFontsDir = path.resolve('public/static/vendor/fontawesome/webfonts')
fs.mkdirSync(faCssDir, { recursive: true })
fs.mkdirSync(faFontsDir, { recursive: true })
fs.copyFileSync(
  path.resolve('node_modules/@fortawesome/fontawesome-free/css/all.min.css'),
  path.join(faCssDir, 'all.min.css')
)
copyDir(path.resolve('node_modules/@fortawesome/fontawesome-free/webfonts'), faFontsDir)

// Leaflet 1.9.4 local self-hosting (zero CDN)
const lfDir = path.resolve('public/static/vendor/leaflet')
fs.mkdirSync(lfDir, { recursive: true })
fs.copyFileSync(path.resolve('node_modules/leaflet/dist/leaflet.css'), path.join(lfDir, 'leaflet.css'))
fs.copyFileSync(path.resolve('node_modules/leaflet/dist/leaflet.js'), path.join(lfDir, 'leaflet.js'))
copyDir(path.resolve('node_modules/leaflet/dist/images'), path.join(lfDir, 'images'))

console.log('Vendored Font Awesome & Leaflet into public/static/vendor/')
