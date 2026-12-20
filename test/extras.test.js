import { test } from 'node:test'
import assert from 'node:assert/strict'
import { reminder } from '../src/keepsakes.js'
import { arrange, timing, rate, wav } from '../src/song.js'
test('both arrangements use the selected timing and produce distinct exports', async () => {
  const players = [{ tune: [0, 3, 1, 2] }, { tune: [3, 1, 2, 0] }]
  const songs = ['box', 'bells'].map((key) => {
    const { lead, bar } = timing(key)
    const samples = arrange(players, key)
    assert.equal(
      samples.length,
      Math.ceil((lead + bar * players.length + 3) * rate),
    )
    assert.ok(samples.every((v) => Math.abs(v) <= 1))
    return wav(samples)
  })
  assert.ok(songs[1].size < songs[0].size)
})
test('calendar reminder is a Christmas all-day event with no invite links', () => {
  const ics = reminder(Date.UTC(2027, 11, 25))
  assert.match(ics, /DTSTART;VALUE=DATE:20271225\r\nDTEND;VALUE=DATE:20271226/)
  assert.doesNotMatch(ics, /https?:|Bearer|localhost/)
})
