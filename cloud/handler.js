import {
  S3Client,
  GetObjectCommand,
  PutObjectCommand,
  DeleteObjectCommand,
} from '@aws-sdk/client-s3'
import { randomInt } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { extname } from 'node:path'
import { setTimeout as pause } from 'node:timers/promises'
import { create, change, view, check } from '../game.js'

const headers = {
  'cache-control': 'no-store',
  'content-type': 'application/json',
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'no-referrer',
  'content-security-policy':
    "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' data: blob:; frame-ancestors 'none'; object-src 'none'",
}
const mime = {
  '.html': 'text/html',
  '.woff2': 'font/woff2',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.png': 'image/png',
}
const id = () =>
  Array.from(
    { length: 7 },
    () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[randomInt(32)],
  ).join('')
const status = (e) => e.$metadata?.httpStatusCode

// Re-evaluate authorization and business rules on every conflicting write.
// One atomic object per room means the final bell can only start one countdown.
async function roomRequest(body, credential, client, bucket) {
  const { action } = body
  for (let retry = 0; retry < 6; retry++) {
    let key = credential
    const code = action === 'create' ? id() : body.code
    check(
      typeof code === 'string' && /^[A-Z2-9]{7}$/.test(code),
      'Enter a seven-character code.',
    )
    const path = { Bucket: bucket, Key: 'rooms/' + code + '.json' }
    let room, etag
    if (action === 'create') {
      room = create(body, code)
      key = room.players[0].key
    } else {
      let response
      try {
        response = await client.send(new GetObjectCommand(path))
      } catch (e) {
        check(![403, 404].includes(status(e)), 'Globe not found.', 404)
        throw e
      }
      etag = response.ETag
      room = JSON.parse(await response.Body.transformToString())
      if (action === 'state') {
        if (
          body.rev === room.revision &&
          room.players.some((p) => p.key === key) &&
          (!room.openAt ||
            (body.open && (body.future || Date.now() < room.anniversary)))
        )
          return { same: true }
        return view(room, key)
      }
      if (action === 'seal') {
        // Leave room for six sets of media and Lambda's JSON response envelope.
        check(
          (body.photo?.length || 0) + (body.audio?.length || 0) <= 800000,
          'Photo and audio are too large together. Shorten your clip or remove an attachment.',
          413,
        )
      }
      key = change(room, key, body)
    }
    try {
      if (action === 'delete') {
        await client.send(new DeleteObjectCommand({ ...path, IfMatch: etag }))
        return {}
      }
      await client.send(
        new PutObjectCommand({
          ...path,
          ContentType: 'application/json',
          Body: JSON.stringify(room),
          ...(etag ? { IfMatch: etag } : { IfNoneMatch: '*' }),
        }),
      )
      return {
        ...view(room, key),
        ...(['create', 'join'].includes(action) ? { key } : {}),
      }
    } catch (e) {
      if (![409, 412].includes(status(e))) throw e
      await pause(randomInt(20, 75) * (retry + 1))
    }
  }
  check(false, 'Globe is busy. Try again.', 409)
}
export function makeHandler(client, bucket) {
  return async (event) => {
    try {
      const method = event.requestContext.http.method,
        path = event.rawPath
      if (method === 'GET') {
        const file = path === '/' ? '/index.html' : path
        const type = mime[extname(file)]
        check(
          type && /^\/[a-zA-Z0-9_./-]+$/.test(file) && !file.includes('..'),
          'Not found',
          404,
        )
        const bytes = readFileSync(new URL('../dist' + file, import.meta.url))
        return {
          statusCode: 200,
          headers: {
            ...headers,
            'content-type': type,
            'cache-control': file.startsWith('/assets/')
              ? 'public,max-age=31536000,immutable'
              : 'no-cache',
          },
          isBase64Encoded: true,
          body: bytes.toString('base64'),
        }
      }
      check(method === 'POST' && path === '/api', 'Not found', 404)
      check(
        event.headers?.['content-type'] === 'application/json',
        'Expected JSON.',
        415,
      )
      const source = event.isBase64Encoded
        ? Buffer.from(event.body, 'base64').toString()
        : event.body || ''
      check(Buffer.byteLength(source) < 1600000, 'Upload too large.', 413)
      const input = JSON.parse(source)
      check(input && typeof input.action === 'string', 'Missing action.')
      const result = await roomRequest(
        input,
        event.headers.authorization?.slice(7),
        client,
        bucket,
      )
      return { statusCode: 200, headers, body: JSON.stringify(result) }
    } catch (e) {
      const statusCode =
        e.status ||
        (e.code === 'ENOENT' ? 404 : e instanceof SyntaxError ? 400 : 500)
      if (statusCode === 500) console.error('Request failed', e.name, status(e))
      return {
        statusCode,
        headers,
        body: JSON.stringify({
          error: e.status ? e.message : 'Unable to complete request.',
        }),
      }
    }
  }
}
export const handler = makeHandler(new S3Client({}), process.env.ROOM_BUCKET)
