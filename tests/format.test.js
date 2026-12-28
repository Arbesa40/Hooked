const test = require('node:test');
const assert = require('node:assert');
const { load } = require('./harness');

const { fmt, pad, esc } = load(['src/config.js', 'src/utils.js'], ['fmt', 'pad', 'esc']);

test('fmt formats minutes and hours', () => {
  assert.strictEqual(fmt(0), '00:00');
  assert.strictEqual(fmt(65.9), '01:05');
  assert.strictEqual(fmt(3725), '1:02:05');
});

test('fmt treats bad input as zero', () => {
  assert.strictEqual(fmt(NaN), '00:00');
  assert.strictEqual(fmt(-4), '00:00');
  assert.strictEqual(fmt(Infinity), '00:00');
});

test('pad adds a leading zero to short durations', () => {
  assert.strictEqual(pad('3:45'), '03:45');
  assert.strictEqual(pad('12:01'), '12:01');
  assert.strictEqual(pad(undefined), '');
});

test('esc escapes html', () => {
  assert.strictEqual(esc('<a href="x">it\'s</a>'), '&lt;a href=&quot;x&quot;&gt;it&#39;s&lt;/a&gt;');
  assert.strictEqual(esc(null), '');
});
