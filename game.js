import { pitch } from './src/constellations.js'
import cedar from '@cedar-policy/cedar-wasm/nodejs'
import { randomBytes, randomInt } from 'node:crypto'
import { readFileSync } from 'node:fs'
const policy = readFileSync(new URL('./rules.cedar', import.meta.url), 'utf8')
export function check(ok, message, status = 400) {
  if (!ok) throw Object.assign(Error(message), { status })
}
function clean(value, max) {
  check(
    typeof value === 'string' && value.trim() && value.trim().length <= max,
    'Check the length of your entry.',
  )
  return value.trim()
}
export const token = () => randomBytes(24).toString('hex')
function seat(name, existing = []) {
  let tune
  do {
    tune = Array.from({ length: 4 }, () => randomInt(4))
  } while (
    new Set(tune).size < 3 ||
    existing.some((p) => p.tune.join() === tune.join())
  )
  return { key: token(), name: clean(name, 22), tune, lit: false }
}
export function create({ name, title, count, demo }, code) {
  check(
    Number.isInteger(count) && count >= 2 && count <= 6,
    'Choose two to six players.',
  )
  const now = new Date()
  const r = {
    code,
    title: clean(title, 42),
    count,
    demo: demo === true,
    created: now.getTime(),
    relay: true,
    revision: 1,
    openAt: 0,
    anniversary: Date.UTC(now.getUTCFullYear() + 1, 11, 25),
    players: [seat(name)],
  }
  if (r.demo) {
    r.count = 4
    for (const [friend, text, wish] of [
      [
        'Meera',
        'Remember when the power went out during finals? We put fairy lights in a bottle and studied till sunrise. I still have that bottle.',
        'May we always find a little light.',
      ],
      [
        'Kabir',
        'My favourite part of college was the walk back from the chai stall. Five minutes of walking, forty minutes of talking.',
        'One more chai together.',
      ],
      [
        'Tara',
        'Room 404 felt like home because someone always left the door open. Come visit, wherever we end up.',
        'A reunion next Christmas!',
      ],
    ])
      r.players.push({
        ...seat(friend, r.players),
        memory: { text, wish },
        lit: false,
      })
  }
  return r
}
function ready(r) {
  return r.players.length === r.count && r.players.every((p) => p.memory)
}
export function decision(r, key, action, now = Date.now()) {
  const i = r.players.findIndex((p) => p.key === key),
    p = r.players[i]
  const context = {
    member: i >= 0,
    host: i === 0,
    vacancies: r.players.length >= 2 && r.players.length < r.count,
    ready: ready(r),
    lit: !!p?.lit,
    sealed: !!p?.memory,
    open: !!r.openAt && now >= r.openAt,
    anniversary: now >= r.anniversary,
  }
  const answer = cedar.isAuthorized({
    principal: { type: 'Player', id: String(i) },
    action: { type: 'Action', id: action },
    resource: { type: 'Globe', id: r.code },
    context,
    entities: [],
    policies: { staticPolicies: policy },
  })
  if (answer.type !== 'success' || answer.response.diagnostics.errors.length)
    throw Error('Policy evaluation failed')
  return answer.response.decision
}
function partner(r, i) {
  return r.relay && ready(r) ? (i + 1) % r.count : i
}
export function change(r, key, b) {
  if (b.action === 'join') {
    check(
      !r.demo && r.players.length < r.count,
      'This globe is full. Reopen it on the device you joined with.',
    )
    const p = seat(b.name, r.players)
    check(
      !r.players.some((a) => a.name.toLowerCase() === p.name.toLowerCase()),
      'That name is taken. Try a nickname.',
    )
    r.players.push(p)
    r.revision++
    return p.key
  }
  check(
    ['delete', 'seal', 'light', 'closeSeats'].includes(b.action) &&
      decision(r, key, b.action) === 'allow',
    'That action is locked.',
    403,
  )
  const p = r.players.find((x) => x.key === key)
  if (b.action === 'closeSeats') {
    check(
      b.joined === r.players.length,
      'Someone joined. Review the room and try again.',
      409,
    )
    r.count = r.players.length
  }
  if (b.action === 'seal') {
    let { text, wish, photo, audio } = b
    if (photo)
      check(
        typeof photo === 'string' &&
          photo.length < 650000 &&
          /^data:image\/jpeg;base64,[a-zA-Z0-9+/]+=*$/.test(photo),
        'Please choose a smaller photo.',
      )
    if (audio)
      check(
        typeof audio === 'string' &&
          audio.length < 850000 &&
          /^data:audio\/(webm|mp4|ogg);base64,[a-zA-Z0-9+/]+=*$/.test(audio),
        'Choose a shorter audio clip.',
      )
    if (b.stars !== undefined) {
      check(
        Array.isArray(b.stars) &&
          b.stars.length === 4 &&
          new Set(b.stars).size === 4 &&
          b.stars.every((id) => Number.isInteger(id) && id >= 0 && id < 28),
        'Select four different stars.',
      )
    }
    p.memory = {
      text: clean(text, 360),
      wish: wish ? clean(wish, 160) : '',
      stars: b.stars,
      photo: photo || '',
      audio: audio || '',
    }
    if (b.stars) p.tune = b.stars.map(pitch)
  }
  if (b.action === 'light') {
    check(
      JSON.stringify(r.players[partner(r, r.players.indexOf(p))].tune) ===
        JSON.stringify(b.tune),
      'Almost! Replay your melody and try again.',
    )
    p.lit = true
    if (r.demo) r.players.forEach((x) => (x.lit = true))
    if (r.players.every((x) => x.lit)) r.openAt = Date.now() + 3700
  }
  r.revision++
  return key
}
export function view(r, key, now = Date.now()) {
  const me = r.players.findIndex((p) => p.key === key)
  check(me >= 0, 'Join this globe first.', 403)
  const access = decision(r, key, 'readMemories', now),
    future = decision(r, key, 'readWishes', now)
  return {
    me,
    code: r.code,
    title: r.title,
    demo: r.demo,
    count: r.count,
    revision: r.revision,
    ready: ready(r),
    partner: partner(r, me),
    tune: r.players[partner(r, me)].tune,
    countdown: Math.max(0, r.openAt - now),
    access,
    future,
    anniversary: r.anniversary,
    players: r.players.map((p) => ({
      name: p.name,
      lit: p.lit,
      sealed: !!p.memory,
      ...(access === 'allow'
        ? {
            tune: p.tune,
            stars: p.memory.stars,
            text: p.memory.text,
            photo: p.memory.photo,
            audio: p.memory.audio,
            hasWish: !!p.memory.wish,
            wish: future === 'allow' ? p.memory.wish : null,
          }
        : {}),
    })),
  }
}
