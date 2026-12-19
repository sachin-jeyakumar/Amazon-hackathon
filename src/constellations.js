// A single score drives the grid, the bell challenge and the keepsake.
export const pitch = (id) => 3 - Math.floor(id / 7)
export const defaultStars = (tune) => tune.map((n, i) => (3 - n) * 7 + i * 2)
export const colors = [
  '#ffda90',
  '#94efff',
  '#ffa4bd',
  '#a2ffcf',
  '#cfafff',
  '#ffba94',
]
export const tones = [0, 4, 7, 12]
const xy = (id) => [(id % 7) * 40 + 20, Math.floor(id / 7) * 40 + 20]

export function trace(ids, color, playing = false) {
  const points = ids.map(xy)
  return `<svg viewBox="0 0 280 160" class="trace" aria-hidden="true" style="color:${color}">
 <polyline points="${points.join(' ')}" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
 ${points.map(([x, y], i) => `<g transform="translate(${x},${y})"><circle r="13" fill="currentColor" opacity=".19"/><path class="spark" style="--i:${i}" d="M0 -15 Q2 -2 12 0 Q2 2 0 15 Q-2 2 -12 0 Q-2 -2 0 -15" fill="#fffbe7"/>${playing ? '' : '<text x="11" y="-8" font-size="10" fill="white">' + (i + 1) + '</text>'}</g>`).join('')}
 </svg>`
}

export function drawEditor(root, initial, ping) {
  let points = initial.slice(),
    replace = true
  const line = root.querySelector('.path'),
    status = root.querySelector('.status')
  const update = () => {
    line.innerHTML = trace(points, colors[0])
    status.textContent =
      points.length === 4
        ? replace
          ? 'Tap a star to redraw'
          : 'Ready · 4 stars'
        : points.length + ' / 4 stars'
    root
      .querySelectorAll('[data-star]')
      .forEach((b, i) => b.setAttribute('aria-pressed', points.includes(i)))
  }
  for (let i = 0; i < 28; i++) {
    const b = document.createElement('button')
    b.type = 'button'
    b.dataset.star = i
    b.textContent = '✦'
    b.setAttribute(
      'aria-label',
      'Row ' + (4 - pitch(i)) + ', star ' + ((i % 7) + 1),
    )
    b.onclick = () => {
      if (replace || points.length === 4) {
        points = []
        replace = false
      }
      if (points.includes(i)) return
      points.push(i)
      ping(tones[pitch(i)])
      update()
    }
    root.querySelector('.dots').append(b)
  }
  root.querySelector('.reset').onclick = () => {
    points = initial.slice()
    replace = true
    update()
  }
  update()
  return () => {
    if (points.length !== 4)
      throw Error('Pick four stars, or reset to use the suggested shape.')
    return points
  }
}

export function paintScore(c, players, top, width) {
  const span = Math.min(width / players.length, 220),
    size = span * 0.8
  c.save()
  c.textAlign = 'center'
  players.forEach((p, i) => {
    const ids = p.stars || defaultStars(p.tune)
    const x = width / 2 + (i - (players.length - 1) / 2) * span
    c.save()
    c.translate(x - size / 2, top)
    c.scale(size / 280, size / 280)
    c.strokeStyle = colors[i]
    c.fillStyle = '#ffffe9'
    c.lineWidth = 3.5
    c.shadowColor = colors[i]
    c.shadowBlur = 12
    c.beginPath()
    for (const id of ids) c.lineTo(...xy(id))
    c.stroke()
    for (const id of ids) {
      c.beginPath()
      c.arc(...xy(id), 9, 0, Math.PI * 2)
      c.fill()
    }
    c.restore()
    c.font = '26px Georgia'
    c.fillStyle = colors[i]
    c.fillText(p.name, x, top + size * 0.58 + 36, span * 0.95)
  })
  c.restore()
}
