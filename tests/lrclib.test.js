const test = require('node:test');
const assert = require('node:assert');
const { load } = require('./harness');

const L = load(['lrclib.js'], ['hookedNorm', 'hookedNoFeat', 'hookedNoTags', 'hookedLyricsArtist', 'hookedChannel', 'hookedFeatNames', 'hookedSameTrack', 'hookedLyrics']);

test('normalises names', () => {
  assert.strictEqual(L.hookedNorm('Beyoncé — Halo!'), 'beyonce halo');
});

test('strips featured artists and tags', () => {
  assert.strictEqual(L.hookedNoFeat('Essence (feat. Tems)'), 'Essence');
  assert.strictEqual(L.hookedNoFeat('Peru ft. Ed Sheeran'), 'Peru');
  assert.strictEqual(L.hookedNoTags('Song (Remix) [Uploader]'), 'Song');
});

test('picks the main artist', () => {
  assert.strictEqual(L.hookedLyricsArtist('Wizkid, Tems & Justin Bieber'), 'Wizkid');
  assert.strictEqual(L.hookedLyricsArtist('Fireboy DML x Ed Sheeran'), 'Fireboy DML');
});

test('cleans channel names', () => {
  assert.strictEqual(L.hookedChannel('Rema - Topic'), 'Rema');
  assert.strictEqual(L.hookedChannel('AdeleVEVO'), 'Adele');
});

test('reads featured names', () => {
  assert.deepStrictEqual(Array.from(L.hookedFeatNames('Song (feat. A, B & C)')), ['A', 'B', 'C']);
});

test('matches the same track loosely', () => {
  assert.ok(L.hookedSameTrack('Essence (feat. Tems)', 'Essence', ['Wizkid']));
  assert.ok(L.hookedSameTrack('LOCATION 58 - BURUKLYN BOYZ', 'Location 58', ['BURUKLYN BOYZ']));
  assert.ok(!L.hookedSameTrack('Love', 'Love Nwantiti', ['CKay']));
});
