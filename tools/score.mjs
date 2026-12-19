import fs from 'node:fs'
import { arrange, wav } from '../src/song.js'
const { frames, duration, log, events, songAt, players, second, scenes } =
  JSON.parse(fs.readFileSync('take.json'))
const sec = duration / 1000,
  rate = 44100
let k = 0,
  j = 0
for (let i = 0; i < sec * 24; i++) {
  while (k < frames.length - 1 && frames[k + 1][0] <= (i * 1000) / 24) k++
  const time = (i * 1000) / 24
  while (second && j < second.length - 1 && second[j + 1][0] <= time) j++
  const remote =
    scenes &&
    ((time >= scenes[0] && time < scenes[1]) ||
      (time >= scenes[2] && time < scenes[3]))
  fs.linkSync(remote ? second[j][1] : frames[k][1], 'f' + i + '.jpg')
  if (second) fs.linkSync(second[j][1], 'g' + i + '.jpg')
}
const s = new Float32Array(Math.ceil(rate * sec))
function ring(t, n, v, decay) {
  for (let i = 0; i < rate * decay; i++) {
    const index = Math.round(t * rate) + i,
      w = (2 * Math.PI * 440 * 2 ** (n / 12) * i) / rate
    if (index >= s.length) break
    s[index] +=
      Math.min(1, i / 640) *
      v *
      (Math.sin(w) + 0.23 * Math.sin(w * 2) + 0.08 * Math.sin(w * 3)) *
      Math.exp((-7 * i) / (rate * decay))
  }
}
const tune = [
  0, 4, 7, 12, 11, 7, 4, 2, -2, 2, 5, 9, 7, 5, 2, -2, -5, 0, 4, 7, 9, 7, 4, 0,
  -7, -3, 0, 5, 4, 2, -3, 2,
]
for (let i = 0; i * 0.48 < sec - 2; i++) {
  const t = i * 0.48,
    n = tune[i % 32],
    v = t > events[0][0] / 1000 - 1 && t < songAt / 1000 + 7 ? 0.022 : 0.091
  ring(t, n, v, 2.5)
  if (i % 8 === 0) ring(t, n - 12, v * 1.48, 4)
}
for (const [ts, n] of events) ring(ts / 1000, n, 0.235, 1.82)
ring(sec - 2, 0, 0.1, 2)
ring(sec - 2, 4, 0.08, 2)
ring(sec - 2, 12, 0.08, 2)
if (players) {
  const song = arrange(players),
    idx = Math.round((songAt * rate) / 1000)
  song.forEach((x, i) => (s[idx + i] = 0.13 * s[idx + i] + x))
  fs.writeFileSync('theme.wav', Buffer.from(await wav(song).arrayBuffer()))
}
fs.writeFileSync('song.f32', Buffer.from(s.buffer))
const time = (t) => new Date(t).toISOString().slice(11, 23).replace('.', ',')
fs.writeFileSync(
  'sub.srt',
  log
    .map(
      ([ts, txt], i) =>
        i +
        1 +
        '\n' +
        time(ts) +
        ' --> ' +
        time((log[i + 1]?.[0] || duration) - 1) +
        '\n' +
        txt +
        '\n',
    )
    .join('\n'),
)
console.log(sec, frames.length, log)
