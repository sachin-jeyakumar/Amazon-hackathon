import { test } from 'node:test'
import assert from 'node:assert/strict'
import { makeHandler } from './handler.js'
function backend() {
  const records = new Map()
  let sequence = 0,
    conflicts = 0
  function fail(n) {
    throw Object.assign(new Error('mock S3'), {
      $metadata: { httpStatusCode: n },
    })
  }
  return {
    conflicts: () => conflicts,
    async send(command) {
      const input = command.input,
        curr = records.get(input.Key)
      if (command.constructor.name === 'GetObjectCommand') {
        if (!curr) fail(404)
        return {
          ETag: curr.tag,
          Body: { transformToString: async () => curr.data },
        }
      }
      if (
        (input.IfMatch && input.IfMatch !== curr?.tag) ||
        (input.IfNoneMatch === '*' && curr)
      ) {
        conflicts++
        fail(412)
      }
      if (command.constructor.name === 'DeleteObjectCommand')
        records.delete(input.Key)
      else records.set(input.Key, { tag: String(++sequence), data: input.Body })
      return {}
    },
  }
}
test('AWS HTTP adapter survives cold start and simultaneous joins, rejects early reads and deletes only on host request', async () => {
  const store = backend()
  let handle = makeHandler(store, 'test')
  let code
  async function send(action, fields = {}, key = '', expected = 200) {
    const res = await handle({
      requestContext: { http: { method: 'POST' } },
      rawPath: '/api',
      headers: {
        'content-type': 'application/json',
        authorization: 'Bearer ' + key,
      },
      body: JSON.stringify({ code, action, ...fields }),
    })
    assert.equal(res.statusCode, expected, res.body)
    return JSON.parse(res.body)
  }
  const host = await send('create', { name: 'Host', title: 'Test', count: 3 })
  code = host.code
  handle = makeHandler(store, 'test')
  const others = await Promise.all(
    ['P', 'Q'].map((name) => send('join', { name })),
  )
  assert.ok(store.conflicts() > 0)
  const people = [host, ...others]
  await send('state', {}, 'invalid', 403)
  for (const user of people)
    await send('seal', { text: 'private note', wish: 'secret wish' }, user.key)
  const room = await send('state', {}, host.key)
  assert.equal(room.ready, true)
  assert.doesNotMatch(JSON.stringify(room), /private note|secret wish/)
  const answers = await Promise.all(
    people.map((user) => send('state', {}, user.key)),
  )
  await Promise.all(
    answers.map((a, i) => send('light', { tune: a.tune }, people[i].key)),
  )
  const waiting = await send('state', {}, host.key)
  assert.equal(waiting.access, 'deny')
  await new Promise((resolve) => setTimeout(resolve, waiting.countdown + 20))
  const open = await send('state', {}, others[0].key)
  assert.equal(open.players[0].text, 'private note')
  assert.equal(open.players[0].wish, null)
  await send('delete', {}, others[0].key, 403)
  await send('delete', {}, host.key)
  await send('state', {}, host.key, 404)
})
