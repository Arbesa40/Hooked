// hooked: modes, toasts, clicks and keyboard
'use strict';

function setEnabled(on) {
  S.enabled = on;
  document.documentElement.classList.toggle('hooked-on', on);
  if (!host) return;
  host.classList.toggle('on', on);
  if (!on) return setPeek(false);
  bindVideo();
  renderToggles();
  renderVolume();
  go(isWatch() ? 'now' : 'home');
  refreshTrack(true);
  loadSide();
}

function setPeek(on, forAd = false) {
  S.peek = on;
  S.peekForAd = on && forAd;
  document.documentElement.classList.toggle('hooked-peek', on);
  host?.classList.toggle('peek', on);
  if (!on && lyricsOpen()) loadLyrics();
}

let saveTimer, pendingSave = {};
function save(patch) {
  Object.assign(pendingSave, patch);
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try { ENV.set(pendingSave); } catch {}
    pendingSave = {};
  }, 400);
}

let toastTimer, toastFn = null;
// extra: { title, art } shows a song's cover and name above the message
function toast(msg, action, extra = {}) {
  if (!root) return;
  $('.toast-msg').textContent = msg;
  $('.toast-title').textContent = extra.title || '';
  const art = $('.toast-art');
  if (extra.art) art.src = extra.art;
  $('.toast').classList.toggle('has-art', !!extra.art);
  $('.toast-btn').textContent = action?.label || '';
  toastFn = action?.fn || null;
  const el = $('.toast');
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), action ? 8000 : 2600);
}

function togglePanel(panel) {
  S.panelOpen = !(S.panelOpen && S.panel === panel);
  S.panel = panel;
  renderToggles();
}

// events
const ACTIONS = {
  toggle: togglePlay,
  next,
  prev,
  shuffle: () => { S.shuffle = !S.shuffle; renderToggles(); save({ shuffle: S.shuffle }); toast(S.shuffle ? 'Shuffle on' : 'Shuffle off'); },
  repeat: () => {
    S.repeat = { off: 'all', all: 'one', one: 'off' }[S.repeat];
    renderToggles();
    applyLoop();
    save({ repeat: S.repeat });
    toast({ off: 'Repeat off', all: 'Repeat all', one: 'Repeat one' }[S.repeat]);
  },
  mute: () => {
    const silent = S.muted || S.volume === 0;
    setVolume(silent ? S.volume || 50 : S.volume, !silent);
  },
  queue: () => togglePanel('queue'),
  clearq: clearQueue,
  'home-hidden': () => { S.showHidden = !S.showHidden; loadHome(); },
  lyrics: () => togglePanel('lyrics'),
  closepanel: () => { S.panelOpen = false; renderToggles(); },
  'lyrics-retry': () => loadLyrics(true),
  'ly-sooner': () => nudgeLyrics(-0.5),
  'ly-later': () => nudgeLyrics(0.5),
  back: () => go(S.lastView || 'home'),
  peek: () => setPeek(true),
  'peek-ad': () => setPeek(true, true),
  unpeek: () => setPeek(false),
  exit: () => { setEnabled(false); save({ enabled: false }); },
  enable: () => { setEnabled(true); save({ enabled: true }); },
  toast: () => { toastFn?.(); $('.toast').classList.remove('show'); },
  menu: () => app.classList.toggle('menu-open'),
  'fab-toggle': () => { S.showFab = !S.showFab; renderFab(); save({ showFab: S.showFab }); },
  'ads-toggle': () => { setBlockAds(!S.blockAds); save({ blockAds: S.blockAds }); },
  'list-play': () => play(S.lists.list?.[0]),
  'list-shuffle': () => {
    if (!S.shuffle) ACTIONS.shuffle();
    const items = S.lists.list || [];
    play(items[Math.floor(Math.random() * items.length)]);
  }
};

function onClick(e) {
  const el = e.target.closest('[data-act],[data-nav],[data-i],[data-lyt],[data-genre],[data-tile],[data-tab],[data-panel]');
  if (!e.target.closest('.menu, [data-act="menu"]') || (el?.closest('.menu') && !/-toggle$/.test(el.dataset.act || ''))) app.classList.remove('menu-open');
  if (!el) return;
  const d = el.dataset;
  if (d.act === 'addq' || d.act === 'rmq') {
    const row = el.closest('[data-list]');
    const it = row && S.lists[row.dataset.list]?.[+row.dataset.i];
    return d.act === 'addq' ? addToQueue(it) : removeFromQueue(it?.qid);
  }
  if (d.act) return ACTIONS[d.act]?.();
  if (d.nav) return go(d.nav);
  if (d.lyt !== undefined) return seekLyric(+d.lyt);
  if (d.i !== undefined) return d.list === 'myq' ? playQueued(+d.i) : play(S.lists[d.list]?.[+d.i]);
  if (d.genre) { S.genre = d.genre; S.showHidden = false; if (d.genre === 'For you') delete S.cache['For you']; return loadHome(); }
  if (d.tile) { $('.search-input').value = d.tile; return doSearch(d.tile); }
  if (d.tab) {
    if (d.tab === 'foryou' || d.tab === 'recent') { S.homeTab = d.tab; return loadHome(); }
    S.libTab = d.tab;
    return loadLibrary();
  }
  if (d.panel) { S.panel = d.panel; renderToggles(); }
}

function bindUI() {
  root.addEventListener('click', onClick);
  $$('.seek').forEach(el => {
    el.addEventListener('input', () => {
      dragging = true;
      const v = video();
      el.style.setProperty('--p', el.value / 10 + '%');
      if (v?.duration) $$('.t-cur').forEach(e => { e.textContent = fmt(el.value / 1000 * v.duration); });
    });
    el.addEventListener('change', () => {
      const v = video();
      if (v?.duration && !S.ad) v.currentTime = el.value / 1000 * v.duration;
      dragging = false;
    });
  });
  $('.vol').addEventListener('input', e => setVolume(+e.target.value, false));
  const input = $('.search-input');
  input.addEventListener('input', () => { clearTimeout(searchTimer); searchTimer = setTimeout(() => doSearch(input.value), 450); });
}

function submitSearch(input) {
  clearTimeout(searchTimer);
  doSearch(input.value);
  input.blur();
}

function onKey(e) {
  // Lite build handles Alt+Shift+M itself
  if (ENV.lite && e.type === 'keydown' && e.altKey && e.shiftKey && e.code === 'KeyM') {
    e.preventDefault();
    setEnabled(!S.enabled);
    save({ enabled: S.enabled });
    return;
  }
  const path = e.composedPath(), target = path[0];
  if (target?.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target?.tagName || '')) {
    // Typing inside hooked's shadow DOM: YouTube sees the event retargeted to #hooked-root
    // (a plain div), not an input, so its own shortcuts (K, Space, J, L, M, F…) would fire
    // on every keystroke. Stop the event here; the default action (typing) still happens.
    if (host && path.includes(host)) {
      e.stopImmediatePropagation();
      if (e.type === 'keydown' && e.key === 'Enter' && !e.isComposing && target.classList.contains('search-input')) submitSearch(target);
    }
    return;
  }
  if (!S.enabled || S.peek || e.ctrlKey || e.metaKey || e.altKey) return;
  const keys = {
    Space: !e.shiftKey && togglePlay,
    KeyN: e.shiftKey && next,
    KeyP: e.shiftKey && prev,
    ArrowRight: !e.shiftKey && (() => seekBy(5)),
    ArrowLeft: !e.shiftKey && (() => seekBy(-5)),
    KeyM: !e.shiftKey && ACTIONS.mute
  };
  const fn = keys[e.code];
  if (!fn) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  if (e.type === 'keydown' && !e.repeat) fn();
}
