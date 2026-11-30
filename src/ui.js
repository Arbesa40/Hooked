// hooked: modes, toasts, clicks and keyboard
'use strict';

function setEnabled(on) {
  S.enabled = on;
  document.documentElement.classList.toggle('hooked-on', on);
  if (!host) return;
  host.classList.toggle('on', on);
  if (!on) { setPeek(false); return unguardHistory(); }
  bindVideo();
  renderToggles();
  renderVolume();
  S.viewHist = [];
  go(isWatch() ? 'now' : 'home', { back: true });
  guardHistory();
  refreshTrack(true);
  loadSide();
}

function setPeek(on, forAd = false) {
  S.peek = on;
  S.peekForAd = on && forAd;
  document.documentElement.classList.toggle('hooked-peek', on);
  host?.classList.toggle('peek', on);
  if (!on && S.enabled) guardHistory();
  if (!on && lyricsOpen()) loadLyrics();
}

// Back button
// hooked keeps a few history entries of its own on top (hookedGuard = 1…GUARDS). Each Back uses
// one: hooked takes a step back itself and YouTube never sees it, so the music keeps playing.
// Browsers skip entries a page adds without a tap or key press, so hooked only adds them while
// you're tapping (see topUpHistory) and never during Back itself.
const GUARDS = 8;
let guardHref = '', guardDepth = 0, leaving = false, leaveArmed = 0;

const guardOf = state => typeof state?.hookedGuard === 'number' ? state.hookedGuard : 0;

function topUpHistory() {
  if (!S.enabled || S.peek || leaving || !navigator.userActivation?.isActive && navigator.userActivation) return;
  let depth = guardOf(history.state);
  // Below hooked's entries (YouTube pages while peeking ended, or all used up): start on top
  if (!depth && guardDepth) guardDepth = 0;
  const base = history.state && typeof history.state === 'object' ? history.state : {};
  while (depth < GUARDS) history.pushState({ ...base, hookedGuard: ++depth }, '', location.href);
  guardDepth = depth;
  guardHref = location.href;
}

// Kept for callers: refills when allowed
const guardHistory = topUpHistory;

// Music mode off: the entry you're on becomes an ordinary one
function unguardHistory() {
  if (guardOf(history.state)) history.replaceState({ ...history.state, hookedGuard: false }, '', location.href);
  guardDepth = 0;
}

// One step back inside hooked; false when there's nowhere left to go
function navBack() {
  const prev = S.viewHist.pop();
  if (prev) { go(prev, { back: true }); return true; }
  if (S.view !== 'home') { go('home', { back: true }); return true; }
  return false;
}

function hookedBack() {
  if (app.classList.contains('menu-open')) { app.classList.remove('menu-open'); return true; }
  if (S.peek) { setPeek(false); return true; }
  // Searching in the Queue tab: Back clears the search first
  if (isMobile() && S.panelOpen && S.panel === 'queue' && $('.q-search-input')?.value) { clearQueueSearch(); return true; }
  // Panels cover the screen on phones and tablets: Back closes them
  if (S.panelOpen && innerWidth <= 1100) { S.panelOpen = false; renderToggles(); return true; }
  return navBack();
}

function onPopState(e) {
  if (leaving) { leaving = false; return; }                      // really leaving: let YouTube handle it
  if (!S.enabled || !guardDepth) return;                          // music mode off, or nothing of hooked's to use
  const depth = guardOf(history.state);
  if (depth >= guardDepth) { guardDepth = depth; return; }        // Back while browsing YouTube, or Forward
  e.stopImmediatePropagation();                                   // YouTube never sees this Back
  guardDepth = depth;
  // Lower entries may hold an older song's address: keep the current one
  if (guardHref && location.href !== guardHref) history.replaceState(history.state, '', guardHref);
  if (hookedBack()) return;
  if (Date.now() - leaveArmed < 2500) {
    // Second Back at Home: step past hooked's entries and the page underneath
    leaving = true;
    history.go(-(depth + 1));
    return;
  }
  leaveArmed = Date.now();
  toast('Press back again to leave hooked');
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
  'qsearch-clear': clearQueueSearch,
  'home-hidden': () => { S.showHidden = !S.showHidden; loadHome(); },
  lyrics: () => togglePanel('lyrics'),
  closepanel: () => { S.panelOpen = false; renderToggles(); },
  'lyrics-retry': () => loadLyrics(true),
  'ly-sooner': () => nudgeLyrics(-0.5),
  'ly-later': () => nudgeLyrics(0.5),
  back: () => { if (!navBack()) go('home'); },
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
    if (d.act === 'rmq') return removeFromQueue(it?.qid);
    addToQueue(it);
    return row?.classList.add('added');
  }
  // Queue tab search: tapping a result adds it rather than playing it
  if (d.list === 'qsearch' && d.i !== undefined) {
    addToQueue(S.lists.qsearch?.[+d.i]);
    return el.classList.add('added');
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
  const qInput = $('.q-search-input');
  qInput.addEventListener('input', () => {
    clearTimeout(qSearchTimer);
    $('.q-search').classList.toggle('has-text', !!qInput.value);
    qSearchTimer = setTimeout(() => queueSearch(qInput.value), 450);
  });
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
      if (e.type === 'keydown' && e.key === 'Enter' && !e.isComposing && target.classList.contains('q-search-input')) { clearTimeout(qSearchTimer); queueSearch(target.value); target.blur(); }
      if (e.type === 'keydown' && e.key === 'Escape' && target.classList.contains('q-search-input')) clearQueueSearch();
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
