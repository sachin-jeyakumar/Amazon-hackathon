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
  const code = p.url().split('#')[1]
  let key
  async function friend(action, data = {}) {
    const response = await fetch(url + '/api', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + (key || ''),
      },
      body: JSON.stringify({ action, code, ...data }),
    })
    if (!response.ok) throw Error('friend action failed')
    return await response.json()
  }
  const other = await friend('join', { name: 'Meera' })
  key = other.key
  await wait(1400)
  cap(
    'Meera joins from a second client and seals her memory. I can’t read it yet.',
  )
  await friend('seal', {
    stars: [0, 17, 11, 27],
    text: 'You always left the fairy lights on until I got back from the library. I still look for them when I come home.',
    wish: 'One more Christmas in the same city.',
  })
  await wait(2000)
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
  cap(
    'I draw four stars. Higher stars play higher notes. This is the tune Meera will hear.',
  )
  for (const n of [21, 2, 18, 13]) {
    await click('[data-star="' + n + '"]')
    events.push([now(), [12, 7, 4, 0][Math.floor(n / 7)]])
    await wait(730)
  }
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
  await friend('light', { tune: (await friend('state')).tune })
  await p.waitForSelector('#count')
  cap('The final note starts a shared countdown.')
  await p.waitForSelector('#download')
  songAt = now()
  cap(
    'We hear both drawings become one music-box track. Each ornament lights up in turn.',
  )
  await wait(7400)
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
  await click('#wav')
  await wait(1200)
  await click('#download')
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
