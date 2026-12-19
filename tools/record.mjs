import { chromium } from 'playwright'
import fs from 'node:fs'
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-unsafe-swiftshader'],
})
const dir = fs.mkdtempSync('/tmp/globe-video-')
console.log(dir)
const p = await browser.newPage({ viewport: { width: 1280, height: 720 } }),
  wait = (ms) => p.waitForTimeout(ms)
const url = 'http://127.0.0.1:4173'
const q = await browser.newPage({ viewport: { width: 1280, height: 720 } })
const scenes = [],
  second = []
const log = [],
  frames = [],
  events = []
const now = () => Date.now() - begin
function cap(text) {
  console.log(now(), text)
  log.push([now(), text])
}
const click = (s) => p.click(s, { timeout: 10000 })
let begin, tune, songAt, players
p.on('response', async (r) => {
  if (r.url().endsWith('/api') && r.ok())
    try {
      const obj = await r.json()
      if (obj.tune) tune = obj.tune
      if (obj.access === 'allow') players = obj.players
    } catch {}
})
try {
  await p.goto(url)
  await p.waitForTimeout(1800)
  const session = await p.context().newCDPSession(p)
  session.on('Page.screencastFrame', ({ data, sessionId }) => {
    session.send('Page.screencastFrameAck', { sessionId }).catch(() => {})
    const file = dir + '/' + frames.length + '.jpg'
    fs.writeFileSync(file, Buffer.from(data, 'base64'))
    frames.push([now(), file])
  })
  const remote = await q.context().newCDPSession(q)
  remote.on('Page.screencastFrame', ({ data, sessionId }) => {
    remote.send('Page.screencastFrameAck', { sessionId }).catch(() => {})
    const path = dir + '/m' + second.length + '.jpg'
    fs.writeFileSync(path, Buffer.from(data, 'base64'))
    second.push([now(), path])
  })
  begin = Date.now()
  await session.send('Page.startScreencast', { format: 'jpeg', quality: 89 })
  cap(
    'Last Christmas, we shared a hostel room. This year, we live in different cities.',
  )
  await wait(4700)
  cap(
    'The Missing Piece lets two to six friends build one Christmas snow globe.',
  )
  await click('#create')
  await p.fill('#name', 'Sachin')
  await p.fill('#title', 'Christmas in Room 404')
  await wait(2000)
  await click('form button')
  await p.waitForSelector('#copy')
  cap('An invitation link or QR code brings everyone into the same room.')
  await wait(3200)
  await click('#close')
  await remote.send('Page.startScreencast', { format: 'jpeg', quality: 89 })
  await q.goto(p.url())
  await q.fill('#name', 'Meera')
  scenes.push(now())
  cap(
    'Meera joins in a separate browser. Both players in this demo are automated.',
  )
  await wait(1800)
  await q.click('form button')
  await q.click('#seal')
  await q.fill(
    '#text',
    'You always left the fairy lights on until I got back from the library. I still look for them when I come home.',
  )
  await q.fill('#wish', 'One more Christmas in the same city.')
  for (const id of [0, 17, 11, 27]) {
    await q.click('[data-star="' + id + '"]')
    await wait(320)
  }
  cap(
    'Meera seals a memory and a constellation. Even the host can’t read her note yet.',
  )
  await wait(2100)
  await q.click('#send')
  await wait(1800)
  scenes.push(now())
  await click('#access')
  cap('AWS Cedar runs on our Node server. It denies access before the reveal.')
  await wait(4650)
  await click('#close')
  await click('#seal')
  cap(
    'I can leave a note, a photo or a voice clip, plus a wish for next Christmas.',
  )
  await p
    .locator('#text')
    .pressSequentially(
      'Four roommates. One kettle. Midnight noodles every exam week. I miss that little room.',
      { delay: 23 },
    )
  await p.fill('#wish', 'One last midnight feast together.')
  cap('I draw four stars. Listen for my four notes on Meera’s screen.')
  for (const n of [21, 2, 18, 13]) {
    await click('[data-star="' + n + '"]')
    events.push([now(), [12, 7, 4, 0][Math.floor(n / 7)]])
    await wait(730)
  }
  cap('Low, high, second, third. My four stars become keys 1, 4, 2, 3.')
  await click('#audition')
  ;[0, 12, 4, 7].forEach((n, i) => events.push([now() + 405 * i, n]))
  await wait(2100)
  await click('#send')
  cap(
    'I get Meera’s constellation. She gets mine. Neither of us can finish alone.',
  )
  await p.waitForSelector('#listen')
  await wait(1500)
  await click('#guide')
  await click('#listen')
  const tones = [0, 4, 7, 12]
  tune.forEach((n, i) => events.push([now() + i * 1100, tones[n]]))
  await p.waitForSelector('.bells button:enabled')
  await wait(450)
  cap('Guided mode shows the notes. Play them with taps or keys 1 to 4.')
  for (const n of tune) {
    await p.locator('.bells button').nth(n).click()
    events.push([now(), tones[n]])
    await wait(490)
  }
  cap('My part is done. The tree stays dark until Meera finishes hers.')
  await wait(3600)
  scenes.push(now())
  cap('Meera’s screen. Here are my four notes again, in the same order.')
  await q.click('#guide')
  await q.click('#listen')
  const sequence = [0, 3, 1, 2]
  sequence.forEach((n, i) => events.push([now() + 1100 * i, tones[n]]))
  await q.waitForSelector('.bells button:enabled')
  if ((await q.textContent('#beats')) !== '1 Bell · 4 Star · 2 Snow · 3 Tree')
    throw Error('Unexpected relay')
  cap(
    'Bell, star, snow, tree. Watch both devices as Meera completes the pattern.',
  )
  await wait(1350)
  for (const n of sequence.slice(0, 3)) {
    await q.locator('.bells button').nth(n).click()
    events.push([now(), tones[n]])
    await wait(540)
  }
  scenes.push(now())
  await q.locator('.bells button').nth(2).click()
  events.push([now(), 7])
  await p.waitForSelector('#count')
  cap('The final note starts a shared countdown.')
  await p.waitForSelector('#download')
  songAt = now()
  cap(
    'We hear both drawings become one music-box track. Each ornament lights up in turn.',
  )
  await q.waitForSelector('#download')
  await wait(3900)
  scenes.push(now())
  await q.close()
  await wait(3400)
  await click('#cinema')
  cap('Memory cinema brings our little stories together, one at a time.')
  await wait(5600)
  await click('[data-cinema="next"]')
  cap('This is the part I came for.')
  await wait(6800)
  await click('[data-cinema="close"]')
  await click('#access')
  cap(
    'Cedar now allows our memories. Our wishes stay sealed until 25 December next year.',
  )
  await wait(5200)
  await click('#close')
  const songFile = p.waitForEvent('download')
  await click('#wav')
  await (await songFile).saveAs(dir + '/download.wav')
  await wait(1200)
  const cardFile = p.waitForEvent('download')
  await click('#download')
  await (await cardFile).saveAs(dir + '/postcard.png')
  cap(
    'Save the song and postcard. Come back next Christmas to open the wishes.',
  )
  await wait(4500)
  cap('The Missing Piece   •   Our room was never the same without you.')
  await wait(3900)
  await session.send('Page.stopScreencast')
  fs.writeFileSync(
    dir + '/take.json',
    JSON.stringify({
      duration: now(),
      second,
      scenes,
      log,
      frames,
      events,
      songAt,
      players: players.map((p) => ({ tune: p.tune })),
    }),
  )
  console.log(frames.length)
  await click('#remove')
  await click('#delete')
} finally {
  await browser.close()
}
