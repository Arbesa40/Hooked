// hooked: rendering and views
'use strict';

const EQ = '<span class="eq"><i></i><i></i><i></i></span>';
const skeleton = () => `<div class="skel">${'<i></i>'.repeat(6)}</div>`;
const empty = (msg, extra = '') => `<div class="empty"><b>${esc(msg)}</b>${extra}</div>`;

// Button inside a row: add to queue, remove from queue, or none
const ROW_ACTS = {
  add: `<span class="row-act" role="button" data-act="addq" title="Add to queue" aria-label="Add to queue">${IC.addQueue}${IC.check}</span>`,
  remove: `<span class="row-act" role="button" data-act="rmq" title="Remove from queue" aria-label="Remove from queue">${IC.close}</span>`,
  none: '<span></span>'
};

function rows(key, items, numbered = true, act = 'add') {
  S.lists[key] = items;
  if (!items.length) return empty('Nothing here yet.');
  return items.map((it, i) => {
    const p = parseTitle(it.title, it.channel);
    return `<button class="row" data-list="${key}" data-i="${i}" data-vid="${esc(it.videoId)}">
      ${numbered ? `<span class="row-n"><span class="num">${i + 1}</span>${EQ}</span>` : ''}
      <img class="row-art" loading="lazy" alt="" src="${thumb(esc(it.videoId))}">
      <span class="row-text"><span class="row-title">${esc(p.title)}</span><span class="row-artist">${esc(p.artist)}</span></span>
      ${ROW_ACTS[act]}
      <span class="row-dur">${esc(pad(it.duration))}</span>
    </button>`;
  }).join('');
}

function covers(key, items) {
  S.lists[key] = items;
  return items.map((it, i) => {
    const p = parseTitle(it.title, it.channel);
    return `<button class="cover" style="--rot:${ROT[i % ROT.length]}deg" data-list="${key}" data-i="${i}" data-vid="${esc(it.videoId)}">
      <img loading="lazy" alt="" src="${thumb(esc(it.videoId), 'hqdefault')}">
      <span class="cover-cap"><b>${esc(p.title)}</b><span>${esc(p.artist)}</span></span>
      <span class="cover-play">${IC.play}</span>
      <span class="cover-add" role="button" data-act="addq" title="Add to queue" aria-label="Add to queue">${IC.addQueue}${IC.check}</span>
    </button>`;
  }).join('');
}

function cards(key, items) {
  S.lists[key] = items;
  return items.map((it, i) => `<button class="card" data-list="${key}" data-i="${i}">
    <span class="card-img">${it.liked ? `<span class="liked-tile">${IC.heart}</span>` : `<img loading="lazy" alt="" src="${esc(it.thumb || '')}">`}<span class="card-play">${IC.play}</span></span>
    <b>${esc(it.title)}</b><small>${esc(it.count || it.channel || 'Playlist')}</small>
  </button>`).join('');
}

function markCurrent() {
  const id = S.track?.videoId;
  $$('[data-vid]').forEach(el => el.classList.toggle('cur', !!id && el.dataset.vid === id));
}

function renderTrack() {
  const t = S.track;
  $$('.js-title').forEach(e => { e.textContent = t ? t.title : 'Nothing playing'; });
  $$('.js-artist').forEach(e => { e.textContent = t ? t.artist : 'Pick a track from Home or Search'; });
  if (t) {
    $$('.js-art').forEach(img => { img.src = thumb(t.videoId, 'hqdefault'); });
    app.classList.add('hq');
  }
  app.classList.toggle('empty', !t);
  markCurrent();
}

function renderQueue() {
  const t = S.track;
  $('.q-now').innerHTML = html(t ? rows('qnow', [{ videoId: t.videoId, title: t.title, channel: t.channel, duration: fmt(t.lengthSeconds) }], false, 'none') : empty('Nothing playing'));
  // Your queue, then the playlist you'll go back to, or YouTube's suggestions
  const mine = S.upNext.length;
  $('.q-mine').hidden = !mine;
  $('.q-mine-n').textContent = mine ? `${mine} song${mine > 1 ? 's' : ''}` : '';
  $('.q-mine-list').innerHTML = html(mine ? rows('myq', S.upNext, false, 'remove') : '');
  const i = currentIndex();
  const upcoming = S.resume ? S.resume.items : S.inPlaylist && i >= 0 ? S.queue.slice(i + 1) : S.queue;
  $('.q-title').textContent = S.resume ? `Then back to: ${S.resume.title}` : S.inPlaylist ? `Next from: ${S.queueTitle}` : 'Up next';
  $('.q-list').innerHTML = html(rows('queue', upcoming, false));
  $$('[data-act="queue"]').forEach(b => { b.dataset.count = mine || ''; });
  $$('.js-src').forEach(e => { e.textContent = t && S.inPlaylist ? ` · ${S.queueTitle}` : ''; });
  markCurrent();
}

function renderToggles() {
  app.classList.toggle('shuffle', S.shuffle);
  app.dataset.repeat = S.repeat;
  app.classList.toggle('panel-open', S.panelOpen);
  app.dataset.panel = S.panel;
  if (lyricsOpen()) loadLyrics();
}

function renderVolume() {
  const v = S.muted ? 0 : S.volume;
  app.dataset.vol = v === 0 ? 'mute' : v < 50 ? 'low' : 'high';
  const el = $('.vol');
  el.value = v;
  el.style.setProperty('--p', v + '%');
}

// page.js reads this flag from site storage before YouTube loads
function renderAds() {
  app?.classList.toggle('ads-on', S.blockAds);
  try { localStorage.setItem('hooked:blockAds', S.blockAds ? '1' : '0'); } catch {}
}

function setBlockAds(on, announce = true) {
  if (S.blockAds === on) return;
  S.blockAds = on;
  renderAds();
  if (announce) toast(`Ad blocking ${on ? 'on' : 'off'}. Reload YouTube to apply.`, { label: 'Reload', fn: () => location.reload() });
}

function renderFab() {
  host?.classList.toggle('fab-on', S.showFab);
  app?.classList.toggle('fab-on', S.showFab);
}

function setColor(hex) {
  const n = parseInt(hex.slice(1), 16), r = n >> 16 & 255, g = n >> 8 & 255, b = n & 255;
  const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  app.style.setProperty('--np', hex);
  app.style.setProperty('--on', lum > 0.6 ? '#0b0b0b' : '#ffffff');
  app.style.setProperty('--on-muted', lum > 0.6 ? 'rgba(0,0,0,.62)' : 'rgba(255,255,255,.72)');
}

// views
// Home, Search and Library are top-level, like an app's bottom tabs: Back from Search or Library
// goes Home. Now playing and playlists open on top, so Back returns to where you were.
const TAB_ROOTS = ['home', 'search', 'library'];

function go(view, { back = false } = {}) {
  if (!back && view !== S.view) {
    S.viewHist = TAB_ROOTS.includes(view) ? (view === 'home' ? [] : ['home'])
      : [...S.viewHist.filter(v => v !== view && v !== S.view), S.view].slice(-20);
  }
  S.view = view;
  app.dataset.view = view;
  $$('[data-nav]').forEach(b => b.classList.toggle('on', b.dataset.nav === view));
  if (view === 'home') loadHome();
  if (view === 'library') loadLibrary();
  if (view === 'search') {
    if (!$('.search-body').innerHTML) doSearch('');
    if (!isMobile()) setTimeout(() => $('.search-input').focus(), 60);
  }
}

function renderTabs() {
  $$('.btab').forEach(b => b.classList.toggle('on', b.dataset.tab === S.homeTab || b.dataset.tab === S.libTab));
}

// Take turns from several lists, skipping repeats: [a1, b1, c1, a2, b2, …]
function interleave(lists, skip = new Set()) {
  const out = [], seen = new Set(skip);
  for (let i = 0; lists.some(l => i < l.length); i++) {
    for (const l of lists) {
      const it = l[i];
      if (it && !seen.has(it.videoId)) { seen.add(it.videoId); out.push(it); }
    }
  }
  return out;
}

// For you: radio mixes of what you've played lately, topped up with music from YouTube's feed
async function forYou() {
  const seeds = S.recent.slice(0, 3);
  const mixes = await Promise.all(seeds.map(s => call('watchNext', s.videoId, 'RD' + s.videoId)
    .then(d => (d.playlist || []).map(v => ({ ...v, fromMix: true })), () => [])));
  let feed = [];
  try { feed = (await call('browse', 'FEwhat_to_watch')).videos; } catch {}
  // Skip what you've just played so it feels fresh
  const items = interleave([...mixes, feed], new Set(seeds.map(s => s.videoId)));
  if (splitHome(items).keep.length >= 8) return items;
  try { return interleave([items, (await call('search', 'top music hits this week')).videos]); } catch { return items; }
}

async function podcasts() {
  let items = [];
  try { items = (await call('browse', 'FEpodcasts_destination')).videos; } catch {}
  if (splitHome(items, 'podcast').keep.length < 6) try { items = interleave([items, (await call('search', 'podcast full episode')).videos]); } catch {}
  return items;
}

async function getGenre(g) {
  if (S.cache[g]) return S.cache[g];
  let items = [];
  if (g === 'For you') items = await forYou();
  else if (g === 'Podcasts') items = await podcasts();
  else try { items = (await call('search', `${g} music`)).videos; } catch {}
  if (items.length) S.cache[g] = items;
  return items;
}

// Home shows music only (or podcasts on the Podcasts chip); the rest waits behind "Show hidden"
const homeKind = g => g === 'Podcasts' ? 'podcast' : 'music';
const homeItems = g => splitHome(S.cache[g] || [], homeKind(g));

let homeSeq = 0;
async function loadHome() {
  const seq = ++homeSeq;
  renderTabs();
  const body = $('.home-body'), chips = $('.chips');
  chips.hidden = S.homeTab !== 'foryou';
  if (S.homeTab === 'recent') {
    body.innerHTML = html(S.recent.length ? `<div class="tracks">${rows('recent', S.recent)}</div>` : empty('Play something and it shows up here.'));
    return markCurrent();
  }
  const renderChips = () => {
    chips.innerHTML = html(GENRES.map(g => `<button class="chip${g === S.genre ? ' on' : ''}" data-genre="${esc(g)}">${esc(g)}${S.cache[g] ? `<sup>${homeItems(g).keep.length}</sup>` : ''}</button>`).join(''));
  };
  renderChips();
  if (!S.cache[S.genre]) body.innerHTML = html(skeleton());
  await getGenre(S.genre);
  if (seq !== homeSeq) return;
  renderChips();
  const { keep, hidden } = homeItems(S.genre);
  const items = S.showHidden ? [...keep, ...hidden] : keep;
  const podcast = homeKind(S.genre) === 'podcast';
  const label = podcast ? 'Episodes' : 'Tracks';
  const more = hidden.length
    ? `<div class="home-hidden"><span>${S.showHidden ? `Showing ${hidden.length} ${podcast ? 'other' : 'non-music'} video${hidden.length > 1 ? 's' : ''} too` : `${hidden.length} ${podcast ? 'other' : 'non-music'} video${hidden.length > 1 ? 's' : ''} hidden`}</span><button class="pill" data-act="home-hidden">${S.showHidden ? 'Hide them' : 'Show'}</button></div>`
    : '';
  body.innerHTML = html(items.length
    ? `<div class="covers">${covers('home-c', items.slice(0, 8))}</div><h3 class="sec">${label}</h3><div class="tracks">${rows('home', items.slice(8).length ? items.slice(8) : items)}</div>${more}`
    : empty(hidden.length ? `Nothing ${podcast ? 'podcast-like' : 'musical'} here right now.` : "Couldn't load music right now.",
      `<button class="pill solid" data-genre="${esc(S.genre)}">Try again</button>${hidden.length ? ' <button class="pill" data-act="home-hidden">Show everything</button>' : ''}`));
  markCurrent();
}

let searchSeq = 0, searchTimer;
async function doSearch(q) {
  q = q.trim();
  const seq = ++searchSeq, body = $('.search-body');
  if (!q) {
    body.innerHTML = html(`<h3 class="sec">Genres</h3><div class="tiles">${TILES.map(([name, c, fg]) => `<button class="tile" style="--c:${c};--fg:${fg || '#fff'}" data-tile="${esc(name)}">${esc(name)}</button>`).join('')}</div>`);
    return;
  }
  body.innerHTML = html(skeleton());
  let r = { videos: [], playlists: [] };
  try { r = await call('search', q); } catch {}
  if (seq !== searchSeq) return;
  body.innerHTML = html((r.videos.length ? `<h3 class="sec">Songs</h3><div class="tracks">${rows('search', r.videos)}</div>` : empty(`No results for “${q}”`))
    + (r.playlists.length ? `<h3 class="sec">Playlists &amp; albums</h3><div class="grid">${cards('search-pl', r.playlists)}</div>` : ''));
  markCurrent();
}

// Queue tab search: results add to your queue instead of playing
let qSearchSeq = 0, qSearchTimer;
async function queueSearch(q) {
  q = q.trim();
  const seq = ++qSearchSeq, box = $('.q-results'), main = $('.q-main');
  $('.q-search').classList.toggle('has-text', !!$('.q-search-input').value);
  box.hidden = !q;
  main.hidden = !!q;
  if (!q) { box.innerHTML = html(''); return; }
  box.innerHTML = html(skeleton());
  let r = { videos: [] };
  try { r = await call('search', q); } catch {}
  if (seq !== qSearchSeq) return;
  const queued = new Set(S.upNext.map(x => x.videoId));
  box.innerHTML = html(r.videos.length
    ? `<p class="plabel">Tap a song to add it</p><div class="tracks">${rows('qsearch', r.videos, false)}</div>`
    : empty(`No results for “${q}”`));
  // Songs already in your queue show a tick
  $$('.q-results .row').forEach(el => el.classList.toggle('added', queued.has(el.dataset.vid)));
  markCurrent();
}

function clearQueueSearch() {
  clearTimeout(qSearchTimer);
  $('.q-search-input').value = '';
  queueSearch('');
}

async function getPlaylists() {
  if (S.cache.pl) return S.cache.pl;
  let pls = [];
  for (const id of ['FEplaylist_aggregation', 'FElibrary']) {
    try { pls = (await call('browse', id)).playlists; } catch {}
    if (pls.length) break;
  }
  pls = pls.filter(p => p.playlistId !== 'LL');
  if (pls.length) S.cache.pl = pls;
  return pls;
}

async function isLoggedIn() {
  if (S.loggedIn === null) S.loggedIn = await call('loggedIn').catch(() => null);
  return S.loggedIn;
}

let libSeq = 0;
async function loadLibrary() {
  const seq = ++libSeq, body = $('.lib-body');
  renderTabs();
  if (!(await isLoggedIn())) {
    body.innerHTML = html(empty('Sign in to YouTube to see your playlists and liked videos.', '<button class="pill solid" data-act="peek">Open YouTube to sign in</button>'));
    return;
  }
  if (S.libTab === 'liked') {
    body.innerHTML = html(skeleton());
    let r = null;
    try { r = await call('browse', 'VLLL'); } catch {}
    if (seq !== libSeq) return;
    const items = (r?.videos || []).map((v, i) => ({ ...v, playlistId: 'LL', index: Number.isInteger(v.index) ? v.index : i }));
    body.innerHTML = html(items.length ? `<div class="tracks">${rows('liked', items)}</div>` : empty('No liked videos yet.'));
  } else {
    if (!S.cache.pl) body.innerHTML = html(skeleton());
    const pls = await getPlaylists();
    if (seq !== libSeq) return;
    body.innerHTML = html(`<div class="grid">${cards('lib-pl', [LIKED, ...pls])}</div>`);
  }
  markCurrent();
}

async function loadSide() {
  const list = $('.side-list');
  if (!(await isLoggedIn())) {
    list.innerHTML = html('<p class="side-note">Sign in to YouTube to see your playlists here.</p>');
    return;
  }
  const items = [LIKED, ...(await getPlaylists()).slice(0, 15)];
  S.lists.side = items;
  list.innerHTML = html(items.map((it, i) => `<button class="side-item" data-list="side" data-i="${i}">
    ${it.liked ? `<span class="liked-tile">${IC.heart}</span>` : `<img loading="lazy" alt="" src="${esc(it.thumb || '')}">`}
    <span><b>${esc(it.title)}</b><small>${esc(it.count || 'Playlist')}</small></span></button>`).join(''));
}

let listSeq = 0;
async function openPlaylist(it) {
  const seq = ++listSeq;
  go('list');
  $('.list-head').innerHTML = html(`${it.liked ? `<span class="liked-tile list-cover">${IC.heart}</span>` : `<img class="list-cover" alt="" src="${esc(it.thumb || '')}">`}
    <div class="list-info"><p class="eyebrow">Playlist</p><h2 class="h-xl list-title">${esc(it.title || 'Playlist')}</h2><p class="list-meta">${esc(it.count || '')}</p></div>`);
  $('.list-body').innerHTML = html(skeleton());
  let r = null;
  try { r = await call('browse', 'VL' + it.playlistId); } catch {}
  if (seq !== listSeq) return;
  const items = (r?.videos || []).map((v, i) => ({ ...v, playlistId: v.playlistId || it.playlistId, index: Number.isInteger(v.index) ? v.index : i }));
  if (r?.title) $('.list-title').textContent = r.title;
  if (!it.liked && !it.thumb && items[0]) $('.list-cover').src = thumb(items[0].videoId, 'hqdefault');
  $('.list-meta').textContent = items.length ? `${items.length} tracks` : '';
  $('.list-body').innerHTML = html(items.length
    ? `<div class="list-actions"><button class="big-play" data-act="list-play" aria-label="Play">${IC.play}</button><button class="icon" data-act="list-shuffle" title="Shuffle play" aria-label="Shuffle play">${IC.shuffle}</button></div><div class="tracks">${rows('list', items)}</div>`
    : empty('This playlist is empty or private.'));
  markCurrent();
}
