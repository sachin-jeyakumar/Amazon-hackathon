import { openCinema } from './cinema.js'
import './style.css'
import { world } from './world.js'
import { sky } from './sky.js'
import {
  drawEditor,
  trace,
  colors,
  defaultStars,
  paintScore,
} from './constellations.js'
import { arrange, wav, rate, timing } from './song.js'
import { drawInitials, reminder } from './keepsakes.js'
import { music, note, wake, perform, silence } from './music.js'
import QRCode from 'qrcode'
import {
  createElement,
  Volume2,
  VolumeX,
  ArrowRight,
  Plus,
  Play,
  Rotate3d,
  KeyRound,
  X,
  Share2,
  LockKeyhole,
  Check,
  Clapperboard,
  CalendarPlus,
  Mic,
  Camera,
  Copy,
  Star,
  Bell,
  Snowflake,
  TreePine,
  Music2,
  Download,
  ShieldCheck,
  Trash2,
  Mail,
  RefreshCw,
} from 'lucide'
const $ = (s) => document.querySelector(s),
  page = $('#page'),
  dialog = $('dialog'),
  pop = $('#pop')
const icon = (name, size = 19) => {
  const el = createElement(name)
  el.setAttribute('width', size)
  el.setAttribute('height', size)
  el.setAttribute('aria-hidden', 'true')
  return el.outerHTML
}
const escape = (s) =>
  String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
const flash = sky($('#sky')),
  globe = world($('#globe'), (i) => memory(i))
const flat = $('#globe').classList.contains('flat')
if (flat)
  $('#globe').innerHTML =
    '<img id="backup" src="/backup.webp" alt="A Christmas village inside a snow globe">'
let room,
  code = '',
  rendered = '',
  poll,
  toastTimer,
  tick,
  recorder,
  activePhoto = '',
  activeAudio = '',
  gameId = 0
const storage = (c) => 'piece-' + c
function toast(msg) {
  const el = $('#toast')
  ;(dialog.open ? pop : document.body).append(el)
  el.textContent = msg
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => (el.textContent = ''), 3200)
}
function modal(html) {
  document.body.append($('#toast'))
  pop.innerHTML =
    '<button class="circle" id="close" aria-label="Close">' +
    icon(X, 17) +
    '</button>' +
    html +
    '<div class="empty error" role="alert"></div>'
  $('#close').onclick = () => dialog.close()
  if (!dialog.open) dialog.showModal()
  pop.querySelector('input')?.focus()
}
dialog.addEventListener('close', () => {
  pop.querySelector('audio')?.pause()
  if (recorder?.state === 'recording') recorder.stop()
  document.body.append($('#toast'))
})
dialog.onclick = (e) => {
  if (e.target === dialog) {
    const p = dialog.getBoundingClientRect()
    if (
      e.clientX < p.left ||
      e.clientX > p.right ||
      e.clientY > p.bottom ||
      e.clientY < p.top
    )
      dialog.close()
  }
}
function error(e) {
  if (dialog.open) pop.querySelector('.error').textContent = e.message
  else toast(e.message)
}
async function run(btn, task) {
  if (btn.disabled) return
  btn.disabled = true
  try {
    await task()
  } catch (e) {
    error(e)
  } finally {
    btn.disabled = false
  }
}
async function api(action, data = {}, c = code) {
  const res = await fetch('/api', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Bearer ' + (localStorage.getItem(storage(c)) || ''),
    },
    body: JSON.stringify({ action, code: c, ...data }),
    signal: AbortSignal.timeout(14000),
  })
  const body = await res.json()
  if (!res.ok) throw Object.assign(Error(body.error), { status: res.status })
  if (body.key) {
    localStorage.setItem(storage(body.code), body.key)
    delete body.key
  }
  return body
}
$('#brand').onclick = () => {
  location.href = location.pathname
}
$('#sound').innerHTML = icon(VolumeX)
$('#sound').title = 'Background music'
$('#sound').onclick = () => {
  const on = music()
  $('#sound').innerHTML = icon(on ? Volume2 : VolumeX)
  $('#sound').setAttribute(
    'aria-label',
    on ? 'Turn off background music' : 'Turn on background music',
  )
}
$('#help').onclick = () =>
  modal(`<div class="eyebrow">How it works</div><h3>One globe, together.</h3>
<p><b>01 &nbsp; Gather your people</b><br>Create a globe for 2–6 friends. Share the link or room code. Each friend needs a separate browser or device.</p>
<p><b>02 &nbsp; Leave a piece</b><br>Connect four stars to compose a tune. Add a note, photo, voice clip or future wish. Keep this browser to return.</p>
<p><b>03 &nbsp; Light the tree</b><br>Echo a friend’s constellation on four bells. When every friend finishes, open the ornaments together. Wishes unlock next Christmas.</p>
<button class="btn primary full" id="ok">Got it</button>`) ||
  ($('#ok').onclick = () => dialog.close())
function home() {
  page.innerHTML = `<div class="opening">
 <div class="eyebrow">A multiplayer Christmas story</div>
 <h1>The Missing <em>Piece<img src="/star.svg" alt=""></em></h1>
 <p class="lede">Draw four stars. A friend plays them back. Turn your memories into a Christmas song and a snow globe you can keep.</p>
 <div class="actions"><button class="primary btn" id="create">${icon(Plus)} Create a globe</button><button class="btn" id="join">${icon(KeyRound)} Join with code</button></div>
 <button class="link under" id="demo">${icon(Play, 16)} Try a solo demo</button></div>`
  $('#hint').innerHTML = flat ? '' : icon(Rotate3d, 17) + ' Drag to rotate'
  $('#create').onclick = () => enter(false)
  $('#join').onclick = () => enter(true)
  $('#demo').onclick = (e) => {
    wake()
    run(e.currentTarget, async () =>
      start(
        await api('create', {
          demo: true,
          count: 4,
          name: 'You',
          title: 'Our last Christmas in Room 404',
        }),
      ),
    )
  }
  const last = localStorage.getItem('last-globe')
  if (last) {
    page.insertAdjacentHTML(
      'beforeend',
      '<div><button class="tiny under" id="resume">Return to my globe →</button></div>',
    )
    $('#resume').onclick = () => load(last)
  }
}
function enter(join, c = '') {
  modal(`<div class="eyebrow">${join ? 'You’re invited' : 'A new story'}</div><h3>${join ? 'Join a globe' : 'Create a globe'}</h3><form>
 ${join ? `<label for="code">Room code</label><input required id="code" placeholder="7 characters" value="${escape(c)}" minlength="7" maxlength="7" style="text-transform:uppercase">` : ''}
 <label for="name">Your name</label><input id="name" required maxlength="22" placeholder="Nickname">
 ${
   join
     ? ''
     : `<label for="title">Globe name</label><input id="title" required maxlength="42" value="Our Christmas ${new Date().getFullYear()}">
 <label for="countPlayers">How many people, including you?</label><select id="countPlayers">${[2, 3, 4, 5, 6].map((i) => '<option>' + i + '</option>').join('')}</select><p class="tiny">Every seat must be filled to unlock the globe. You’ll get an invitation link next.</p>`
 }
 <button class="primary btn full">${join ? 'Join globe' : 'Create globe'} ${icon(ArrowRight)}</button></form>`)
  $('form').onsubmit = (e) => {
    e.preventDefault()
    wake()
    run(e.currentTarget.querySelector('button'), async () => {
      const name = $('#name').value
      if (join) {
        const id = $('#code').value.toUpperCase()
        start(
          await api(
            localStorage.getItem(storage(id)) ? 'state' : 'join',
            { name },
            id,
          ),
        )
      } else {
        start(
          await api('create', {
            name,
            title: $('#title').value,
            count: +$('#countPlayers').value,
          }),
        )
        invite()
      }
    })
  }
}
async function load(c) {
  if (!localStorage.getItem(storage(c))) return enter(true, c)
  try {
    start(await api('state', {}, c))
  } catch (e) {
    if (e.status === 404 || e.status === 403) {
      localStorage.removeItem('last-globe')
      localStorage.removeItem(storage(c))
      home()
    }
    error(e)
  }
}
function start(r) {
  code = r.code
  history.replaceState(null, '', '#' + code)
  if (!r.demo) localStorage.setItem('last-globe', code)
  dialog.close()
  rendered = ''
  render(r)
  clearInterval(poll)
  let busy = false,
    disconnected = false
  poll = setInterval(async () => {
    if (busy || room.replay) return
    busy = true
    try {
      const x = await api('state', {
        rev: room.revision,
        open: room.access === 'allow',
        future: room.future === 'allow',
      })
      if (
        !room.replay &&
        !x.same &&
        x.code === code &&
        x.revision >= room.revision
      )
        render(x)
      if (disconnected) toast('Reconnected')
      disconnected = false
    } catch (e) {
      if (e.status === 404) {
        clearInterval(poll)
        localStorage.removeItem(storage(code))
        if (localStorage.getItem('last-globe') === code)
          localStorage.removeItem('last-globe')
        location.href = location.pathname
        return
      }
      if (!disconnected) toast('Connection lost. Retrying…')
      disconnected = true
    } finally {
      busy = false
    }
  }, 950)
}
function invite() {
  const local = ['localhost', '127.0.0.1'].includes(location.hostname),
    url =
      (local && room.lan ? room.lan : location.origin) +
      location.pathname +
      '#' +
      code
  modal(`<div class="eyebrow">Invite friends</div><h3>${escape(room.title)}</h3><p>Room code &nbsp; <b class="badge">${code}</b></p>
 <div style="text-align:center"><canvas id="qr" style="border-radius:12px"></canvas></div>
 <p class="tiny">${local && !room.lan ? 'This server is local. Use another browser on this computer, or restart in LAN mode for phones.' : room.lan ? 'Connect phones to this Wi-Fi and scan to join.' : 'Scan the code or share the invitation link.'} Share only with friends. Anyone with the code can claim a free seat.</p>
 <input readonly aria-label="Invitation URL" value="${escape(url)}"><button class="btn primary full under" id="copy">${icon(Copy)} Copy invitation</button>`)
  QRCode.toCanvas($('#qr'), url, { width: 175, margin: 3 })
  $('#copy').onclick = async () => {
    try {
      await navigator.clipboard.writeText(url)
      $('#copy').textContent = 'Copied!'
    } catch {
      $('dialog input').select()
      document.execCommand('copy')
      $('#copy').textContent = 'Link selected'
    }
  }
}
const date = () =>
  new Date(room.anniversary).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })
let timers = [],
  arrangement = 'box'
function stopSong() {
  timers.forEach(clearTimeout)
  timers = []
  silence()
  document
    .querySelectorAll('.singing')
    .forEach((b) => b.classList.remove('singing'))
  globe.accent?.(-1)
  $('#starlight')?.remove()
}
function song(players, samples) {
  const { lead, bar } = timing(arrangement)
  page.style.setProperty('--note-time', bar / 4 + 's')
  stopSong()
  perform(samples, rate)
  const light = document.createElement('div')
  light.id = 'starlight'
  $('#globe').append(light)
  const buttons = [...document.querySelectorAll('[data-person]')]
  buttons.forEach((button, i) => {
    timers.push(
      setTimeout(
        () => {
          button.classList.add('singing')
          globe.accent?.(i)
          light.insertAdjacentHTML(
            'beforeend',
            trace(
              players[i].stars || defaultStars(players[i].tune),
              colors[i],
              true,
            ),
          )
        },
        (lead + bar * i) * 1000,
      ),
      setTimeout(
        () => {
          button.classList.remove('singing')
          globe.accent?.(-1)
        },
        (lead + bar * (i + 1)) * 1000 - 10,
      ),
    )
  })
}
function render(r) {
  const open = r.access === 'allow',
    self = r.players[r.me]
  const sig = r.revision + r.access + r.future + (r.replay ? 'replay' : '')
  if (sig === rendered) return
  if (
    room &&
    room.code === r.code &&
    room.revision === r.revision &&
    room.access === 'allow' &&
    !open &&
    !r.replay
  )
    return
  // A teammate finishing must not interrupt a melody in progress.
  if (r.ready && !self.lit && $('#game') && room?.code === r.code) {
    room = r
    rendered = sig
    const lit = r.players.filter((p) => p.lit).length
    $('#list')
      .querySelectorAll('.chip')
      .forEach((el, i) => {
        if (r.players[i].lit) el.textContent = '✦ ' + r.players[i].name
      })
    $('.panel strong').textContent = lit + ' / ' + r.count + ' melodies'
    $('#hint').textContent = lit + ' of ' + r.count + ' melodies played'
    return
  }
  room = r
  rendered = sig
  clearInterval(tick)
  gameId++
  const sealed = r.players.filter((p) => p.sealed).length,
    lit = r.players.filter((p) => p.lit).length
  document.body.className = open ? 'revealed' : 'playing'
  globe.update(open ? 'reveal' : 'dark', open ? r.players : [])
  if (flat) {
    $('#backup').style.filter = open ? '' : 'brightness(.55)'
    $('#hint').textContent = ''
  }
  $('#hint').innerHTML = open
    ? 'Open an ornament to explore'
    : lit + ' of ' + r.count + ' melodies played'
  const label = r.demo
    ? 'Solo demo · 3 simulated friends'
    : open
      ? 'Your Christmas keepsake'
      : 'Room ' + code
  const prompts = [
    'What’s one moment with these friends you’d love to live again?',
    'When did someone here make you feel at home?',
    'Which inside joke still makes you laugh?',
    'Which tiny tradition should you keep forever?',
    'What do you wish you had thanked someone for?',
    'Which ordinary day would you turn into a holiday?',
  ]
  const title = `<div class="eyebrow">${label}</div><h2>${escape(r.title)}</h2>`
  if (r.countdown) {
    dialog.close()
    page.innerHTML =
      '<div class="eyebrow">All pieces collected</div><h2>Make a wish…</h2><div id="count"></div>'
    const end = performance.now() + r.countdown
    let prev = 0
    const update = () => {
      const n = Math.max(0, Math.ceil((end - performance.now()) / 1000))
      if (prev !== n) {
        prev = n
        $('#count').textContent = n || '✦'
        note(9 - n, 1)
      }
    }
    update()
    tick = setInterval(update, 80)
    return
  }
  let content = ''
  if (open) {
    flash()
    content = `<p class="story">Every constellation holds a memory. Choose a friend to hear their four notes again.</p>
  <div class="night" style="--cols:${r.count <= 3 ? r.count : r.count === 4 ? 2 : 3}">
  ${r.players.map((p, i) => `<button data-person="${i}" style="--tint:${colors[i]}" aria-label="Open memory from ${escape(p.name)}">${trace(p.stars || defaultStars(p.tune), colors[i], true)}<span>${escape(p.name)}</span></button>`).join('')}</div>
  <div class="actions theatre"><button id="cinema" class="primary btn">${icon(Clapperboard)} Memory cinema</button><button class="btn" id="perform">${icon(Play, 16)} Play song</button><select aria-label="Song arrangement" id="arrangement"><option value="box">Music box</option><option value="bells">Bright bells</option></select></div>
  <div class="actions keepsakes"><button id="download" class="link">${icon(Download)} Postcard</button><button id="safe-preview" class="link">${icon(ShieldCheck, 16)} Initials only</button><button id="wav" class="link">${icon(Music2)} Save song</button><button id="again" class="link">${icon(RefreshCw, 16)} Replay</button></div>
  <p class="tiny">Bookmark this globe. Keep the original browser data and server available. ${r.players.some((p) => p.hasWish) ? 'Wishes ' + (r.future === 'allow' ? 'are open.' : 'open on ' + date() + ' UTC.') : ''} ${r.future !== 'allow' ? '<button class="link" id="calendar">' + icon(CalendarPlus, 15) + ' Calendar reminder</button>' : ''}</p>`
  } else {
    const roster = `<div id="list">${r.players.map((p, i) => `<span class="chip">${p.lit ? '✦' : p.sealed ? icon(Check, 15) : '○'} ${escape(p.name)}${i === r.me && !r.demo ? ' (you)' : ''}</span>`).join('')}${Array.from({ length: r.count - r.players.length }, () => '<span class="chip tiny">+ Waiting</span>').join('')}</div>`
    content = `<div class="panel"><div class="spread"><strong>${r.ready ? lit + ' / ' + r.count + ' melodies' : sealed + ' / ' + r.count + ' memories'}</strong>${!r.demo && r.players.length < r.count ? '<button id="invite" class="link">' + icon(Share2, 16) + ' Invite</button>' : ''}</div>${roster}
  ${r.me === 0 && r.players.length >= 2 && r.players.length < r.count ? '<button class="link" id="finishInvites">Close empty seats</button>' : ''}
  ${!self.sealed ? `<p>${prompts[r.me]}</p><button class="primary btn" id="seal">${icon(Mail)} Leave your piece</button>` : !r.ready ? '<p>Your piece is sealed. The bells will appear once everyone has left a memory.</p>' : self.lit ? '<p>Your melody is complete. Waiting for the others to light the tree…</p>' : '<div id="game"></div>'}</div>`
  }
  page.innerHTML =
    title +
    content +
    `<div class="spread"><button class="tiny" id="access">${icon(ShieldCheck, 16)} AWS Cedar · ${open ? 'Memories open' : 'Memories sealed'}</button>${r.me === 0 ? '<button class="tiny" id="remove" aria-label="Delete globe">' + icon(Trash2, 16) + '</button>' : ''}</div>`
  if ($('#invite')) $('#invite').onclick = invite
  if ($('#finishInvites'))
    $('#finishInvites').onclick = () => {
      const joined = r.players.length
      modal(
        `<h3>Keep the ${joined} of you?</h3><p>Everyone who joined stays in the globe. This permanently closes the ${r.count - joined} unused seat(s). Once each person seals a memory, the melody challenge begins.</p><button class="btn primary full" id="confirmSeats">Continue with ${joined} people</button>`,
      )
      $('#confirmSeats').onclick = (e) =>
        run(e.currentTarget, async () => {
          const result = await api('closeSeats', { joined })
          dialog.close()
          render(result)
        })
    }
  if ($('#seal')) $('#seal').onclick = seal
  if ($('#game')) game()
  if (open) {
    document
      .querySelectorAll('[data-person]')
      .forEach((b) => (b.onclick = () => memory(+b.dataset.person)))
    const picker = $('#arrangement')
    picker.value = arrangement
    let samples = arrange(r.players, arrangement)
    picker.onchange = () => {
      arrangement = picker.value
      wake()
      samples = arrange(r.players, arrangement)
      song(r.players, samples)
    }
    $('#safe-preview').onclick = () => {
      modal(
        '<h3>Initials only</h3><p class="tiny">Only initials and star drawings appear in this card. Photos, names, messages and the room code stay out.</p><canvas id="safe-card" aria-label="Initials and star drawings"></canvas><button class="btn primary full" id="save-safe">Save initials card</button>',
      )
      const canvas = $('#safe-card')
      drawInitials(canvas, r.players)
      $('#save-safe').onclick = () => {
        const a = document.createElement('a')
        a.href = canvas.toDataURL()
        a.download = 'christmas-stars.png'
        a.click()
      }
    }
    if ($('#calendar'))
      $('#calendar').onclick = () => {
        const a = document.createElement('a')
        a.href = URL.createObjectURL(
          new Blob([reminder(r.anniversary)], {
            type: 'text/calendar;charset=utf-8',
          }),
        )
        a.download = 'christmas-reminder.ics'
        a.click()
        setTimeout(() => URL.revokeObjectURL(a.href), 10000)
        toast('Import the calendar file and keep your globe bookmarked.')
      }
    song(r.players, samples)
    $('#perform').onclick = () => {
      wake()
      song(r.players, samples)
    }
    $('#cinema').onclick = () => {
      stopSong()
      wake()
      openCinema(r.players, r.title)
    }
    $('#wav').onclick = () => {
      const a = document.createElement('a')
      a.href = URL.createObjectURL(wav(samples))
      a.download = 'our-christmas-song.wav'
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 10000)
    }
    $('#download').onclick = (e) => run(e.currentTarget, postcard)
    $('#again').onclick = () => {
      wake()
      stopSong()
      document.body.className = ''
      globe.update('dark')
      rendered = ''
      render({ ...room, replay: true, countdown: 3200, access: 'deny' })
      setTimeout(() => render(r), 3200)
    }
  }
  $('#access').onclick = () =>
    modal(
      `<div class="eyebrow">Live permission check</div><h3>AWS Cedar</h3><p>Before sending any memories, the server checks whether this device belongs to the group and everyone has finished their melody.</p><div class="panel">Read memories <b class="badge">${r.access.toUpperCase()}</b><hr>Read wishes <b class="badge">${r.future.toUpperCase()}</b></div><p class="tiny">These are the actual policy decisions for your seat. Wishes stay locked until ${date()} UTC. The host can delete this globe.</p>`,
    )
  if ($('#remove'))
    $('#remove').onclick = () => {
      modal(
        '<h3>Delete this globe?</h3><p>This permanently removes the room, notes, photos, recordings and wishes for everyone.</p><button id="delete" class="btn primary full">Delete for everyone</button>',
      )
      $('#delete').onclick = (e) =>
        run(e.currentTarget, async () => {
          await api('delete')
          localStorage.removeItem(storage(code))
          if (localStorage.getItem('last-globe') === code)
            localStorage.removeItem('last-globe')
          location.href = location.pathname
        })
    }
}
function seal() {
  activeAudio = activePhoto = ''
  modal(`<div class="eyebrow">Your ornament</div><h3>A moment to keep</h3><form>
 <label for="text">Your memory</label><textarea required id="text" maxlength="360" placeholder="I still laugh when I think about…">${room.demo ? 'That rainy night we cooked noodles in a kettle for the whole floor. I wish we could do it all over again.' : ''}</textarea>
 <div class="row attach"><button type="button" class="chip" id="photo">${icon(Camera, 17)} Photo</button><button type="button" class="chip" id="record">${icon(Mic, 17)} Voice · 10s</button></div>
 <input hidden style="display:none" id="image" type="file" accept="image/*"><input hidden style="display:none" id="clip" type="file" accept="audio/webm,audio/mp4,audio/ogg">
 <div id="attachments"></div>
 <div id="compose"><div class="spread"><strong>Draw your melody</strong><button type="button" class="link reset">Reset</button></div>
 <div class="tiny">Pick four stars in order. Higher stars play higher notes.</div>
 <div class="board"><div class="path"></div><div class="dots"></div></div>
 <div class="spread tiny"><span class="status" aria-live="polite"></span><button type="button" class="link" id="audition">${icon(Play, 14)} Hear it</button></div></div>
 <label for="wish">A wish for next Christmas (optional)</label><input id="wish" maxlength="160" placeholder="Open on ${date()}">
 <p class="tiny">Everyone in this room can open your memory after the challenge. Wishes unlock separately. Only share media you have permission to use.</p>
 <button class="primary btn full" id="send">${icon(LockKeyhole)} Seal my memory</button></form>`)
  const stars = drawEditor($('#compose'), defaultStars(room.tune), (n) => {
    wake()
    note(n)
  })
  $('#audition').onclick = () => {
    try {
      wake()
      stars().forEach((s, i) =>
        note([12, 7, 4, 0][Math.floor(s / 7)], 1, 0.085, i * 0.405),
      )
    } catch (e) {
      error(e)
    }
  }
  const preview = () => {
    $('#attachments').innerHTML =
      (activePhoto
        ? '<img class="preview" alt="Selected photo" src="' + activePhoto + '">'
        : '') +
      (activeAudio ? '<audio controls src="' + activeAudio + '"></audio>' : '')
    $('#photo').innerHTML =
      icon(Camera, 17) + (activePhoto ? 'Remove photo' : 'Photo')
    $('#record').innerHTML =
      icon(Mic, 17) + (activeAudio ? 'Remove voice' : 'Voice · 10s')
  }
  $('#photo').onclick = () => {
    if (activePhoto) {
      activePhoto = ''
      preview()
    } else $('#image').click()
  }
  $('#image').onchange = (e) =>
    run($('#send'), async () => {
      const file = e.target.files[0]
      if (!file) return
      const img = await createImageBitmap(file, {
          imageOrientation: 'from-image',
        }),
        c = document.createElement('canvas')
      const f = Math.min(1, 800 / Math.max(img.width, img.height))
      c.width = img.width * f
      c.height = img.height * f
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
      img.close()
      activePhoto = c.toDataURL('image/jpeg', 0.76)
      preview()
      e.target.value = ''
    })
  async function soundFile(blob) {
    if (!blob || blob.size > 620000 || !blob.size)
      throw Error('Use an audio clip under 620 KB.')
    const data = await new Promise((ok, fail) => {
      const reader = new FileReader()
      reader.onload = () => ok(reader.result)
      reader.onerror = fail
      reader.readAsDataURL(blob)
    })
    activeAudio =
      'data:' + blob.type.split(';')[0] + ';base64,' + data.split(',')[1]
    preview()
  }
  $('#clip').onchange = (e) =>
    run($('#send'), () => soundFile(e.target.files[0]))
  const btn = $('#record'),
    send = $('#send')
  btn.onclick = async () => {
    if (activeAudio) {
      activeAudio = ''
      preview()
      return
    }
    if (recorder?.state === 'recording') {
      recorder.stop()
      return
    }
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder)
      return $('#clip').click()
    let stream
    try {
      send.disabled = btn.disabled = true
      let expired = false
      const request = navigator.mediaDevices.getUserMedia({ audio: true })
      request.then(
        (s) => {
          if (expired) s.getTracks().forEach((t) => t.stop())
        },
        () => {},
      )
      stream = await Promise.race([
        request,
        new Promise((_, reject) =>
          setTimeout(() => {
            expired = true
            reject(Error('Timed out'))
          }, 12000),
        ),
      ])
      if (!dialog.open || !btn.isConnected) {
        stream.getTracks().forEach((t) => t.stop())
        return
      }
      const rec = (recorder = new MediaRecorder(stream, {
          audioBitsPerSecond: 64000,
        })),
        chunks = []
      rec.ondataavailable = (e) => chunks.push(e.data)
      rec.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop())
        if (!btn.isConnected || !dialog.open) return
        try {
          await soundFile(new Blob(chunks, { type: rec.mimeType }))
        } catch (e) {
          error(e)
        } finally {
          send.disabled = false
          preview()
        }
      }
      rec.start()
      btn.textContent = '● Stop recording'
      setTimeout(() => {
        if (rec.state === 'recording') rec.stop()
      }, 10000)
    } catch {
      stream?.getTracks().forEach((t) => t.stop())
      send.disabled = false
      error(
        Error('Microphone unavailable. You can still seal a note or photo.'),
      )
    } finally {
      btn.disabled = false
    }
  }
  $('form').onsubmit = (e) => {
    e.preventDefault()
    wake()
    run(send, async () => {
      const result = await api('seal', {
        text: $('#text').value,
        wish: $('#wish').value.trim(),
        stars: stars(),
        photo: activePhoto,
        audio: activeAudio,
      })
      dialog.close()
      render(result)
    })
  }
}
function game() {
  const tune = room.tune,
    keys = [Bell, Snowflake, TreePine, Star],
    names = ['Bell', 'Snow', 'Tree', 'Star'],
    tones = [0, 4, 7, 12],
    id = gameId
  const el = $('#game')
  el.innerHTML = `<p id="instruction" aria-live="polite">${room.partner === room.me ? 'Echo your melody.' : '<strong>' + escape(room.players[room.partner].name) + '</strong> drew these four notes for you.'} Watch the lights and repeat them in order.</p><div class="bells">${keys.map((k, i) => `<button aria-label="${names[i]}" style="--c:${['#b93742', '#2565a0', '#117567', '#b57721'][i]}" disabled>${icon(k, 26)}<span>${i + 1} · ${names[i]}</span></button>`).join('')}</div><div class="spread"><button id="listen" class="link">${icon(Play, 16)} Play the melody</button><span class="tiny" id="notes">0 / 4</span></div>
  <div class="assist"><button id="guide" aria-pressed="false">Guided mode</button><output id="beats" aria-live="polite"></output></div>`
  const pads = [...el.querySelectorAll('.bells button')],
    listen = $('#listen'),
    msg = $('#instruction')
  let entry = [],
    guided = false
  const guide = $('#guide'),
    beats = $('#beats')
  guide.onclick = () => {
    guided = !guided
    guide.setAttribute('aria-pressed', String(guided))
    guide.textContent = guided ? '✓ Guided mode' : 'Guided mode'
    beats.textContent = guided ? 'Slower playback with hints' : ''
  }
  function hit(i) {
    note(tones[i])
    pads[i].classList.remove('active')
    void pads[i].offsetWidth
    pads[i].classList.add('active')
    setTimeout(() => pads[i].classList.remove('active'), 350)
  }
  listen.onclick = async () => {
    wake()
    entry = []
    guide.disabled = true
    beats.textContent = ''
    listen.disabled = true
    pads.forEach((p) => (p.disabled = true))
    msg.textContent = 'Watch the lights…'
    $('#notes').textContent = '0 / 4'
    for (const n of tune) {
      if (id !== gameId) return
      hit(n)
      if (guided)
        beats.textContent +=
          (beats.textContent ? ' · ' : '') + (n + 1) + ' ' + names[n]
      await new Promise((r) => setTimeout(r, guided ? 1100 : 650))
    }
    if (id !== gameId) return
    guide.disabled = false
    msg.textContent = 'Your turn! Tap the lights or press keys 1–4.'
    pads.forEach((p) => (p.disabled = false))
    listen.disabled = false
    listen.textContent = '↻ Play again'
  }
  pads.forEach(
    (b, i) =>
      (b.onclick = async () => {
        hit(i)
        entry.push(i)
        $('#notes').textContent = entry.length + ' / 4'
        if (entry.length !== 4) return
        pads.forEach((p) => (p.disabled = true))
        listen.disabled = true
        try {
          render(await api('light', { tune: entry }))
        } catch (e) {
          const miss = entry.findIndex((n, i) => n !== tune[i])
          msg.textContent =
            miss >= 0
              ? 'Try again from the start. Note ' +
                (miss + 1) +
                ' was ' +
                names[tune[miss]] +
                '.'
              : e.message
          listen.disabled = false
        }
      }),
  )
}
document.addEventListener('keydown', (e) => {
  if (
    e.metaKey ||
    e.ctrlKey ||
    e.altKey ||
    e.repeat ||
    document.querySelector('dialog[open]') ||
    !/^[1-4]$/.test(e.key)
  )
    return
  const target = document.querySelectorAll('.bells button')[Number(e.key) - 1]
  if (target && !target.disabled) {
    e.preventDefault()
    target.click()
  }
})
function memory(i) {
  const r = room
  if (!r || r.access !== 'allow') return
  const p = r.players[i]
  stopSong()
  wake()
  p.tune.forEach((n, j) => note([0, 4, 7, 12][n], 1.3, 0.065, j * 0.34))
  modal(`<div class="eyebrow">Memory ${i + 1} of ${r.count}</div><h3>${escape(p.name)}</h3>${p.photo ? '<img alt="Shared memory" class="preview" src="' + p.photo + '">' : ''}<p class="mem">${escape(p.text)}</p>${p.audio ? '<audio controls src="' + p.audio + '"></audio>' : ''}
 ${p.hasWish ? '<p class="tiny">' + (p.wish ? 'Wish · ' + escape(p.wish) : icon(LockKeyhole, 14) + ' Wish sealed until ' + date()) + '</p>' : ''}<button class="link" id="next">Next memory ${icon(ArrowRight, 16)}</button>`)
  $('#next').onclick = () => memory((i + 1) % r.count)
}
async function postcard() {
  const board = document.createElement('canvas')
  board.width = 1080
  board.height = 1500
  const c = board.getContext('2d')
  const glow = c.createRadialGradient(580, 455, 10, 580, 525, 990)
  glow.addColorStop(0, '#22657a')
  glow.addColorStop(0.7, '#0a223d')
  glow.addColorStop(1, '#060f22')
  c.fillStyle = glow
  c.fillRect(0, 0, 1080, 1500)
  c.strokeStyle = '#ffdb9477'
  c.lineWidth = 2
  c.strokeRect(32, 32, 1016, 1436)
  for (let i = 0; i < 280; i++) {
    c.fillStyle = i % 5 === 0 ? '#ffdd99' : '#ffffff88'
    c.beginPath()
    c.arc(
      45 + ((i * 477.73) % 980),
      46 + ((i * i * 51.19) % 1040),
      (i % 3) + 0.4,
      0,
      Math.PI * 2,
    )
    c.fill()
  }
  c.drawImage(globe.image(), 90, 122, 900, 900)
  c.textAlign = 'center'
  c.fillStyle = '#ffdc97'
  c.font = 'bold 26px sans-serif'
  c.fillText('✦    THE MISSING PIECE    ✦', 540, 108)
  c.font = 'italic 62px Georgia'
  c.fillText(room.title, 540, 1120, 920)
  paintScore(c, room.players, 1195, 1080)
  c.font = 'italic 28px Georgia'
  c.fillStyle = '#f9ecd8'
  c.fillText('A little piece of each of us, under one sky.', 540, 1415)
  const a = document.createElement('a')
  a.href = board.toDataURL()
  a.download = 'our-christmas.png'
  a.click()
}
home()
if (location.hash.length === 8) load(location.hash.slice(1).toUpperCase())
addEventListener('hashchange', () => location.reload())
