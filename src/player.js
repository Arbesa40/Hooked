// hooked: playback, track sync and media session
'use strict';

// keepResume: playing from your queue, so keep the playlist to come back to
function play(it, { keepResume = false } = {}) {
  if (!it) return;
  if (it.type === 'playlist') return openPlaylist(it);
  if (it.videoId === S.track?.videoId) return togglePlay();
  if (!keepResume && S.resume) { S.resume = null; saveQueue(); }
  let url = `/watch?v=${encodeURIComponent(it.videoId)}`;
  if (it.playlistId) url += `&list=${encodeURIComponent(it.playlistId)}`;
  if (Number.isInteger(it.index)) url += `&index=${it.index + 1}`;
  userPaused = false;
  pendingId = it.videoId;
  call('navigate', { url, videoId: it.videoId, playlistId: it.playlistId, index: it.index }).catch(err => { console.warn('hooked: navigate failed, full load', err); location.assign(url); });
  // Fall back to a full load if YouTube never switches track
  setTimeout(() => {
    if (S.enabled && pendingId === it.videoId && S.track?.videoId !== it.videoId && urlVideoId() !== it.videoId) { console.warn('hooked: track never switched, full load'); location.assign(url); }
  }, 8000);
}

// Try the player API, the video, then YouTube's play button
function kickPlayer() {
  const p = document.querySelector(SEL.player);
  const v = video();
  call('cmd', 'playVideo').catch(() => {});
  v?.play().catch(() => {});
  // YouTube's button toggles on mobile, so only press it when stopped
  if (v && !v.paused && !p?.classList.contains(SEL.unstarted)) return;
  for (const sel of SEL.startButtons) {
    const btn = p?.querySelector(sel) || document.querySelector(sel);
    if (btn) return tap(btn);
  }
}

function togglePlay() {
  const v = video();
  if (!v && !isWatch()) return toast('Pick a track to start listening');
  const unstarted = document.querySelector(SEL.player)?.classList.contains(SEL.unstarted);
  if (!v || v.paused || v.ended || unstarted) {
    userPaused = false;
    kickPlayer();
  } else {
    userPaused = true;
    v.pause();
  }
}

// Press "Tap to unmute" unless the user muted hooked
let lastUnmute = 0;
function ensureUnmuted() {
  const v = video();
  if (!v || S.muted || S.ad || Date.now() - lastUnmute < 1000) return;
  const p = document.querySelector(SEL.player);
  const btn = p && ([...p.querySelectorAll(SEL.unmuteButtons)].find(b => b.getClientRects().length)
    || [...p.querySelectorAll('button, [role="button"]')].find(b => /tap to unmute/i.test(b.textContent) && b.getClientRects().length));
  if (!v.muted && !btn) return;
  lastUnmute = Date.now();
  if (btn) tap(btn);
  call('cmd', 'unMute').catch(() => {});
  call('cmd', 'setVolume', S.volume).catch(() => {});
  v.muted = false;
  // Some browsers need a real tap before playing sound
  setTimeout(() => {
    const now = video();
    if (!now || S.muted || userPaused || !(now.muted || now.paused)) return;
    toast('Tap to hear the sound', { label: 'Sound on', fn: () => { now.muted = false; call('cmd', 'unMute').catch(() => {}); now.play().catch(() => {}); } });
  }, 700);
}

// Check sound actually starts after a track change
async function ensurePlaying(id) {
  for (let i = 0; i < 8; i++) {
    await sleep(1000);
    if (!S.enabled || S.track?.videoId !== id || userPaused || S.ad) return;
    if (checkAdBlockWarning()) return;
    const v = video();
    const unstarted = document.querySelector(SEL.player)?.classList.contains(SEL.unstarted);
    if (!v || unstarted) { if (i >= 1) kickPlayer(); continue; }
    const err = document.querySelector(SEL.playerError);
    if (err?.getClientRects().length && err.textContent.trim()) {
      toast(`Can't play "${S.track.title}" here, skipping`);
      return setTimeout(() => { if (S.track?.videoId === id) next(); }, 1500);
    }
    if (!v.paused && v.readyState >= 3 && v.currentTime > 0) return ensureUnmuted();
    if (v.paused && i >= 1) {
      kickPlayer();
      try { await v.play(); } catch (e) {
        if (e?.name === 'NotAllowedError') {
          onPlayState();
          return toast('Your browser blocked autoplay', { label: 'Play', fn: togglePlay });
        }
      }
    }
  }
}

const currentIndex = () => {
  const sel = S.queue.findIndex(q => q.selected);
  return sel >= 0 ? sel : S.queue.findIndex(q => q.videoId === S.track?.videoId);
};

function randomFromQueue() {
  const pool = (S.inPlaylist ? S.queue : S.queue.slice(0, 15)).filter(q => q.videoId !== S.track?.videoId);
  return pool[Math.floor(Math.random() * pool.length)];
}

function next() {
  if (S.ad) return toast('Ad playing, it will finish on its own');
  // Your queue comes first, then the playlist it interrupted
  if (S.upNext.length) return playQueued(0);
  if (S.resume) return play(S.resume.items[0]);
  if (S.shuffle && S.queue.length) return play(randomFromQueue());
  if (S.inPlaylist) {
    const i = currentIndex();
    if (i >= 0 && i < S.queue.length - 1) return play(S.queue[i + 1]);
    if (S.repeat === 'all') return play(S.queue[0]);
  }
  if (!S.inPlaylist && S.queue[0]) return play(S.queue[0]);
  call('cmd', 'nextVideo').catch(() => {});
}

function prev() {
  const v = video();
  if (v && v.currentTime > 3) { v.currentTime = 0; return; }
  if (S.inPlaylist) {
    const i = currentIndex();
    if (i > 0) return play(S.queue[i - 1]);
  }
  if (S.hist.length > 1) {
    S.hist.pop();
    goingBack = true;
    return play({ videoId: S.hist[S.hist.length - 1] });
  }
  if (v) v.currentTime = 0;
}

// Handle shuffle and repeat-all before YouTube's autoplay kicks in
function maybeAdvance(t, d) {
  if (!S.track || S.ad || S.repeat === 'one' || !isFinite(d) || d - t > 0.6 || advancedFor === S.track.videoId) return;
  // Your queue: step in before YouTube autoplays its own pick
  if (S.upNext.length || S.resume) {
    advancedFor = S.track.videoId;
    video()?.pause();
    return next();
  }
  let target = null;
  if (S.shuffle && S.queue.length) target = randomFromQueue();
  else if (S.repeat === 'all' && S.inPlaylist && currentIndex() === S.queue.length - 1) target = S.queue[0];
  if (!target) return;
  advancedFor = S.track.videoId;
  video()?.pause();
  play(target);
}

// your queue
const saveQueue = () => { try { ENV.set({ upNext: S.upNext, resume: S.resume }, 'local'); } catch {} };
const qid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

function addToQueue(it) {
  if (!it?.videoId) return;
  const item = { videoId: it.videoId, title: it.title, channel: it.channel, duration: it.duration || '', qid: qid() };
  S.upNext = [...S.upNext, item];
  saveQueue();
  renderQueue();
  toast('Added to queue', { label: 'Undo', fn: () => removeFromQueue(item.qid) }, { title: parseTitle(it.title, it.channel).title, art: thumb(it.videoId) });
}

function removeFromQueue(id) {
  S.upNext = S.upNext.filter(q => q.qid !== id);
  saveQueue();
  renderQueue();
}

function clearQueue() {
  S.upNext = [];
  saveQueue();
  renderQueue();
  toast('Queue cleared');
}

// Play song i of your queue. Leaving a playlist? Remember the rest of it to come back to.
function playQueued(i) {
  const it = S.upNext[i];
  if (!it) return;
  S.upNext = S.upNext.filter((_, n) => n !== i);
  if (!S.resume && S.inPlaylist) {
    const at = currentIndex();
    const rest = at >= 0 ? S.queue.slice(at + 1, at + 101) : [];
    if (rest.length) S.resume = { title: S.queueTitle, items: rest };
  }
  saveQueue();
  renderQueue();
  // Queued the song that's already playing: start it again
  if (it.videoId === S.track?.videoId) {
    const v = video();
    if (v) { v.currentTime = 0; v.play().catch(() => {}); }
    return;
  }
  play(it, { keepResume: true });
}

function seekBy(sec) {
  const v = video();
  if (!v || S.ad) return;
  v.currentTime = Math.max(0, Math.min((v.duration || 0) - 0.5, v.currentTime + sec));
}

function setVolume(vol, muted) {
  S.volume = Math.max(0, Math.min(100, Math.round(vol)));
  S.muted = muted;
  applyVolume();
  renderVolume();
  save({ volume: S.volume, muted: S.muted });
}

async function applyVolume() {
  const ok = await call('cmd', 'setVolume', S.volume).catch(() => false);
  await call('cmd', S.muted ? 'mute' : 'unMute').catch(() => {});
  const v = video();
  if (!ok && v) { v.volume = S.volume / 100; v.muted = S.muted; }
}

function applyLoop() {
  const v = video();
  if (v) v.loop = S.repeat === 'one';
}

// track sync
let trackSeq = 0;
async function refreshTrack(force = false) {
  if (!S.enabled) return;
  const seq = ++trackSeq;
  for (let i = 0; i < 15; i++) {
    const t = await call('track').catch(() => null);
    if (seq !== trackSeq) return;
    const urlId = isWatch() ? urlVideoId() : null;
    if (t?.videoId && t.title && (!urlId || t.videoId === urlId)) return setTrack(t, force);
    if (!t?.videoId && !isWatch()) return;
    await sleep(400);
  }
}

function setTrack(t, force) {
  const same = S.track?.videoId === t.videoId;
  if (same && !force) return;
  S.track = { ...t, rawTitle: t.title, ...parseTitle(t.title, t.channel) };
  advancedFor = null;
  if (!same) {
    if (goingBack) goingBack = false;
    else if (S.hist[S.hist.length - 1] !== t.videoId) S.hist = [...S.hist, t.videoId].slice(-50);
    pushRecent(t);
  }
  renderTrack();
  if (!same && lyricsOpen()) loadLyrics();
  loadArt(t.videoId);
  loadQueue();
  if (!same) { pendingId = null; ensurePlaying(t.videoId); }
  applyLoop();
  applyVolume();
  setMediaSession();
}

async function loadArt(id) {
  let res = null;
  try { res = await ENV.art(id); } catch {}
  if (S.track?.videoId !== id) return;
  const url = res?.url || thumb(id, 'hqdefault');
  $$('.js-art').forEach(img => { img.src = url; });
  app.classList.toggle('hq', url.includes('hqdefault'));
  app.style.setProperty('--art', `url("${url}")`);
  setColor(res?.color || '#3a3a3a');
  setMediaSession(url);
}

async function loadQueue() {
  const t = S.track;
  let data = null;
  try { data = await call('watchNext', t.videoId, t.playlistId); } catch {}
  if (S.track?.videoId !== t.videoId) return;
  S.inPlaylist = !!data?.playlist?.length;
  S.queue = S.inPlaylist ? data.playlist : data?.related || [];
  S.queueTitle = S.inPlaylist ? data.playlistTitle || 'Playlist' : 'Up next';
  renderQueue();
}

function pushRecent(t) {
  S.recent = [{ videoId: t.videoId, title: t.title, channel: t.channel, duration: t.lengthSeconds ? fmt(t.lengthSeconds) : '' },
    ...S.recent.filter(r => r.videoId !== t.videoId)].slice(0, 30);
  try { ENV.set({ recent: S.recent }, 'local'); } catch {}
  if (S.view === 'home' && S.homeTab === 'recent') loadHome();
}

// video element
function bindVideo() {
  const v = video();
  if (!v || v === boundVideo) return;
  boundVideo = v;
  v.addEventListener('timeupdate', onTime);
  v.addEventListener('durationchange', onTime);
  ['play', 'pause', 'playing', 'waiting', 'stalled', 'canplay', 'emptied', 'loadstart', 'ended', 'seeked'].forEach(ev => v.addEventListener(ev, onPlayState));
  v.addEventListener('pause', checkStillWatching);
  v.addEventListener('volumechange', () => { if (S.enabled && v.muted && !S.muted) ensureUnmuted(); });
  v.addEventListener('playing', () => { if (S.enabled) ensureUnmuted(); });
  v.addEventListener('loadeddata', () => { applyLoop(); refreshTrack(); });
  // Advance ourselves if YouTube doesn't autoplay
  v.addEventListener('ended', () => {
    const id = S.track?.videoId;
    setTimeout(() => { if (S.enabled && S.track?.videoId === id && video()?.ended) next(); }, 1500);
  });
  onPlayState();
  onTime();
}

function onPlayState() {
  const v = boundVideo;
  if (!v || !app) return;
  // A reused preview player never counts as playing
  const playing = video() === v && !v.paused && !v.ended;
  app.classList.toggle('playing', playing);
  app.classList.toggle('buffering', playing && v.readyState < 3);
  if ('mediaSession' in navigator && S.enabled) navigator.mediaSession.playbackState = playing ? 'playing' : 'paused';
}

let lastPos = 0;
function onTime() {
  const v = boundVideo;
  if (!v || !S.enabled || video() !== v) return;
  const ad = !!document.querySelector(SEL.player)?.classList.contains(SEL.adClass);
  if (ad !== S.ad) setAd(ad);
  const d = v.duration, t = v.currentTime, live = d === Infinity;
  const p = isFinite(d) && d > 0 ? t / d * 100 : 0;
  app.style.setProperty('--prog', p + '%');
  if (!dragging) {
    $$('.seek').forEach(el => { el.value = p * 10; el.style.setProperty('--p', p + '%'); });
    $$('.t-cur').forEach(e => { e.textContent = fmt(t); });
  }
  $$('.t-dur').forEach(e => { e.textContent = live ? 'LIVE' : fmt(d); });
  maybeAdvance(t, d);
  if (Date.now() - lastPos > 1000 && isFinite(d) && d > 0 && 'mediaSession' in navigator) {
    lastPos = Date.now();
    try { navigator.mediaSession.setPositionState({ duration: d, position: Math.min(t, d), playbackRate: v.playbackRate || 1 }); } catch {}
  }
}

function setAd(ad) {
  S.ad = ad;
  app.classList.toggle('ad', ad);
  $$('.seek').forEach(el => { el.disabled = ad; });
  if (!ad && S.peekForAd) setPeek(false);
}

// Offer to switch blocking off if YouTube detects it
function checkAdBlockWarning() {
  const el = document.querySelector(SEL.adBlockWarning);
  if (!S.blockAds || !S.enabled || !el?.getClientRects().length) return false;
  toast('YouTube noticed ad blocking and stopped playback', {
    label: 'Turn off',
    fn: () => { setBlockAds(false, false); save({ blockAds: false }); setTimeout(() => location.reload(), 500); }
  });
  return true;
}

function checkStillWatching() {
  setTimeout(() => {
    if (checkAdBlockWarning()) return;
    const btn = document.querySelector(SEL.stillWatching);
    if (!btn || !S.enabled || !video()?.paused || !btn.getClientRects().length) return;
    toast('YouTube paused playback. Still listening?', { label: 'Continue', fn: () => { btn.click(); video()?.play().catch(() => {}); } });
  }, 800);
}

// media session
function setMediaSession(artUrl) {
  if (!('mediaSession' in navigator) || !S.track || !S.enabled) return;
  const t = S.track;
  try {
    navigator.mediaSession.metadata = new MediaMetadata({
      title: t.title,
      artist: t.artist,
      album: S.inPlaylist ? S.queueTitle : 'hooked',
      artwork: [
        ...(artUrl ? [{ src: artUrl, sizes: '1280x720', type: 'image/jpeg' }] : []),
        { src: thumb(t.videoId, 'hqdefault'), sizes: '480x360', type: 'image/jpeg' }
      ]
    });
  } catch {}
  const handlers = {
    play: () => video()?.play().catch(() => {}),
    pause: () => { userPaused = true; video()?.pause(); },
    nexttrack: next,
    previoustrack: prev,
    seekto: d => { const v = video(); if (v && !S.ad) v.currentTime = d.seekTime; },
    seekbackward: d => seekBy(-(d.seekOffset || 10)),
    seekforward: d => seekBy(d.seekOffset || 10)
  };
  for (const [action, fn] of Object.entries(handlers)) {
    try { navigator.mediaSession.setActionHandler(action, fn); } catch {}
  }
}
