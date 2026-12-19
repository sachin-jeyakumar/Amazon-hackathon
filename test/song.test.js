import { test } from 'node:test'
import assert from 'node:assert/strict'
import { arrange, wav, rate } from '../src/song.js'
test('even six identical melodies produce a valid single-channel WAV without clipping', async () => {
  const samples = arrange(
    Array.from({ length: 6 }, () => ({ tune: [3, 3, 3, 3] })),
  )
  assert.ok(samples.every((n) => Math.abs(n) < 1))
  assert.ok(samples.some((n) => Math.abs(n) > 0.1))
  const bytes = Buffer.from(await wav(samples).arrayBuffer())
  assert.equal(bytes.toString('utf8', 0, 4), 'RIFF')
  assert.equal(bytes.readUInt32LE(24), rate)
  assert.equal(bytes.length, 44 + samples.length * 2)
})
