// Colour helpers shared by background.js and the lite build
const hookedHex = (r, g, b) => '#' + [r, g, b].map(v => Math.round(v).toString(16).padStart(2, '0')).join('');

// Dominant, preferably saturated, colour from RGBA pixels
function hookedColor(data) {
  const buckets = new Map();
  let ar = 0, ag = 0, ab = 0, n = 0;
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i], g = data[i + 1], b = data[i + 2];
    ar += r; ag += g; ab += b; n++;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    const light = (max + min) / 510;
    if (light < 0.1 || light > 0.92) continue;
    const sat = max === min ? 0 : (max - min) / (255 - Math.abs(max + min - 255));
    const key = (r >> 5) << 6 | (g >> 5) << 3 | (b >> 5);
    const bucket = buckets.get(key) || { r: 0, g: 0, b: 0, n: 0, w: 0 };
    bucket.r += r; bucket.g += g; bucket.b += b; bucket.n++;
    bucket.w += 0.25 + sat; // favour saturated colours over greys
    buckets.set(key, bucket);
  }
  let best = null;
  for (const bucket of buckets.values()) if (!best || bucket.w > best.w) best = bucket;
  return best && best.n > 8 ? hookedHex(best.r / best.n, best.g / best.n, best.b / best.n) : hookedHex(ar / n, ag / n, ab / n);
}

// Centre square of a 16:9 frame: [x, y, side]
function hookedCrop(w, h) {
  const side = Math.min(h, Math.round(w * 9 / 16));
  return [Math.round((w - side) / 2), Math.round((h - side) / 2), side];
}
