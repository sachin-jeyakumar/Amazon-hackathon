import { chromium } from 'playwright'
import assert from 'node:assert/strict'

const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-unsafe-swiftshader'],
})
const host = 'http://127.0.0.1:4173'
const p = await browser.newPage({ viewport: { width: 1280, height: 800 } })
const errors = []
p.on('pageerror', (e) => errors.push(e.message))
let code, token
p.on('response', async (r) => {
  if (r.url() === host + '/api' && r.ok()) {
    try {
      const x = await r.json()
      if (x.key) {
        code = x.code
        token = x.key
      }
    } catch {}
  }
})
p.setDefaultTimeout(18000)
async function other(action, data = {}, key = '') {
  const result = await fetch(host + '/api', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Bearer ' + key,
    },
    body: JSON.stringify({ action, code, ...data }),
  })
  assert.ok(result.ok)
  return result.json()
}
try {
  await p.goto(host)
  await p.click('#create')
  await p.fill('#name', 'Sachin')
  await p.fill('#title', 'Christmas in Room 404')
  await p.selectOption('#countPlayers', '3')
  await p.click('form button')
  await p.waitForSelector('#copy')
  await p.click('#close')
  const friend = await other('join', { name: 'Meera' })
  await p.click('#finishInvites')
  await p.click('#confirmSeats')
  await p.waitForSelector('#finishInvites', { state: 'detached' })
  await other(
    'seal',
    {
      text: 'You always left the fairy lights on until I got back from the library. I still look for them when I come home.',
      stars: [0, 17, 11, 27],
      wish: 'hidden until next winter',
    },
    friend.key,
  )
  await p.click('#seal')
  await p.fill(
    '#text',
    'The kettle in our room made terrible tea. It made the best midnight noodles.',
  )
  await p.fill('#wish', 'secret letter')
  await p.click('#send')
  await p.click('#guide')
  await p.click('#listen')
  await p.waitForSelector('.bells button:enabled')
  assert.equal(
    await p.textContent('#beats'),
    '4 Star · 2 Snow · 3 Tree · 1 Bell',
  )
  for (const n of '4231') await p.keyboard.press(n)
  await p.waitForSelector('text=Your melody is complete')
  const state = await other('state', {}, friend.key)
  await other('light', { tune: state.tune }, friend.key)
  await p.waitForSelector('#cinema')
  await p.waitForTimeout(1700)
  await p.screenshot({ path: '/tmp/tmp-final-globe.png', fullPage: true })
  await p.click('#cinema')
  await p.click('[data-cinema="toggle"]')
  assert.equal(
    await p.getAttribute('[data-cinema="toggle"]', 'aria-label'),
    'Play slideshow',
  )
  await p.keyboard.press('ArrowRight')
  assert.equal(await p.textContent('.cinema-name'), 'Meera')
  assert.doesNotMatch(
    await p.textContent('.cinema'),
    /hidden until next winter|secret letter/,
  )
  await p.waitForTimeout(850)
  await p.screenshot({ path: '/tmp/tmp-cinema.png' })
  await p.setViewportSize({ width: 375, height: 720 })
  await p.waitForTimeout(500)
  await p.screenshot({ path: '/tmp/tmp-cinema-mobile.png' })
  assert.ok(
    await p.evaluate(
      () => document.querySelector('.cinema').scrollWidth <= innerWidth,
    ),
  )
  await p.click('[data-cinema="restart"]')
  assert.equal(await p.textContent('.cinema-name'), 'Sachin')
  await p.keyboard.press('Escape')
  await p.waitForSelector('.cinema', { state: 'detached' })
  await p.reload()
  await p.click('#perform')
  await p.waitForSelector('.singing')
  await other('delete', {}, token)
  token = null
  await p.waitForSelector('#create')
  assert.deepEqual(errors, [])
  console.log(
    'Seat closure, guided keyboard, time lock, memory cinema navigation, mobile, reload, playback and deletion passed.',
  )
} finally {
  await browser.close()
  if (token) await other('delete', {}, token)
}
