const test = require('node:test');
const assert = require('node:assert');
const { load } = require('./harness');

const { parseLRC } = load(['src/config.js', 'src/utils.js', 'src/lyrics.js'], ['parseLRC']);
// Copy out of the sandbox so deepStrictEqual compares plain arrays
const plain = lines => Array.from(lines, l => ({ t: Math.round(l.t * 100) / 100, text: l.text }));

test('parses timestamps', () => {
  assert.deepStrictEqual(plain(parseLRC('[00:01.50]one\n[01:02.34]two')), [{ t: 1.5, text: 'one' }, { t: 62.34, text: 'two' }]);
});

test('sorts lines and expands repeated stamps', () => {
  assert.deepStrictEqual(plain(parseLRC("[00:10.00][00:02.00]chorus\n[00:05.00]verse")).map(l => l.t), [2, 5, 10]);
});

test('applies the offset tag', () => {
  assert.strictEqual(plain(parseLRC('[offset:+500]\n[00:02.00]line'))[0].t, 1.5);
});

test('drops word timings and skips text without stamps', () => {
  assert.deepStrictEqual(plain(parseLRC('[ar:Someone]\nno stamp\n[00:01.00]<00:01.00>hi <00:01.50>there')), [{ t: 1, text: 'hi there' }]);
});

test('keeps empty lines as gaps', () => {
  assert.strictEqual(parseLRC('[00:03.00]')[0].text, '');
});
