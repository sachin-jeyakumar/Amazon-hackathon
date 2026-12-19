export function sky(canvas) {
  const c = canvas.getContext('2d'),
    bg = document.createElement('canvas'),
    b = bg.getContext('2d')
  let w,
    h,
    flakes = []
  function paint() {
    w = bg.width = canvas.width = innerWidth
    h = bg.height = canvas.height = innerHeight
    let seed = 52,
      rand = () => (seed = (16807 * seed) % 2147483647) / 2147483647
    const g = b.createLinearGradient(0, 0, 0, h)
    g.addColorStop(0, '#050f23')
    g.addColorStop(0.55, '#0b223c')
    g.addColorStop(1, '#255071')
    b.fillStyle = g
    b.fillRect(0, 0, w, h)
    let x = w * (w < 780 ? 0.5 : 0.72),
      y = h * (w < 780 ? 0.29 : 0.46)
    const haze = b.createRadialGradient(x, y, 0, x, y, w * 0.49)
    haze.addColorStop(0, '#2c6782')
    haze.addColorStop(0.62, '#1c4b6a77')
    haze.addColorStop(1, '#0b203000')
    b.fillStyle = haze
    b.fillRect(0, 0, w, h)
    for (let i = 0; i < (w * h) / 3000; i++) {
      let x = rand() * w,
        y = rand() * h,
        s = rand() ** 4 * 1.2 + 0.35
      b.fillStyle = 'rgba(226,244,255,' + (0.2 + rand() * 0.6) + ')'
      b.beginPath()
      b.arc(x, y, s, 0, 7)
      b.fill()
    }
    for (let i = 0; i < 17; i++) {
      let x = rand() * w,
        y = rand() * h * 0.87,
        r = 2 + rand() * 5
      b.fillStyle = '#ffe6ae'
      b.shadowColor = '#ffd580'
      b.shadowBlur = 8
      b.beginPath()
      for (let j = 0; j < 8; j++)
        b.lineTo(
          x + Math.cos(j * 0.785) * r * (j % 2 ? 0.18 : 0.82),
          y + Math.sin(j * 0.785) * r * (j % 2 ? 0.18 : 1.26),
        )
      b.fill()
    }
    b.shadowBlur = 0
    for (let j = 0; j < 4; j++) {
      b.fillStyle = ['#1e405a', '#142f49', '#0e243c', '#07182b'][j]
      for (let i = -5; i < w + 30; ) {
        const d = Math.abs(i / w - 0.5) * 2,
          H = h * (0.09 + rand() * 0.12 + d ** 4 * 0.2),
          y =
            h * (0.92 + 0.069 * j - 0.04 * Math.cos((i / w) * 10 + j)) +
            H * 0.34
        b.beginPath()
        b.moveTo(i, y - H)
        for (let k = 0; k < 14; k++) {
          let a = k / 14,
            dx = H * (0.02 + a * 0.18) * (0.65 + rand() * 0.48)
          for (let sign of [1, -1]) {
            b.moveTo(i, y - H + a * H * 0.86)
            b.lineTo(i + dx * sign, y - H + (a * 0.86 + 0.19) * H)
            b.lineTo(i, y - H + (a * 0.86 + 0.13) * H)
          }
        }
        b.fill()
        i += H * 0.084 + rand() * 10
      }
    }
    flakes = Array.from({ length: Math.round((w * h) / 6800) }, () => [
      rand() * w,
      rand() * h,
      rand() ** 3 * 2 + 0.6,
    ])
  }
  paint()
  addEventListener('resize', paint)
  let end = 0,
    last = 0
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  function draw(t) {
    requestAnimationFrame(draw)
    if (t - last < 45) return
    last = t
    c.drawImage(bg, 0, 0)
    for (let [x, y, r] of flakes) {
      c.fillStyle =
        t < end ? '#ffe2a4' : 'rgba(234,248,255,' + (0.18 + r * 0.15) + ')'
      c.beginPath()
      c.arc(
        x + Math.sin(t * 0.00065 + y) * 12,
        (y + (reduced ? 0 : t * r * 0.018)) % (h + 5),
        r,
        0,
        7,
      )
      c.fill()
    }
  }
  requestAnimationFrame(draw)
  return () => (end = performance.now() + 6000)
}
