// Run once inside a new take directory, after score.mjs.
import fs from 'node:fs'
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
    "',pad=1280:824:0:0:color=0x050d1c," +
    sub +
    '[out]',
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
    '-filter_complex',
    filters,
    '-map',
    '[out]',
    '-map',
    '3:a',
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
    'relay.mp4',
  ],
  { stdio: 'inherit' },
)
