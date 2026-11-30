// hooked: builds the UI and starts it
'use strict';

function buildUI() {
  host = document.createElement('div');
  host.id = 'hooked-root';
  root = host.attachShadow({ mode: 'open' });
  ENV.styles(root, () => host.classList.add('ready'));
  setTimeout(() => host.classList.add('ready'), 2000);
  const tpl = document.createElement('template');
  tpl.innerHTML = html(TEMPLATE);
  root.append(tpl.content);
  document.documentElement.appendChild(host);
  app = $('.app');
  bindUI();
  bindLyrics();
}

async function boot() {
  // Registered first thing (content scripts run before YouTube's) so onKey sees keys before YouTube does
  ['keydown', 'keypress', 'keyup'].forEach(t => window.addEventListener(t, onKey, true));
  // Same for Back, so hooked handles it before YouTube's router
  window.addEventListener('popstate', onPopState, true);
  // Refill hooked's Back entries while you tap or type (browsers only accept them then)
  ['pointerup', 'touchend', 'keydown'].forEach(t => window.addEventListener(t, topUpHistory, true));
  let saved = DEFAULTS;
  try {
    saved = await ENV.get(DEFAULTS);
    const local = await ENV.get({ recent: [], upNext: [], resume: null }, 'local');
    S.recent = local.recent || [];
    S.upNext = Array.isArray(local.upNext) ? local.upNext.filter(q => q?.videoId && q.qid) : [];
    S.resume = local.resume?.items?.length ? local.resume : null;
  } catch {}
  Object.assign(S, saved);
  document.documentElement.classList.toggle('hooked-on', S.enabled);

  if (document.readyState === 'loading') await new Promise(r => document.addEventListener('DOMContentLoaded', r, { once: true }));
  buildUI();
  renderFab();
  renderAds();
  renderToggles();
  renderVolume();
  renderQueue();
  setEnabled(S.enabled);

  // youtube.com/#hooked turns music mode on
  const fromHash = () => {
    if (location.hash !== '#hooked') return;
    history.replaceState(history.state, '', location.pathname + location.search);
    if (!S.enabled) { setEnabled(true); save({ enabled: true }); }
  };
  fromHash();
  window.addEventListener('hashchange', fromHash);

  SEL.navEvents.forEach(ev => document.addEventListener(ev, () => {
    lastHref = location.href;
    if (guardOf(history.state)) guardHref = location.href;
    refreshTrack();
  }));
  setInterval(() => {
    if (!S.enabled) return;
    bindVideo();
    if (!video() && app.classList.contains('playing')) onPlayState();
    if (location.href !== lastHref) { lastHref = location.href; refreshTrack(); }
  }, 1000);

  ENV.onChange(changes => {
    if ('enabled' in changes && changes.enabled.newValue !== S.enabled) setEnabled(!!changes.enabled.newValue);
    if ('showFab' in changes) { S.showFab = changes.showFab.newValue !== false; renderFab(); }
    if ('blockAds' in changes) setBlockAds(!!changes.blockAds.newValue, S.enabled);
  });
}

boot();
