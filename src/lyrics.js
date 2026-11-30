// hooked: lyrics panel, synced lyrics from LRCLIB
'use strict';

// state: idle | loading | synced | plain | instrumental | none | live | error
const LY = { id: null, state: 'idle', lines: null, active: -1, offset: 0, loose: false, seq: 0, raf: 0, userScroll: 0, error: '' };
// Bump LYRICS_VER when matching improves, so cached results are looked up again
const LYRICS_KEEP = 80, LYRICS_MISS_TTL = 3 * 864e5, LYRICS_VER = 4;
let lyricsCache = null, lyricsSaveTimer;

const lyricsOpen = () => S.enabled && !S.peek && S.panelOpen && S.panel === 'lyrics';

// "[01:02.34]line" → [{ t: 62.34, text: 'line' }], honouring [offset:±ms]
function parseLRC(lrc) {
  const lines = [];
  let offset = 0;
  for (const raw of String(lrc).split(/\r?\n/)) {
    const off = raw.match(/^\s*\[offset:\s*([+-]?\d+)\s*\]/i);
    if (off) { offset = +off[1] / 1000; continue; }
    const stamps = [...raw.matchAll(/\[(\d+):(\d+(?:[.:]\d+)?)\]/g)];
    if (!stamps.length) continue;
    const text = raw.replace(/\[\d+:\d+(?:[.:]\d+)?\]/g, '').replace(/<\d+:\d+(?:\.\d+)?>/g, '').trim();
    for (const s of stamps) lines.push({ t: Math.max(0, +s[1] * 60 + parseFloat(s[2].replace(':', '.')) - offset), text });
  }
  return lines.sort((a, b) => a.t - b.t);
}

async function getLyricsCache() {
  if (!lyricsCache) {
    try { lyricsCache = (await ENV.get({ lyricsCache: {} }, 'local')).lyricsCache || {}; } catch { lyricsCache = {}; }
  }
  return lyricsCache;
}

function saveLyricsCache() {
  clearTimeout(lyricsSaveTimer);
  lyricsSaveTimer = setTimeout(() => {
    const keep = Object.entries(lyricsCache).sort((a, b) => b[1].at - a[1].at).slice(0, LYRICS_KEEP);
    lyricsCache = Object.fromEntries(keep);
    try { ENV.set({ lyricsCache }, 'local'); } catch {}
  }, 500);
}

// Loads lyrics for the current track when the panel is showing
async function loadLyrics(force = false) {
  const t = S.track;
  if (!t) { LY.id = null; LY.lines = null; return renderLyrics('idle'); }
  if (!force && LY.id === t.videoId && LY.state !== 'error') {
    if (LY.lines) { syncLyrics(true); lyricsLoop(); }
    return;
  }
  const id = t.videoId, seq = ++LY.seq;
  Object.assign(LY, { id, lines: null, active: -1, offset: 0, loose: false });
  if (t.isLive) return renderLyrics('live');
  renderLyrics('loading');

  const cache = await getLyricsCache();
  let hit = cache[id];
  if (force || !hit || hit.v !== LYRICS_VER || (!hit.r && Date.now() - hit.at > LYRICS_MISS_TTL)) {
    let res;
    const duration = t.lengthSeconds || (isFinite(video()?.duration) ? video().duration : 0);
    try { res = await ENV.lyrics({ artist: t.artist, title: t.title, rawTitle: t.rawTitle, channel: t.channel, duration }); } catch { res = { error: 'offline' }; }
    if (seq !== LY.seq) return;
    if (res?.error) { LY.error = res.error; return renderLyrics('error'); }
    hit = cache[id] = { at: Date.now(), v: LYRICS_VER, r: res || null, off: hit?.off || 0 };
    saveLyricsCache();
  }
  if (seq !== LY.seq) return;
  const r = hit.r;
  LY.offset = hit.off || 0;
  LY.loose = !!r?.loose;
  if (!r) return renderLyrics('none');
  if (r.synced) {
    LY.lines = parseLRC(r.synced);
    if (LY.lines.length) { renderLyrics('synced', r); syncLyrics(true); return lyricsLoop(); }
  }
  if (r.plain) return renderLyrics('plain', r);
  renderLyrics(r.instrumental ? 'instrumental' : 'none');
}

const lyricsCredit = () => 'Lyrics from <a href="https://lrclib.net" target="_blank" rel="noopener noreferrer">LRCLIB</a>';
const lyricsMsg = (title, text, extra = '') => `<div class="lyrics-empty">${IC.lyrics}<h3>${title}</h3><p>${text}</p>${extra}</div>`;
const fmtOffset = o => (o > 0 ? '+' : o < 0 ? '−' : '') + Math.abs(o).toFixed(1) + 's';

function renderLyrics(state, r) {
  LY.state = state;
  const body = $('.pb-lyrics');
  if (!body) return;
  const t = S.track;
  const note = n => n ? `<p class="ly-note">${n}</p>` : '';
  const guess = note(r?.guess && `Best match on LRCLIB: “${esc(r.track)}” by ${esc(r.artist)}.`);
  const timing = note(LY.loose && 'This video is a different length from the version LRCLIB has, so the timing may be off. Nudge it with − and + below.');
  const views = {
    idle: () => lyricsMsg('No track playing', 'Play something and its lyrics show up here.'),
    loading: () => `<div class="ly-loading">${skeleton()}</div>`,
    live: () => lyricsMsg('Live stream', 'Lyrics aren’t available for live streams.'),
    instrumental: () => lyricsMsg('Instrumental', 'No lyrics here, just the music.'),
    none: () => lyricsMsg('No lyrics found', `LRCLIB doesn’t have lyrics for “${esc(t?.title)}” yet.`,
      '<a class="pill" href="https://lrclib.net" target="_blank" rel="noopener noreferrer">Add them on LRCLIB</a>'),
    error: () => lyricsMsg('Couldn’t load lyrics', LY.error === 'busy' ? 'LRCLIB is busy right now. Try again in a minute.' : 'hooked couldn’t reach LRCLIB. Check your connection and try again.',
      '<button class="pill" data-act="lyrics-retry">Try again</button>'),
    plain: () => `<div class="ly ly-plain">
        ${guess}<p class="ly-note">These lyrics aren’t synced to the music.</p>
        ${r.plain.trim().split(/\n\s*\n/).map(s => `<p>${esc(s.trim())}</p>`).join('')}
      </div><div class="ly-foot"><span>${lyricsCredit(r)}</span></div>`,
    synced: () => `<div class="ly ly-synced">
        ${guess}${timing}
        ${LY.lines.map((l, i) => `<button class="ly-line${l.text ? '' : ' gap'}" data-lyt="${i}">${l.text ? esc(l.text) : '♪'}</button>`).join('')}
      </div>
      <div class="ly-foot"><span>${lyricsCredit(r)}</span>
        <span class="ly-off"><button data-act="ly-sooner" title="Show lyrics sooner" aria-label="Show lyrics sooner">−</button><span class="ly-off-v" title="Lyrics timing">${fmtOffset(LY.offset)}</span><button data-act="ly-later" title="Show lyrics later" aria-label="Show lyrics later">+</button></span>
      </div>`
  };
  body.innerHTML = html(views[state]());
  body.scrollTop = 0;
  app.dataset.lyrics = state;
}

// Index of the line being sung at time t
function lyricAt(t) {
  const L = LY.lines;
  let lo = 0, hi = L.length - 1, i = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (L[mid].t <= t) { i = mid; lo = mid + 1; } else hi = mid - 1;
  }
  return i;
}

function syncLyrics(force = false) {
  if (!LY.lines?.length || LY.state !== 'synced' || S.ad) return;
  const v = video();
  if (!v) return;
  // Light each line a moment early so it's on screen as it's sung
  const i = lyricAt(v.currentTime - LY.offset + 0.2);
  if (i === LY.active && !force) return;
  LY.active = i;
  const lines = $$('.ly-line');
  lines.forEach((el, n) => { el.classList.toggle('on', n === i); el.classList.toggle('past', n < i); });
  if (Date.now() - LY.userScroll < 3000) return;
  const body = $('.pb-lyrics'), el = lines[Math.max(i, 0)];
  if (!body || !el) return;
  const top = el.offsetTop - body.clientHeight * 0.38 + el.offsetHeight / 2;
  const smooth = !force && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  body.scrollTo({ top: Math.max(0, top), behavior: smooth ? 'smooth' : 'auto' });
}

function lyricsLoop() {
  cancelAnimationFrame(LY.raf);
  const tick = () => {
    if (!lyricsOpen() || LY.state !== 'synced') return;
    syncLyrics();
    LY.raf = requestAnimationFrame(tick);
  };
  LY.raf = requestAnimationFrame(tick);
}

function seekLyric(i) {
  const line = LY.lines?.[i], v = video();
  if (!line || !v || S.ad) return;
  v.currentTime = Math.max(0, line.t + LY.offset);
  LY.userScroll = 0;
  if (v.paused) togglePlay();
  syncLyrics(true);
}

function nudgeLyrics(by) {
  LY.offset = Math.round((LY.offset + by) * 10) / 10;
  const el = $('.ly-off-v');
  if (el) el.textContent = fmtOffset(LY.offset);
  if (lyricsCache?.[LY.id]) { lyricsCache[LY.id].off = LY.offset; saveLyricsCache(); }
  LY.userScroll = 0;
  syncLyrics(true);
}

function bindLyrics() {
  const body = $('.pb-lyrics');
  // Pause auto-scroll while the user scrolls the lyrics themselves
  ['wheel', 'touchmove'].forEach(ev => body.addEventListener(ev, () => { LY.userScroll = Date.now(); }, { passive: true }));
  body.addEventListener('pointerdown', e => { if (e.target === body) LY.userScroll = Date.now(); });
}
