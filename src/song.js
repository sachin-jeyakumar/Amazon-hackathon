// Synthesize the same music-box performance for Web Audio and WAV export.
import { tones } from './constellations.js'
export const lead = 1.1,
  bar = 1.62,
  rate = 44100
export function timing(arrangement = 'box') {
  return arrangement === 'bells' ? { lead: 0.84, bar: 1.18 } : { lead, bar }
}
export function arrange(players, arrangement = 'box') {
  const lively = arrangement === 'bells'
  const { lead, bar } = timing(arrangement)
  const length = lead + players.length * bar + 3
  const out = new Float32Array(Math.ceil(length * rate))
  function bell(at, n, gain, seconds) {
    const start = Math.round(at * rate),
      span = Math.min(Math.floor(seconds * rate), out.length - start)
    const step = (2 * Math.PI * 440 * 2 ** (n / 12)) / rate
    for (let i = 0; i < span; i++) {
      const x = i * step
      out[start + i] +=
        gain *
        Math.min(1, i / 400) *
        Math.exp((-7 * i) / span) *
        (Math.sin(x) +
          0.23 * Math.sin(2.003 * x) +
          0.075 * Math.sin(3 * x) +
          (lively ? 0.16 * Math.sin(4.21 * x) * Math.exp((-20 * i) / span) : 0))
    }
  }
  ;[0, 4, 7, 12, 16, 19].forEach((n, i) =>
    bell(i * (lively ? 0.09 : 0.124), n, 0.148, lively ? 1.3 : 1.85),
  )
  players.forEach(({ tune }, j) => {
    const offset = lead + j * bar
    const bass = [-24, -27, -29, -24][j % 4]
    bell(offset, bass, 0.19, 2.5)
    bell(offset + bar * 0.5, bass + 7, 0.098, 1.8)
    tune.forEach((n, i) => {
      const at = offset + (i * bar) / 4
      bell(at, tones[n], 0.26, lively ? 1.17 : 1.65)
      if (lively) {
        // A soft bass pulse under every beat and a bright offbeat chime.
        if (i % 2 === 1) bell(at, bass + 12, 0.09, 0.45)
        bell(at + bar / 8, tones[n] + 12, 0.074, 0.55)
        return
      }
      bell(at + 0.19, tones[n] + 12, 0.034, 0.85)
    })
  })
  ;[-24, -12, 0, 4, 7, 12].forEach((n, i) =>
    bell(length - 3 + i * 0.064, n, 0.14, 2.5),
  )
  return out
}
export function wav(samples) {
  const data = new ArrayBuffer(44 + samples.length * 2),
    v = new DataView(data)
  const label = (offset, s) =>
    [...s].forEach((ch, j) => v.setUint8(offset + j, ch.charCodeAt(0)))
  label(0, 'RIFF')
  label(8, 'WAVEfmt ')
  label(36, 'data')
  for (const [k, n] of [
    [4, data.byteLength - 8],
    [16, 16],
    [24, rate],
    [28, 2 * rate],
    [40, 2 * samples.length],
  ])
    v.setUint32(k, n, true)
  for (const [k, n] of [
    [20, 1],
    [22, 1],
    [32, 2],
    [34, 16],
  ])
    v.setUint16(k, n, true)
  samples.forEach((x, i) =>
    v.setInt16(44 + i * 2, Math.max(-1, Math.min(x, 1)) * 32767, true),
  )
  return new Blob([data], { type: 'audio/wav' })
}
