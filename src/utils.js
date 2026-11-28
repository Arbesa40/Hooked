// hooked: helpers and the bridge to page.js
'use strict';

const $ = s => root.querySelector(s);
const $$ = s => root.querySelectorAll(s);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const thumb = (id, q = 'mqdefault') => `https://i.ytimg.com/vi/${id}/${q}.jpg`;
const isWatch = () => location.pathname === '/watch';
// Only a video page or the mini player counts, not feed previews
const video = () => {
  const v = document.querySelector(SEL.video);
  return v && (isWatch() || v.closest(SEL.miniplayer)) ? v : null;
};
const isMobile = () => innerWidth <= 760;
const urlVideoId = () => new URLSearchParams(location.search).get('v');
// Simulated tap for YouTube's own buttons
const tap = btn => {
  for (const type of ['pointerdown', 'pointerup']) btn.dispatchEvent(new PointerEvent(type, { bubbles: true, composed: true }));
  btn.click();
};
const pad = d => /^\d:\d\d$/.test(d || '') ? '0' + d : d || '';

const fmt = s => {
  if (!isFinite(s) || s < 0) s = 0;
  s = Math.floor(s);
  const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), sec = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${String(m).padStart(2, '0')}:${sec}`;
};

// "Artist - Title (Official Video)" → { artist, title }
function parseTitle(rawTitle = '', rawChannel = '') {
  const channel = rawChannel.replace(/\s*-\s*Topic$/i, '').replace(/VEVO$/i, '').trim();
  let title = rawTitle.trim(), artist = channel;
  const m = title.match(/^(.+?)\s+[-–—]\s+(.+)$/);
  if (m) { artist = m[1].trim(); title = m[2].trim(); }
  const clean = s => s
    .replace(/\s*[([][^)\]]*\b(official|video|audio|lyrics?|visuali[sz]er|hd|hq|4k|mv|m\/v|dir|directed)\b[^)\]]*[)\]]/gi, '')
    .replace(/\s*\|.*$/, '')
    .replace(/^["'“”]+|["'“”]+$/g, '')
    .trim();
  title = clean(title);
  const norm = s => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  // "Title - Artist" when the second part is the channel: "LOCATION 58 - BURUKLYN BOYZ"
  if (m && norm(channel) && norm(title) === norm(channel) && norm(artist) !== norm(channel)) [title, artist] = [clean(artist), title];
  // "Title by Artist" when the artist part matches the channel: "Wamlambez by Sailors 254"
  const by = !m && title.match(/^(.+?)\s+by\s+(.+)$/i);
  if (by && norm(channel).includes(norm(by[2]))) { title = by[1].trim(); artist = by[2].trim(); }
  return { title: title || rawTitle, artist: artist || rawChannel };
}

// bridge to page.js
// Per-instance prefix so replies never reach another copy of hooked
const rpcPrefix = Math.random().toString(36).slice(2);
let rpcId = 0;
const pending = new Map();
window.addEventListener('message', e => {
  if (e.source !== window || e.data?.source !== 'hooked-page' || !pending.has(e.data.id)) return;
  const p = pending.get(e.data.id);
  pending.delete(e.data.id);
  e.data.error ? p.reject(new Error(e.data.error)) : p.resolve(e.data.result);
});
const call = (method, ...args) => new Promise((resolve, reject) => {
  const id = `${rpcPrefix}:${++rpcId}`;
  pending.set(id, { resolve, reject });
  window.postMessage({ source: 'hooked-cs', id, method, args }, '*');
  setTimeout(() => { if (pending.delete(id)) reject(new Error('timeout')); }, 15000);
});
