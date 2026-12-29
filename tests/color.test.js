const test = require('node:test');
const assert = require('node:assert');
const { load } = require('./harness');

const { hookedHex, hookedColor, hookedCrop } = load(['color.js'], ['hookedHex', 'hookedColor', 'hookedCrop']);
const pixels = (n, [r, g, b]) => Uint8ClampedArray.from({ length: n * 4 }, (_, i) => [r, g, b, 255][i % 4]);

test('hex formats rgb', () => {
  assert.strictEqual(hookedHex(255, 0, 15.6), '#ff0010');
});

test('picks the dominant colour', () => {
  const data = new Uint8ClampedArray([...pixels(50, [200, 30, 30]), ...pixels(10, [30, 30, 200])]);
  assert.strictEqual(hookedColor(data), '#c81e1e');
});

test('falls back to the average for dark images', () => {
  assert.strictEqual(hookedColor(pixels(20, [5, 5, 5])), '#050505');
});

test('crops the centre square of a 16:9 frame', () => {
  assert.deepStrictEqual(Array.from(hookedCrop(1280, 720)), [280, 0, 720]);
  assert.deepStrictEqual(Array.from(hookedCrop(480, 360)), [105, 45, 270]);
});
