// hooked background: cover art, colour, lyrics, shortcut and badge
importScripts('color.js', 'lrclib.js');

const cache = new Map();

async function fetchArt(videoId) {
  for (const quality of ['maxresdefault', 'hqdefault']) {
    const url = `https://i.ytimg.com/vi/${videoId}/${quality}.jpg`;
    try {
      const res = await fetch(url);
      if (res.ok) return { url, blob: await res.blob() };
    } catch {}
  }
  return null;
}

async function dominantColor(blob) {
  const full = await createImageBitmap(blob);
  const [x, y, side] = hookedCrop(full.width, full.height);
  const bmp = await createImageBitmap(full, x, y, side, side, { resizeWidth: 32, resizeHeight: 32 });
  const ctx = new OffscreenCanvas(32, 32).getContext('2d');
  ctx.drawImage(bmp, 0, 0);
  return hookedColor(ctx.getImageData(0, 0, 32, 32).data);
}

async function getArt(videoId) {
  if (cache.has(videoId)) return cache.get(videoId);
  const art = await fetchArt(videoId);
  if (!art) return null;
  let color = '#3a3a3a';
  try { color = await dominantColor(art.blob); } catch {}
  const result = { url: art.url, color };
  cache.set(videoId, result);
  if (cache.size > 150) cache.delete(cache.keys().next().value);
  return result;
}

chrome.runtime.onMessage.addListener((msg, _sender, reply) => {
  if (msg?.type !== 'art' || !/^[\w-]{6,20}$/.test(msg.videoId || '')) return;
  getArt(msg.videoId).then(reply, () => reply(null));
  return true;
});

// Lyrics from LRCLIB, fetched here so YouTube's page rules don't apply
const lyricsCache = new Map();
const getLrclib = hookedLrclibGetter({ 'Lrclib-Client': `hooked/${chrome.runtime.getManifest().version} (https://github.com/Arbesa40/Hooked)` });

async function getLyrics(q) {
  const key = `${q.artist}\n${q.title}\n${q.rawTitle}\n${q.channel}\n${Math.round(q.duration)}`;
  if (lyricsCache.has(key)) return lyricsCache.get(key);
  const result = await hookedLyrics(q, getLrclib);
  if (!result?.error) {
    lyricsCache.set(key, result);
    if (lyricsCache.size > 100) lyricsCache.delete(lyricsCache.keys().next().value);
  }
  return result;
}

chrome.runtime.onMessage.addListener((msg, _sender, reply) => {
  if (msg?.type !== 'lyrics' || typeof msg.title !== 'string' || typeof msg.artist !== 'string') return;
  const q = { artist: msg.artist.slice(0, 200), title: msg.title.slice(0, 200), channel: String(msg.channel || '').slice(0, 200), rawTitle: String(msg.rawTitle || '').slice(0, 300), duration: Math.max(0, Math.min(36000, Number(msg.duration) || 0)) };
  getLyrics(q).then(reply, () => reply({ error: 'offline' }));
  return true;
});

chrome.commands.onCommand.addListener(async command => {
  if (command !== 'toggle-music-mode') return;
  const { enabled = false } = await chrome.storage.sync.get('enabled');
  chrome.storage.sync.set({ enabled: !enabled });
});

const setBadge = on => {
  chrome.action.setBadgeText({ text: on ? 'ON' : '' });
  chrome.action.setBadgeBackgroundColor({ color: '#1DB954' });
};

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'sync' && 'enabled' in changes) setBadge(changes.enabled.newValue);
});
chrome.runtime.onStartup.addListener(() => chrome.storage.sync.get('enabled').then(s => setBadge(s.enabled)));
chrome.runtime.onInstalled.addListener(() => chrome.storage.sync.get('enabled').then(s => setBadge(s.enabled)));
