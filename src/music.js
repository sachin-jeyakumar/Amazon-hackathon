let ctx, timer
export function wake() {
  ctx ??= new AudioContext()
  if (ctx.state === 'suspended') ctx.resume()
}
export function note(n, len = 1, vol = 0.085, delay = 0) {
  if (!ctx) return
  const start = ctx.currentTime + delay
  for (const [ratio, v] of [
    [1, 1],
    [2, 0.23],
    [3, 0.08],
  ]) {
    const o = ctx.createOscillator(),
      g = ctx.createGain()
    o.frequency.value = 440 * 2 ** (n / 12) * ratio
    o.connect(g).connect(ctx.destination)
    g.gain.setValueAtTime(0, start)
    g.gain.linearRampToValueAtTime(vol * v, start + 0.016)
    g.gain.exponentialRampToValueAtTime(0.00001, start + len)
    o.start(start)
    o.stop(start + len + 0.01)
  }
}
export function music() {
  wake()
  if (timer) {
    clearInterval(timer)
    timer = null
    return false
  }
  const melody = [
    0, 4, 7, 12, 11, 7, 4, 2, -2, 2, 5, 9, 7, 5, 2, -2, -5, 0, 4, 7, 9, 7, 4, 0,
    -7, -3, 0, 5, 4, 2, -3, 2,
  ]
  let i = 0
  const tick = () => {
    if (performanceTrack) return
    if (i % 8 === 0) note(melody[i] - 12, 3, 0.038)
    note(melody[i], 2, 0.034)
    i = (i + 1) % melody.length
  }
  tick()
  timer = setInterval(tick, 440)
  return true
}
let performanceTrack
export function silence() {
  if (performanceTrack) {
    performanceTrack.stop()
    performanceTrack = null
  }
}
export function perform(samples, rate) {
  silence()
  if (!ctx || ctx.state === 'suspended') return
  const sound = ctx.createBuffer(1, samples.length, rate)
  sound.copyToChannel(samples, 0)
  const source = ctx.createBufferSource()
  source.buffer = sound
  source.connect(ctx.destination)
  performanceTrack = source
  source.onended = () => {
    if (performanceTrack === source) performanceTrack = null
  }
  source.start()
}
