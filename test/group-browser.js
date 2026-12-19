// Run with "node test/group-browser.js" against a running local app.
// The browser joins only a fresh room made here. Five independent clients
// submit their memories and melodies while a sixth player uses touch controls.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const origin = 'http://127.0.0.1:4173'
let code, host, browser
const notes = [
  [0, 11, 15, 24],
  [1, 8, 25, 13],
  [4, 9, 16, 23],
  [0, 1, 2, 3],
  [26, 19, 10, 2],
  [0, 9, 17, 27],
]
async function post(action, key, input = {}) {
  const response = await fetch(origin + '/api', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      authorization: 'Bearer ' + (key || ''),
    },
    body: JSON.stringify({ action, code, ...input }),
  })
  const body = await response.json()
  assert.ok(response.ok, action + ': ' + body.error)
  return body
}
try {
  host = await post('create', null, {
    title: 'Winter'.repeat(7),
    name: 'January',
    count: 6,
  })
  code = host.code
  const members = [
    host,
    ...(await Promise.all(
      ['Tuesday', 'Half Moon', 'Meteor', 'Bluejay'].map((name) =>
        post('join', null, { name }),
      ),
    )),
  ]
  members.sort((a, b) => a.me - b.me)
  assert.deepEqual(
    members.map((p) => p.me),
    [0, 1, 2, 3, 4],
  )
  await Promise.all(
    members.map((p, i) =>
      post('seal', p.key, {
        text: 'Ticket ' + (i + 1),
        wish: 'Future ' + i,
        stars: notes[i],
      }),
    ),
  )
  browser = await chromium.launch({
    channel: 'chrome',
    args: ['--disable-webgl'],
  })
  const p = await browser.newPage({
    viewport: { width: 320, height: 568 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: 'reduce',
  })
  p.setDefaultTimeout(12000)
  const errors = []
  p.on('pageerror', (e) => errors.push(String(e)))
  await p.goto(origin + '/#' + code)
  async function fit(stage) {
    const layout = await p.evaluate(() => ({
      viewport: innerWidth,
      page: document.documentElement.scrollWidth,
      overflow: [...document.querySelectorAll('dialog[open],.panel')]
        .filter((e) => e.scrollWidth > e.clientWidth + 1)
        .map((e) => e.tagName + ' ' + e.className),
    }))
    assert.equal(layout.page, layout.viewport, stage + ' body overflow')
    assert.deepEqual(layout.overflow, [], stage + ' panel overflow')
  }
  await p.fill('#name', 'Skylark')
  await fit('join')
  await p.tap('form button')
  await p.tap('#seal')
  await p.fill('#text', 'Tickets from our first trip')
  await fit('composer')
  for (const id of notes[5]) await p.tap('[data-star="' + id + '"]')
  await p.tap('#send')
  await p.waitForSelector('#listen')
  const states = await Promise.all(members.map((p) => post('state', p.key)))
  for (const s of states) {
    assert.equal(s.players.length, 6)
    assert.equal(s.access, 'deny')
    assert.equal(s.partner, s.me + 1)
    assert.deepEqual(
      s.tune,
      notes[s.partner].map((n) => 3 - Math.floor(n / 7)),
    )
    assert.ok(s.players.every((p) => !p.text && !p.stars && !p.wish && !p.key))
  }
  await p.tap('#listen')
  await p.waitForSelector('.bells button:enabled')
  const tap = async (i) => p.locator('.bells button').nth(i).tap()
  // Mistaken answer, followed by the correct one. Complete all other
  // performances while this player has only entered the first note.
  for (let i = 0; i < 4; i++) await tap(0)
  await p.waitForSelector('#listen:enabled')
  await p.tap('#listen')
  await p.waitForSelector('.bells button:enabled')
  await tap(3)
  await Promise.all(
    states.map((state, i) =>
      post('light', members[i].key, { tune: state.tune }),
    ),
  )
  await p.waitForFunction(
    () =>
      document.querySelectorAll('#list .chip').length === 6 &&
      document.querySelector('#list').textContent.split('✦').length === 6,
  )
  await fit('challenge')
  for (const i of [2, 1, 0]) await tap(i)
  await p.waitForSelector('#count')
  await p.waitForSelector('#download')
  await fit('reveal')
  assert.equal(await p.locator('[data-person]').count(), 6)
  await p.tap('[data-person="0"]')
  assert.equal(await p.textContent('.mem'), 'Ticket 1')
  assert.ok(!(await p.textContent('dialog[open]')).includes('Future 0'))
  await p.tap('#close')
  await p.reload()
  await p.waitForSelector('#download')
  assert.equal(await p.locator('[data-person]').count(), 6)
  assert.deepEqual(errors, [])
  console.log(
    'Six players, concurrent submissions, missed melody, retry, mid-song updates, narrow touch UI, reload and WebGL fallback passed.',
  )
} finally {
  await browser?.close()
  if (host?.key) await post('delete', host.key)
}
