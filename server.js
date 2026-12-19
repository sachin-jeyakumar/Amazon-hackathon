import { createServer } from 'node:http'
import { DatabaseSync } from 'node:sqlite'
import { readFileSync, mkdirSync } from 'node:fs'
import { randomInt } from 'node:crypto'
import { networkInterfaces } from 'node:os'
import { create, change, view, check } from './game.js'
import { extname } from 'node:path'
const dir = process.env.DATA_DIR || 'data'
mkdirSync(dir, { recursive: true })
const db = new DatabaseSync(dir + '/globes.db')
db.exec('CREATE TABLE IF NOT EXISTS rooms(code TEXT PRIMARY KEY, body TEXT)')
const save = db.prepare('INSERT OR REPLACE INTO rooms VALUES (?,?)'),
  get = db.prepare('SELECT body FROM rooms WHERE code=?')
const types = {
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.html': 'text/html',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.png': 'image/png',
}
const port = Number(process.env.PORT || 4173),
  host = process.env.HOST || '127.0.0.1'
const ip = Object.values(networkInterfaces())
  .flat()
  .find((n) => !n.internal && n.family === 'IPv4')?.address
const lan = host === '0.0.0.0' && ip ? 'http://' + ip + ':' + port : ''
function api(b, key) {
  let { code, action } = b,
    r
  if (action === 'create') {
    do {
      code = Array.from(
        { length: 7 },
        () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[randomInt(32)],
      ).join('')
    } while (get.get(code))
    r = create(b, code)
    key = r.players[0].key
  } else {
    check(
      typeof code === 'string' && /^[A-Z2-9]{7}$/.test(code),
      'Enter a seven-character code.',
    )
    const row = get.get(code)
    check(row, 'Globe not found. Check the code.', 404)
    r = JSON.parse(row.body)
    if (action === 'state') {
      if (
        b.rev === r.revision &&
        r.players.some((p) => p.key === key) &&
        (!r.openAt || (b.open && (b.future || Date.now() < r.anniversary)))
      )
        return { same: true }
    } else key = change(r, key, b)
  }
  if (action === 'delete') {
    db.prepare('DELETE FROM rooms WHERE code=?').run(code)
    return {}
  }
  if (action !== 'state') save.run(code, JSON.stringify(r))
  return {
    ...view(r, key),
    lan,
    ...(['create', 'join'].includes(action) ? { key } : {}),
  }
}
const clients = new Map()
setInterval(() => clients.clear(), 60000).unref()
createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Referrer-Policy', 'no-referrer')
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' data: blob:; frame-ancestors 'none'; object-src 'none'",
  )
  try {
    if (req.url === '/api' && req.method === 'POST') {
      res.setHeader('Content-Type', 'application/json')
      res.setHeader('Cache-Control', 'no-store')
      check(
        req.headers['content-type'] === 'application/json',
        'Expected JSON.',
      )
      const id = req.socket.remoteAddress,
        n = clients.get(id) || 0
      clients.set(id, n + 1)
      check(n < 900, 'Please wait a minute.', 429)
      let chunks = [],
        size = 0
      for await (const c of req) {
        size += c.length
        check(size < 1600000, 'Upload too large.', 413)
        chunks.push(c)
      }
      const b = JSON.parse(Buffer.concat(chunks))
      check(b && typeof b.action === 'string', 'Missing action.')
      return res.end(
        JSON.stringify(api(b, req.headers.authorization?.slice(7))),
      )
    }
    const file =
      req.url.split('?')[0] === '/' ? '/index.html' : req.url.split('?')[0]
    check(
      /^\/[a-zA-Z0-9_./-]+$/.test(file) &&
        !file.includes('..') &&
        types[extname(file)],
      'Not found',
      404,
    )
    res.setHeader('Content-Type', types[extname(file)])
    res.end(readFileSync('dist' + file))
  } catch (e) {
    res.statusCode =
      e.status ||
      (e.code === 'ENOENT' ? 404 : e instanceof SyntaxError ? 400 : 500)
    if (res.statusCode === 500) console.error(e.message)
    res.end(
      JSON.stringify({
        error: e.status ? e.message : 'Unable to complete request.',
      }),
    )
  }
}).listen(port, host, () =>
  console.log('The Missing Piece • ' + (lan || 'http://' + host + ':' + port)),
)
