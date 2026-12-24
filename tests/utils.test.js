const test = require('node:test');
const assert = require('node:assert');
const { load } = require('./harness');

const { parseTitle } = load(['src/config.js', 'src/utils.js'], ['parseTitle']);

test('splits "Artist - Title"', () => {
  assert.deepStrictEqual({ ...parseTitle('Burna Boy - Last Last', 'BurnaBoyVEVO') }, { title: 'Last Last', artist: 'Burna Boy' });
});

test('drops official video tags', () => {
  assert.strictEqual(parseTitle('Tems - Free Mind (Official Video)', 'Tems').title, 'Free Mind');
  assert.strictEqual(parseTitle('Adele - Hello [Official Music Video]', 'AdeleVEVO').title, 'Hello');
  assert.strictEqual(parseTitle('Song Name (Lyrics)', 'Some Channel').title, 'Song Name');
});

test('uses the channel when there is no dash', () => {
  assert.deepStrictEqual({ ...parseTitle('Calm Down', 'Rema - Topic') }, { title: 'Calm Down', artist: 'Rema' });
});

test('swaps "Title - Artist" when the artist is the channel', () => {
  assert.deepStrictEqual({ ...parseTitle('LOCATION 58 - BURUKLYN BOYZ', 'BURUKLYN BOYZ') }, { title: 'LOCATION 58', artist: 'BURUKLYN BOYZ' });
});

test('reads "Title by Artist"', () => {
  assert.deepStrictEqual({ ...parseTitle('Wamlambez by Sailors 254', 'Sailors 254 Official') }, { title: 'Wamlambez', artist: 'Sailors 254' });
});

test('drops text after a pipe', () => {
  assert.strictEqual(parseTitle('Artist - Song | Live at Home', 'Artist').title, 'Song');
});

test('falls back to the raw values', () => {
  assert.deepStrictEqual({ ...parseTitle('', '') }, { title: '', artist: '' });
});
