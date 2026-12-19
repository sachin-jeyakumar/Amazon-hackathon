// Run once inside a new take directory, after score.mjs.
import fs from 'node:fs'
import { lead, bar, rate } from '../src/song.js'
import { execFileSync } from 'node:child_process'
const take = JSON.parse(fs.readFileSync('take.json'))
const [start, end, meera, split, finish] = take.scenes.map((t) =>
  (t / 1000).toFixed(3),
)
const between = (a, b) => 'between(t,' + a + ',' + b + ')'
const label = (s, x, y, size, c = '0xffdc97') =>
  "drawtext=font='Arial':text='" +
  s +
  "':fontsize=" +
  size +
  ':fontcolor=' +
  c +
  ':x=' +
  x +
  '-text_w/2:y=' +
  y
const pair = [
  'scale=628:354,pad=1280:720:8:180:color=0x07172b',
  label('T H E   M I S S I N G   P I E C E', 640, 44, 17),
  label('Sachin', 322, 110, 34, 'white'),
  label('Meera', 958, 110, 34, 'white'),
  label('Two browser sessions    /    One shared globe', 640, 600, 24, 'white'),
  label('Automated players on a local server', 640, 641, 18),
].join(',')
const traceTime =
  take.log.find(([t, text]) => text.startsWith('Low, high'))[0] + 900
const still = take.frames.find(([t]) => t >= traceTime)[1]
const sub =
  "subtitles=sub.srt:force_style='Fontname=Arial,Fontsize=9,PrimaryColour=&H00DBF4FF,MarginV=13,Outline=0,Shadow=0,Bold=1'"
// Use the actual browser downloads, independent of the staged background score.
// Keep their timing self-contained so earlier cuts need no new recording.
const output = process.argv[2] || 'relay.mp4'
const theme = fs.readFileSync('download.wav')
if (!theme.equals(fs.readFileSync('theme.wav')))
  throw Error(
    'The downloaded song does not match the two constellations in this take.',
  )
const duration = take.duration / 1000
const songStart = duration - (theme.length - 44) / 2 / rate - 0.25
const cardStart = take.log.at(-2)[0] / 1000 + 0.24
if (songStart < cardStart)
  throw Error('Allow the full song to play over the postcard.')
const when = (filter, a = cardStart, b = duration) =>
  filter + ":enable='" + between(a, b) + "'"
const finale = [
  when('drawbox=x=0:y=0:w=1280:h=720:color=0x07172b:t=fill'),
  when(label('T H E    M I S S I N G    P I E C E', 880, 108, 18)),
  when(
    label('Our Christmas song', 880, 170, 53, '0xfff8eb').replace(
      "font='Arial'",
      "font='Georgia'",
    ),
  ),
  when(label('Two constellations in one music box', 880, 248, 23, '0xc6deed')),
  when('drawbox=x=620:y=310:w=520:h=1:color=0x476078:t=fill'),
  when('drawbox=x=620:y=563:w=520:h=1:color=0x476078:t=fill'),
  when(label('Room 404     /     Christmas 2026', 880, 610, 21, '0xc6deed')),
]
take.players.forEach(({ tune }, i) => {
  const y = 383 + i * 106,
    color = ['0xffdc97', '0x94efff'][i]
  finale.push(when(label(['Sachin', 'Meera'][i], 682, y - 13, 27, color)))
  tune.forEach((n, j) => {
    const x = 812 + j * 94,
      t = songStart + lead + i * bar + (j * bar) / 4
    const box =
      'drawbox=x=' + (x - 35) + ':y=' + (y - 33) + ':w=70:h=66:t=fill:color='
    finale.push(
      when(box + '0x14304c'),
      when(box + color, t, t + 0.38),
      when(label(String(n + 1), x, y - 16, 32, 'white')),
      when(label(String(n + 1), x, y - 16, 32, '0x07172b'), t, t + 0.38),
    )
  })
})
const filters = [
  '[0:v]split=2[main][a]',
  '[a]' + pair + '[back]',
  '[1:v]scale=628:354[b]',
  '[back][b]overlay=x=644:y=180[pair]',
  "[main][pair]overlay=enable='" + between(split, finish) + "'[dual]",
  '[2:v]crop=336:180:662:296,scale=276:148,pad=300:216:12:47:color=0x07172b,' +
    label('Sachin drew   1  4  2  3', 150, 13, 18) +
    '[drawing]',
  "[dual][drawing]overlay=958:474:enable='" +
    between(meera, split) +
    "'[relay]",
  '[relay]' +
    label('MEERA', 640, 34, 15) +
    ":enable='" +
    between(start, end) +
    '+' +
    between(meera, split) +
    "'," +
    finale.join(',') +
    '[closing]',
  '[4:v]scale=486:676:flags=lanczos[card]',
  "[closing][card]overlay=72:22:enable='" +
    between(cardStart, duration) +
    "',pad=1280:824:0:0:color=0x050d1c," +
    sub +
    '[out]',
  '[3:a]afade=t=out:st=' + (songStart - 0.5) + ':d=0.48[bed]',
  '[5:a]adelay=' + Math.round(songStart * rate) + 'S[keepsake]',
  '[bed][keepsake]amix=inputs=2:duration=first:normalize=0[sound]',
].join(';')
execFileSync(
  'ffmpeg',
  [
    '-loglevel',
    'error',
    '-framerate',
    '24',
    '-i',
    'f%d.jpg',
    '-framerate',
    '24',
    '-i',
    'g%d.jpg',
    '-i',
    still,
    '-f',
    'f32le',
    '-ar',
    '44100',
    '-ac',
    '1',
    '-i',
    'song.f32',
    '-i',
    'postcard.png',
    '-i',
    'download.wav',
    '-filter_complex',
    filters,
    '-map',
    '[out]',
    '[3:a]afade=t=out:st=' + (songStart - 0.5) + ':d=0.48[bed]',
    '[5:a]adelay=' + Math.round(songStart * rate) + 'S[keepsake]',
    '[bed][keepsake]amix=inputs=2:duration=first:normalize=0[sound]',
    '-map',
    '[sound]',
    '-c:v',
    'libx264',
    '-crf',
    '18',
    '-preset',
    'veryfast',
    '-pix_fmt',
    'yuv420p',
    '-c:a',
    'aac',
    '-b:a',
    '160k',
    '-movflags',
    '+faststart',
    '-shortest',
    output,
  ],
  { stdio: 'inherit' },
)
