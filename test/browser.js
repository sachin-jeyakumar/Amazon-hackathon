import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-unsafe-swiftshader'],
})
const errors = []
async function page(width, height) {
  const p = await browser.newPage({ viewport: { width, height } })
  p.on('pageerror', (e) => errors.push(e.message))
  p.setDefaultTimeout(16000)
  p.on('response', async (r) => {
    if (r.url().endsWith('/api') && r.ok())
      try {
        const obj = await r.json()
        if (obj.tune) p.notes = obj.tune
        if (
          obj.access === 'deny' &&
          obj.players.some((x) => x.text || x.photo || x.audio)
        )
          errors.push('premature disclosure')
      } catch {}
  })
  await p.addInitScript(() => {
    // Feed a generated tone into the browser's actual MediaRecorder.
    navigator.mediaDevices.getUserMedia = async () => {
      const ctx = new AudioContext(),
        dest = ctx.createMediaStreamDestination(),
        osc = ctx.createOscillator()
      osc.connect(dest)
      osc.start()
      return dest.stream
    }
  })
  await p.goto('http://127.0.0.1:4173')
  return p
}
async function play(p) {
  await p.click('#listen')
  await p.waitForSelector('.bells button:enabled')
  for (const n of p.notes) await p.locator('.bells button').nth(n).click()
}
try {
  const a = await page(1280, 800),
    b = await page(390, 844)
  await a.waitForTimeout(1200)
  await a.screenshot({ path: '/tmp/star-home.png' })
  await a.click('#create')
  await a.fill('#name', 'Sam')
  await a.click('form button')
  await a.waitForSelector('#copy')
  const url = a.url()
  console.log('host ready')
  await a.click('#close')
  await a.click('#seal')
  await a.fill('#text', 'still here')
  await a.fill('#wish', 'next year')
  for (const n of [21, 9, 4, 20]) await a.click('[data-star="' + n + '"]')
  await a.click('#audition')
  await a.screenshot({ path: '/tmp/star-grid.png' })
  await a.setInputFiles('#image', 'public/backup.webp')
  await a.waitForSelector('.preview')
  await a.click('#record')
  await a.waitForTimeout(1800)
  await a.click('#record')
  await a.waitForSelector('audio')
  await a.click('#send')
  console.log('host sealed photo and voice')
  await b.goto(url)
  await b.fill('#name', 'Ada')
  await b.click('form button')
  await b.click('#seal')
  await b.fill('#text', '<b>escaped</b>')
  await b.click('#send')
  console.log('friend joined and sealed')
  await b.waitForSelector('#listen')
  assert.deepEqual(b.notes, [0, 2, 3, 1])
  await play(a)
  await b.waitForSelector('#list .chip:has-text("✦")')
  await play(b)
  for (const p of [a, b]) {
    await p.waitForSelector('#download')
    await p.waitForTimeout(1400)
    await p.screenshot({
      path: '/tmp/star-' + (p === a ? 'large' : 'small') + '.png',
      fullPage: true,
    })
    await p.locator('[data-person="0"]').click()
    assert.equal(await p.textContent('.mem'), 'still here')
    assert.ok(await p.locator('dialog .preview').isVisible())
    assert.ok(await p.locator('dialog audio').isVisible())
    await p.click('#next')
    assert.equal(await p.textContent('.mem'), '<b>escaped</b>')
    await p.click('#close')
  }
  console.log('both players opened ornaments')
  const audio = a.waitForEvent('download')
  await a.click('#wav')
  await (await audio).saveAs('/tmp/stars.wav')
  await a.selectOption('#arrangement', 'bells')
  const bells = a.waitForEvent('download')
  await a.click('#wav')
  assert.ok(
    (await readFile(await (await bells).path())).length <
      (await readFile('/tmp/stars.wav')).length,
  )
  await a.click('#safe-preview')
  const safe = a.waitForEvent('download')
  await a.click('#save-safe')
  assert.equal((await safe).suggestedFilename(), 'christmas-stars.png')
  await (await safe).saveAs('/tmp/initials-test.png')
  await a.click('#close')
  const calendar = a.waitForEvent('download')
  await a.click('#calendar')
  assert.doesNotMatch(
    await readFile(await (await calendar).path(), 'utf8'),
    /still here|Sam|Ada|next year|Bearer/,
  )
  console.log('Alternate music, initials preview and reminder export passed.')
  const download = a.waitForEvent('download')
  await a.click('#download')
  assert.equal((await download).suggestedFilename(), 'our-christmas.png')
  await (await download).saveAs('/tmp/star-card.png')
  await a.reload()
  await a.click('#remove')
  await a.click('#delete')
  await a.waitForSelector('#create')
  await a.click('#demo')
  await a.click('#seal')
  await a.click('#send')
  await play(a)
  await a.waitForSelector('#again')
  await a.waitForTimeout(2300)
  await a.screenshot({ path: '/tmp/star-solo.png' })
  await a.click('#again')
  await a.waitForSelector('#count')
  await a.waitForSelector('#again')
  await a.click('#remove')
  await a.click('#delete')
  await a.waitForSelector('#create')
  console.log('solo demo and replay passed')
  assert.deepEqual(errors, [])
  console.log('download, rejoin, delete passed')
} finally {
  await browser.close()
}
