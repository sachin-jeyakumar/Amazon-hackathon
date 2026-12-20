import { execFileSync, spawnSync } from 'node:child_process'
import { mkdirSync, rmSync, statSync } from 'node:fs'

const movie = process.argv[2] || 'The Missing Piece - Demo.mp4'
const sheet = '.build/demo-cedar.jpg'
mkdirSync('.build', { recursive: true })
rmSync(sheet, { force: true })

const { format, streams } = JSON.parse(
  execFileSync('ffprobe', [
    '-v',
    'error',
    '-show_entries',
    'format=duration:stream=codec_type',
    '-of',
    'json',
    movie,
  ]),
)
const seconds = Number(format.duration)
if (!(seconds > 0 && seconds < 180))
  throw Error('The demo must be shorter than three minutes.')
for (const type of ['video', 'audio'])
  if (!streams.some((s) => s.codec_type === type))
    throw Error('Missing ' + type + ' stream.')

// Midpoints of the two access panels in the current Room 404 cut.
// Check these against the captions whenever the recording changes.
const times = [20, 78]
const inputs = times.flatMap((t) => ['-ss', String(t), '-i', movie])
const result = spawnSync(
  'ffmpeg',
  [
    '-nostdin',
    '-hide_banner',
    '-xerror',
    ...inputs,
    '-i',
    movie,
    '-filter_complex',
    '[0:v][1:v]hstack=shortest=1,scale=1600:-2[panels]',
    '-map',
    '[panels]',
    '-frames:v',
    '1',
    '-q:v',
    '2',
    '-update',
    '1',
    sheet,
    '-map',
    '2:a:0',
    '-af',
    'volumedetect',
    '-f',
    'null',
    '-',
  ],
  { encoding: 'utf8' },
)
if (result.error) throw result.error
if (result.status !== 0) throw Error(result.stderr)
const peak = Number(result.stderr.match(/max_volume: ([-\d.]+) dB/)?.[1])
// volumedetect reports digital silence as -91 dB for 16-bit samples.
if (!(peak > -90)) throw Error('Missing or effectively silent soundtrack.')
if (!statSync(sheet, { throwIfNoEntry: false })?.size)
  throw Error('Missing evidence frames. Check the timestamps for this cut.')
console.log(`Duration ${seconds}s, audio peak ${peak} dBFS.`)
console.log(`Manually inspect ${sheet} at ${times.join('s and ')}s.`)
console.log(
  'Memories should change from DENY to ALLOW. Wishes should remain DENY.',
)
