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
  for (const [i, k] of [a, b].entries())
    change(r, k, { action: 'light', tune: r.players[i].tune })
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
