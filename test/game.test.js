import { test } from 'node:test'
import assert from 'node:assert/strict'
import { create, change, view, decision } from '../game.js'
function pair() {
  const r = create({ title: 'Winter', name: 'R', count: 2 }, 'TEST234')
  return [r, r.players[0].key, change(r, null, { action: 'join', name: 'S' })]
}
test('only members can act and only the host can erase the globe', () => {
  const [r, a, b] = pair()
  assert.throws(() => view(r, 'outsider'))
  assert.throws(() => change(r, 'outsider', { action: 'seal', text: 'spam' }))
  assert.throws(() => change(r, null, { action: 'join', name: 'T' }))
  assert.throws(() => change(r, b, { action: 'delete' }))
  assert.equal(decision(r, a, 'delete'), 'allow')
})
test('a note stays sealed through countdown and wishes wait for next Christmas', () => {
  const [r, a, b] = pair()
  const msg = { action: 'seal', text: 'secret-note', wish: 'future-wish' }
  change(r, a, msg)
  assert.throws(() => change(r, a, msg))
  assert.throws(() =>
    change(r, a, { action: 'light', tune: r.players[0].tune }),
  )
  change(r, b, msg)
  assert.throws(() => change(r, b, { action: 'light', tune: [9] }))
  for (const k of [a, b])
    change(r, k, { action: 'light', tune: view(r, k).tune })
  assert.throws(() =>
    change(r, a, { action: 'light', tune: r.players[0].tune }),
  )
  assert.ok(!JSON.stringify(view(r, a, r.openAt - 1)).includes('secret-note'))
  assert.equal(view(r, b, r.openAt).players[0].text, msg.text)
  assert.ok(!JSON.stringify(view(r, b, r.anniversary - 1)).includes(msg.wish))
  assert.equal(view(r, b, r.anniversary).players[0].wish, msg.wish)
  assert.equal(decision(r, 'outsider', 'readWishes', r.anniversary), 'deny')
})
test('reject unsupported content', () => {
  const [r, a] = pair()
  for (const extra of [
    { photo: 'bad' },
    { audio: 'bad' },
    { text: ' ' },
    { text: 'x'.repeat(361) },
  ])
    assert.throws(() => change(r, a, { action: 'seal', text: 'ok', ...extra }))
})
test('a constellation becomes the next player’s challenge without disclosing the ornament', () => {
  const [r, a, b] = pair()
  for (const stars of [
    [0, 0, 0, 0],
    [1, 2, 3],
    [1, 2, 3, 28],
    [0, 1, 2, -1],
    [1, 2, 3, 4.5],
  ])
    assert.throws(() => change(r, a, { action: 'seal', stars, text: 'test' }))
  change(r, a, { action: 'seal', stars: [21, 2, 18, 13], text: 'note A' })
  change(r, b, { action: 'seal', stars: [0, 17, 11, 27], text: 'note B' })
  assert.deepEqual(view(r, b).tune, [0, 3, 1, 2])
  assert.deepEqual(view(r, a).tune, [3, 1, 2, 0])
  assert.equal(view(r, b).players[0].stars, undefined)
  assert.throws(() => change(r, a, { action: 'light', tune: [0, 3, 1, 2] }))
  change(r, a, { action: 'light', tune: [3, 1, 2, 0] })
  change(r, b, { action: 'light', tune: [0, 3, 1, 2] })
  assert.deepEqual(view(r, b, r.openAt).players[0].stars, [21, 2, 18, 13])
})
test('an old room preserves its original player assignments', () => {
  const [r, a, b] = pair()
  delete r.relay
  for (const k of [a, b]) change(r, k, { action: 'seal', text: 'old' })
  assert.deepEqual(view(r, a).tune, r.players[0].tune)
})
test('only the host can remove vacant seats and a new join invalidates stale confirmation', () => {
  const r = create({ title: 'Party', name: 'Host', count: 4 }, 'EMPTY22')
  const host = r.players[0].key
  const close = { action: 'closeSeats', joined: 2 }
  assert.throws(() => change(r, host, { ...close, joined: 1 }))
  const friend = change(r, null, { action: 'join', name: 'A' })
  assert.throws(() => change(r, friend, close))
  const other = change(r, null, { action: 'join', name: 'B' })
  assert.throws(() => change(r, host, close))
  for (const k of [host, friend, other])
    change(r, k, { action: 'seal', text: 'secret' })
  assert.equal(view(r, host).ready, false)
  change(r, host, { ...close, joined: 3 })
  assert.equal(view(r, host).ready, true)
  assert.equal(view(r, host).access, 'deny')
  assert.equal(view(r, other).partner, 0)
  assert.throws(() => change(r, host, { ...close, joined: 3 }))
  assert.throws(() => change(r, null, { action: 'join', name: 'late' }))
})
