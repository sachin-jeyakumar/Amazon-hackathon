import { colors, defaultStars } from './constellations.js'

// Treat the privacy boundary as an allow-list. The existing 3D scene can
// contain uploaded photos, so the preview and export share a clean canvas.
export function drawInitials(canvas, players) {
  const signatures = players.map(({ name, stars, tune }) => ({
    initial: name.match(/\p{L}/u)?.[0].toUpperCase().slice(0, 2) || '✦',
    stars: stars || defaultStars(tune),
  }))
  canvas.width = 1080
  canvas.height = 1350
  const c = canvas.getContext('2d')
  const fill = c.createRadialGradient(500, 500, 60, 540, 640, 900)
  fill.addColorStop(0, '#123d5b')
  fill.addColorStop(0.64, '#081e37')
  fill.addColorStop(1, '#030c20')
  c.fillStyle = fill
  c.fillRect(0, 0, 1080, 1350)
  c.strokeStyle = '#ffde994d'
  c.lineWidth = 2
  for (const pad of [28, 39])
    c.strokeRect(pad, pad, 1080 - pad * 2, 1350 - pad * 2)
  function star(x, y, r, color) {
    c.beginPath()
    for (let n = 0; n < 8; n++) {
      const a = (n * Math.PI) / 4,
        d = n % 2 ? r * 0.25 : r
      c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d)
    }
    c.fillStyle = color
    c.fill()
  }
  for (let i = 1; i <= 410; i++) {
    const x = 55 + ((i * 477.79) % 970),
      y = 55 + ((i * i * 29.146) % 1240)
    star(x, y, i % 11 === 0 ? 8 : 3, i % 7 === 0 ? '#ffe4b9bf' : '#bddeff70')
  }
  c.translate(540, 675)
  c.strokeStyle = '#fadaa033'
  for (const r of [114, 130, 468, 478]) {
    c.beginPath()
    c.arc(0, 0, r, 0, 2 * Math.PI)
    c.stroke()
  }
  for (let i = 0; i < 32; i++) {
    const angle = (i * Math.PI) / 16
    star(
      473 * Math.sin(angle),
      473 * Math.cos(angle),
      i % 4 === 0 ? 14 : 6,
      '#fadd9f',
    )
  }
  c.shadowColor = '#ffbe54'
  c.shadowBlur = 35
  star(0, 0, 96, '#ffe19c')
  c.save()
  c.rotate(Math.PI / 4)
  star(0, 0, 71, '#fffbda')
  c.restore()
  c.shadowBlur = 0
  for (const y of [-560, 560]) {
    star(0, y, 30, '#ffdb94')
    for (const sign of [-1, 1]) {
      star(sign * 61, y, 9, '#ffdb94')
      c.beginPath()
      c.moveTo(sign * 84, y)
      c.lineTo(sign * 255, y)
      c.strokeStyle = '#ffdb9477'
      c.stroke()
    }
  }
  c.textAlign = 'center'
  signatures.forEach(({ initial, stars }, i) => {
    const angle = (i * Math.PI * 2) / signatures.length
    const color = colors[i]
    const pitch = signatures.length > 4 ? 30 : 36
    c.save()
    c.translate(Math.sin(angle) * 302, -Math.cos(angle) * 302)
    const points = stars.map((id) => [
      ((id % 7) - 3) * pitch,
      (Math.floor(id / 7) - 1.5) * pitch - 20,
    ])
    c.shadowColor = color
    c.shadowBlur = 15
    c.lineWidth = 3
    c.strokeStyle = color
    c.beginPath()
    for (const p of points) c.lineTo(...p)
    c.stroke()
    points.forEach(([x, y], idx) => star(x, y, idx === 0 ? 19 : 14, '#fff7db'))
    c.shadowBlur = 0
    c.font = 'italic 53px Georgia,serif'
    c.fillStyle = color
    c.fillText(initial, 0, 105, 80)
    c.restore()
  })
}

function stamp(date) {
  return date
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}/, '')
}

// An all-day event stays on the intended Christmas in every calendar.
// No token, user name, browser URL, room code or wish can enter this file.
export function reminder(anniversary) {
  const day = stamp(new Date(anniversary)).slice(0, 8)
  const tomorrow = stamp(new Date(anniversary + 86400000)).slice(0, 8)
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//The Missing Piece//Christmas//EN',
    'BEGIN:VEVENT',
    'UID:christmas-' + day + '@the-missing-piece.local',
    'DTSTAMP:' + stamp(new Date()),
    'DTSTART;VALUE=DATE:' + day,
    'DTEND;VALUE=DATE:' + tomorrow,
    'SUMMARY:Open your Christmas globe',
    'DESCRIPTION:Wishes open at 00:00 UTC. Revisit your bookmark using the',
    '  original browser profile. Keep its site data and the original server.',
    'TRANSP:TRANSPARENT',
    'BEGIN:VALARM',
    'TRIGGER:PT9H',
    'ACTION:DISPLAY',
    'DESCRIPTION:Visit your Christmas globe in your original browser.',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n')
}
