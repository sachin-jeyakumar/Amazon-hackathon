import './cinema.css'
import { colors, defaultStars, trace } from './constellations.js'
import {
  createElement,
  Pause,
  Play,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  X,
} from 'lucide'

function element(tag, className, value) {
  const node = document.createElement(tag)
  node.className = className
  if (value !== undefined) node.textContent = value
  return node
}

function mark(button, icon, label) {
  const symbol = createElement(icon)
  symbol.setAttribute('aria-hidden', 'true')
  button.replaceChildren(symbol)
  button.setAttribute('aria-label', label)
  button.title = label
}

function button(id, icon, label, action) {
  const node = element('button', 'cinema-key')
  node.type = 'button'
  node.dataset.cinema = id
  node.onclick = action
  mark(node, icon, label)
  return node
}

function shape(player, index) {
  const stars = player.stars || defaultStars(player.tune)
  const figure = element('div', 'cinema-shape')
  // Only generated integer coordinates enter the SVG. All user prose uses textContent.
  figure.innerHTML = trace(stars, colors[index], true)
  return figure
}

function chapter(player, index) {
  const page = element('article', 'cinema-chapter')
  const words = element('div', 'cinema-words')
  const hasPicture = player.photo?.startsWith('data:image/jpeg;base64,')
  if (hasPicture) {
    const frame = element('figure', 'cinema-print')
    const image = document.createElement('img')
    image.alt = 'Photo from ' + player.name
    image.onerror = () => {
      frame.remove()
      page.classList.remove('with-print')
    }
    image.src = player.photo
    frame.append(image)
    page.classList.add('with-print')
    page.append(frame)
  }
  const excerpt = element('blockquote', 'cinema-quote', player.text)
  if (player.text.length > 150) excerpt.classList.add('long')
  words.append(
    shape(player, index),
    element('h2', 'cinema-name', player.name),
    excerpt,
  )
  if (player.wish) {
    const wish = element('aside', 'cinema-wish')
    wish.append(
      element('b', '', 'A Christmas wish'),
      element('span', '', player.wish),
    )
    words.append(wish)
  }
  if (/^data:audio\/(webm|ogg|mp4);base64,/.test(player.audio)) {
    const voice = document.createElement('audio')
    voice.controls = true
    voice.preload = 'metadata'
    voice.setAttribute('aria-label', 'Voice from ' + player.name)
    voice.src = player.audio
    words.append(voice)
  }
  page.append(words)
  return page
}

// The dialog only gets the already-authorized view. It never reads storage or
// requests another player's data, even when a wish is still sealed.
export function openCinema(players, title) {
  if (
    !players?.length ||
    !players.every((p) => typeof p.text === 'string' && p.tune?.length === 4) ||
    document.querySelector('.cinema[open]')
  )
    return
  const box = element('dialog', 'cinema')
  box.setAttribute('aria-label', 'Memory cinema')
  const header = element('div', 'cinema-top')
  const caption = element('div', 'cinema-heading')
  caption.append(
    element('span', '', 'Memory cinema'),
    element('strong', '', title),
  )
  const close = button('close', X, 'Close cinema', () => box.close())
  header.append(caption, close)
  const stage = element('section', 'cinema-stage')
  stage.tabIndex = 0
  stage.setAttribute('aria-label', 'Shared memory')
  stage.setAttribute('aria-live', 'polite')
  stage.setAttribute('aria-atomic', 'true')
  const footer = element('div', 'cinema-bottom')
  const strip = element('div', 'cinema-strip')
  strip.setAttribute('aria-label', 'Choose a memory')
  strip.setAttribute('role', 'group')
  const controls = element('div', 'cinema-controls')
  const count = element('span', 'cinema-count')
  const prev = button('prev', ChevronLeft, 'Previous memory', () =>
    show(index - 1),
  )
  const next = button('next', ChevronRight, 'Next memory', () =>
    show(index + 1),
  )
  const toggle = button('toggle', Pause, 'Pause slideshow', () => {
    if (finished) restart.onclick()
    else setPlaying(!playing)
  })
  const restart = button('restart', RotateCcw, 'Restart slideshow', () => {
    show(0)
    setPlaying(true)
  })
  controls.append(restart, prev, toggle, next, count)
  footer.append(strip, controls)
  box.append(header, stage, footer)

  let index = 0,
    played = 0,
    duration = 0,
    last = 0,
    frame = 0,
    playing = false,
    finished = false
  const slices = players.map((p, i) => {
    const item = element('button', 'cinema-segment')
    item.type = 'button'
    item.style.setProperty('--tint', colors[i])
    item.setAttribute('aria-label', 'View memory from ' + p.name)
    item.onclick = () => show(i)
    strip.append(item)
    return item
  })
  function update() {
    slices[index].style.setProperty('--amount', Math.min(1, played / duration))
  }
  function advance(now) {
    if (!playing || !box.open) return
    played += Math.max(0, now - last)
    last = now
    update()
    if (played >= duration) {
      if (index === players.length - 1) {
        finished = true
        setPlaying(false)
        return
      }
      show(index + 1)
    }
    frame = requestAnimationFrame(advance)
  }
  function setPlaying(value) {
    cancelAnimationFrame(frame)
    playing = value
    if (playing) {
      stage.querySelector('audio')?.pause()
      last = performance.now()
      frame = requestAnimationFrame(advance)
    }
    mark(
      toggle,
      finished ? RotateCcw : playing ? Pause : Play,
      finished
        ? 'Replay slideshow'
        : playing
          ? 'Pause slideshow'
          : 'Play slideshow',
    )
  }
  function show(i) {
    if (i < 0 || i >= players.length) return
    stage.querySelector('audio')?.pause()
    index = i
    const person = players[i]
    if (finished) mark(toggle, Play, 'Play slideshow')
    finished = false
    // Give longer notes extra reading time. Scrolling or playing a voice
    // recording pauses the slides until the viewer presses play again.
    duration = Math.max(
      8000,
      3200 + (person.text.length + (person.wish?.length || 0)) * 59,
    )
    last = performance.now()
    played = 0
    box.style.setProperty('--tint', colors[index])
    stage.replaceChildren(chapter(person, index))
    stage.scrollTop = 0
    const voice = stage.querySelector('audio')
    if (voice)
      voice.onplay = () => {
        if (playing) setPlaying(false)
      }
    slices.forEach((el, j) => {
      el.style.setProperty('--amount', j < i ? 1 : 0)
      el.setAttribute('aria-current', String(j === i))
    })
    prev.disabled = index === 0
    next.disabled = index === players.length - 1
    count.textContent = i + 1 + ' / ' + players.length
  }
  stage.onscroll = () => {
    if (stage.scrollTop > 0 && playing) setPlaying(false)
  }
  box.onkeydown = (e) => {
    if (e.target.closest('audio') || e.altKey || e.metaKey || e.ctrlKey) return
    if (e.key === 'ArrowLeft') prev.click()
    else if (e.key === 'ArrowRight') next.click()
    else if (e.code === 'Space' && !e.target.closest('button')) toggle.click()
    else return
    e.preventDefault()
  }
  const onVisibility = () => {
    if (document.hidden) {
      setPlaying(false)
      stage.querySelector('audio')?.pause()
    }
  }
  document.addEventListener('visibilitychange', onVisibility)
  box.onclose = () => {
    document.removeEventListener('visibilitychange', onVisibility)
    cancelAnimationFrame(frame)
    stage.querySelector('audio')?.pause()
    box.remove()
  }
  document.body.append(box)
  show(0)
  box.showModal()
  toggle.focus()
  setPlaying(!matchMedia('(prefers-reduced-motion: reduce)').matches)
}
