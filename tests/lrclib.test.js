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

// Fake LRCLIB: routes "/get" and "/search" to fixed answers
const fake = ({ get = {}, search = [] }) => async path => {
  if (path.startsWith('/get')) {
    const q = new URLSearchParams(path.split('?')[1]);
    return get[`${q.get('artist_name')}|${q.get('track_name')}`] || null;
  }
  return search;
};
const entry = (o = {}) => ({ id: 1, trackName: 'Song', artistName: 'Artist', duration: 200, syncedLyrics: '[00:01.00]hi', plainLyrics: 'hi', ...o });

test('returns an exact match', async () => {
  const r = await L.hookedLyrics({ artist: 'Artist', title: 'Song', duration: 200 }, fake({ get: { 'Artist|Song': entry() } }));
  assert.strictEqual(r.synced, '[00:01.00]hi');
  assert.strictEqual(r.loose, false);
});

test('falls back to search results by the same artist', async () => {
  const r = await L.hookedLyrics({ artist: 'Artist', title: 'Song', duration: 201 }, fake({ search: [entry({ id: 7, artistName: 'Someone Else' }), entry({ id: 8 })] }));
  assert.strictEqual(r.id, 8);
});

test('marks a long music video as loose timing', async () => {
  const r = await L.hookedLyrics({ artist: 'Artist', title: 'Song', duration: 260 }, fake({ search: [entry()] }));
  assert.strictEqual(r.loose, true);
});

test('returns null when nothing matches', async () => {
  assert.strictEqual(await L.hookedLyrics({ artist: 'A', title: 'B', duration: 100 }, fake({})), null);
});

test('reports a busy server', async () => {
  const r = await L.hookedLyrics({ artist: 'A', title: 'B' }, async () => { throw Object.assign(new Error('x'), { status: 429 }); });
  assert.strictEqual(r.error, 'busy');
});
