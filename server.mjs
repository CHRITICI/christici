import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import worker from './dist/_worker.js'

const PORT = Number(process.env.PORT || 3000)
const HOST = process.env.HOST || '0.0.0.0'
const DB_PATH = process.env.DATABASE_PATH || path.resolve('data/christici.db')
const R2_DIR = process.env.R2_DIR || path.resolve('data/r2')
const MIGRATIONS_DIR = path.resolve('migrations')
const STATIC_ROOTS = [path.resolve('dist/static'), path.resolve('public/static')]
const PUBLIC_ROOTS = [path.resolve('dist'), path.resolve('public')]

const MIME_TYPES = {
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
}

function initDatabase(dbPath) {
  fs.mkdirSync(path.dirname(dbPath), { recursive: true })
  const sqlite = new DatabaseSync(dbPath)
  sqlite.exec('PRAGMA foreign_keys = ON;')
  sqlite.exec('PRAGMA journal_mode = WAL;')

  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS _migrations (
      name TEXT PRIMARY KEY,
      applied_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `)

  if (fs.existsSync(MIGRATIONS_DIR)) {
    const files = fs
      .readdirSync(MIGRATIONS_DIR)
      .filter((f) => f.endsWith('.sql'))
      .sort()

    const applied = new Set(
      sqlite
        .prepare('SELECT name FROM _migrations')
        .all()
        .map((r) => r.name)
    )

    for (const file of files) {
      if (applied.has(file)) continue
      const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8')
      sqlite.exec('BEGIN')
      try {
        sqlite.exec(sql)
        sqlite.prepare('INSERT INTO _migrations (name) VALUES (?)').run(file)
        sqlite.exec('COMMIT')
        console.log(`Applied migration: ${file}`)
      } catch (err) {
        sqlite.exec('ROLLBACK')
        throw err
      }
    }
  }

  return sqlite
}

function normalizeParam(value) {
  if (value === undefined) return null
  if (typeof value === 'boolean') return value ? 1 : 0
  return value
}

function createD1(sqlite) {
  function createStatement(sql, boundParams = []) {
    const compiled = sqlite.prepare(sql)

    const stmt = {
      bind(...params) {
        return createStatement(sql, params.map(normalizeParam))
      },
      async first(colName) {
        const row = compiled.get(...boundParams)
        if (!row) return null
        return colName ? row[colName] ?? null : row
      },
      async all() {
        const results = compiled.all(...boundParams)
        return {
          results,
          success: true,
          meta: {},
        }
      },
      async run() {
        const info = compiled.run(...boundParams)
        return {
          results: [],
          success: true,
          meta: {
            last_row_id: Number(info.lastInsertRowid ?? 0),
            changes: Number(info.changes ?? 0),
          },
        }
      },
      _execSync() {
        const results = compiled.all(...boundParams)
        return {
          results,
          success: true,
          meta: {},
        }
      },
    }

    return stmt
  }

  return {
    prepare(sql) {
      return createStatement(sql)
    },
    async batch(statements) {
      sqlite.exec('BEGIN')
      try {
        const results = statements.map((s) => s._execSync())
        sqlite.exec('COMMIT')
        return results
      } catch (err) {
        sqlite.exec('ROLLBACK')
        throw err
      }
    },
    async exec(sql) {
      sqlite.exec(sql)
      return { count: 0, duration: 0 }
    },
  }
}

// Emulation R2 locale sur disque (data/r2/) pour conserver la parité Workers/DeployXA
function createLocalR2(baseDir) {
  fs.mkdirSync(baseDir, { recursive: true })
  return {
    async put(key, value, options = {}) {
      const safeKey = String(key).replace(/^\/+/, '')
      const target = path.resolve(baseDir, safeKey)
      if (target !== baseDir && !target.startsWith(baseDir + path.sep)) {
        throw new Error('Invalid R2 key')
      }
      fs.mkdirSync(path.dirname(target), { recursive: true })
      const buf = value instanceof ArrayBuffer ? Buffer.from(value) : Buffer.from(value)
      fs.writeFileSync(target, buf)
      fs.writeFileSync(target + '.meta.json', JSON.stringify(options.httpMetadata || {}))
      return { key: safeKey, size: buf.byteLength }
    },
    async get(key) {
      const safeKey = String(key).replace(/^\/+/, '')
      const target = path.resolve(baseDir, safeKey)
      if (target !== baseDir && !target.startsWith(baseDir + path.sep)) return null
      if (!fs.existsSync(target) || !fs.statSync(target).isFile()) return null
      const buf = fs.readFileSync(target)
      let httpMetadata = {}
      try {
        if (fs.existsSync(target + '.meta.json')) {
          httpMetadata = JSON.parse(fs.readFileSync(target + '.meta.json', 'utf8'))
        }
      } catch {}
      return {
        key: safeKey,
        body: new Uint8Array(buf),
        httpMetadata,
      }
    },
  }
}

const ROOT_PWA_FILES = new Set(['/sw.js', '/manifest.webmanifest', '/favicon.ico'])

function tryServeRootPwa(pathname, method, res) {
  if (!ROOT_PWA_FILES.has(pathname)) return false
  if (method !== 'GET' && method !== 'HEAD') {
    res.writeHead(405)
    res.end()
    return true
  }
  const rel = pathname.slice(1)
  for (const root of PUBLIC_ROOTS) {
    const resolved = path.resolve(root, rel)
    if (fs.existsSync(resolved) && fs.statSync(resolved).isFile()) {
      const ext = path.extname(resolved).toLowerCase()
      const data = fs.readFileSync(resolved)
      const headers = {
        'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
        'Content-Length': data.length,
        'Cache-Control': pathname === '/sw.js' ? 'no-cache, no-store, must-revalidate' : 'public, max-age=3600',
      }
      if (pathname === '/sw.js') {
        headers['Service-Worker-Allowed'] = '/'
      }
      res.writeHead(200, headers)
      res.end(method === 'HEAD' ? undefined : data)
      return true
    }
  }
  return false
}

function tryServeStatic(pathname, method, res) {
  if (!pathname.startsWith('/static/')) return false
  if (method !== 'GET' && method !== 'HEAD') {
    res.writeHead(405)
    res.end()
    return true
  }

  const relPath = decodeURIComponent(pathname.slice('/static/'.length))
  for (const root of STATIC_ROOTS) {
    const resolved = path.resolve(root, relPath)
    if (resolved !== root && !resolved.startsWith(root + path.sep)) {
      res.writeHead(403)
      res.end('Forbidden')
      return true
    }
    if (fs.existsSync(resolved) && fs.statSync(resolved).isFile()) {
      const ext = path.extname(resolved).toLowerCase()
      const contentType = MIME_TYPES[ext] || 'application/octet-stream'
      const data = fs.readFileSync(resolved)
      const isMutableAsset = ext === '.css' || ext === '.js' || ext === '.mjs'
      res.writeHead(200, {
        'Content-Type': contentType,
        'Content-Length': data.length,
        'Cache-Control': isMutableAsset ? 'public, max-age=0, must-revalidate' : 'public, max-age=86400',
      })
      res.end(method === 'HEAD' ? undefined : data)
      return true
    }
  }

  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' })
  res.end('Not Found')
  return true
}

function readRequestBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = []
    req.on('data', (chunk) => chunks.push(chunk))
    req.on('end', () => resolve(Buffer.concat(chunks)))
    req.on('error', reject)
  })
}

const sqlite = initDatabase(DB_PATH)
const DB = createD1(sqlite)
const MEDIA_BUCKET = createLocalR2(R2_DIR)

const server = http.createServer(async (req, res) => {
  try {
    const proto = req.headers['x-forwarded-proto'] || 'http'
    const host = req.headers.host || `127.0.0.1:${PORT}`
    const url = new URL(req.url || '/', `${proto}://${host}`)

    if (tryServeRootPwa(url.pathname, req.method || 'GET', res)) {
      return
    }
    if (tryServeStatic(url.pathname, req.method || 'GET', res)) {
      return
    }

    const headers = new Headers()
    for (const [key, value] of Object.entries(req.headers)) {
      if (Array.isArray(value)) {
        for (const v of value) headers.append(key, v)
      } else if (value !== undefined) {
        headers.set(key, value)
      }
    }

    const method = req.method || 'GET'
    const hasBody = method !== 'GET' && method !== 'HEAD'
    const body = hasBody ? await readRequestBody(req) : undefined

    const request = new Request(url.toString(), {
      method,
      headers,
      body: hasBody && body && body.length > 0 ? body : undefined,
    })

    const response = await worker.fetch(request, { DB, MEDIA_BUCKET }, {
      waitUntil() {},
      passThroughOnException() {},
    })

    const outHeaders = {}
    for (const [key, value] of response.headers.entries()) {
      if (key.toLowerCase() === 'set-cookie') continue
      outHeaders[key] = value
    }

    const cookies =
      typeof response.headers.getSetCookie === 'function'
        ? response.headers.getSetCookie()
        : []

    res.statusCode = response.status
    for (const [key, value] of Object.entries(outHeaders)) {
      res.setHeader(key, value)
    }
    if (cookies.length > 0) {
      res.setHeader('set-cookie', cookies)
    }

    if (method === 'HEAD') {
      res.end()
      return
    }

    const arrayBuf = await response.arrayBuffer()
    res.end(Buffer.from(arrayBuf))
  } catch (err) {
    console.error('Server error:', err)
    if (!res.headersSent) {
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' })
    }
    res.end('Internal Server Error')
  }
})

server.listen(PORT, HOST, () => {
  console.log(`Christici server listening on http://${HOST}:${PORT}`)
})

function shutdown() {
  server.close(() => {
    try {
      sqlite.close()
    } catch {}
    process.exit(0)
  })
}

process.on('SIGTERM', shutdown)
process.on('SIGINT', shutdown)
