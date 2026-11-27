// hooked lite: extension API stand-ins for the single-file build
(() => {
  if (window.__hookedLite) return;
  const KEY = 'hooked:';
  const read = area => { try { return JSON.parse(localStorage.getItem(KEY + area)) || {}; } catch { return {}; } };
  const PALETTE = ['#E3201B', '#E8115B', '#BA5D07', '#8D67AB', '#2D46B9', '#148A84', '#1E3264', '#503750', '#AF2896', '#0D72EA'];
  const hashColor = id => PALETTE[[...id].reduce((a, c) => a + c.charCodeAt(0), 0) % PALETTE.length];

  // Resolve the image, or null for errors and YouTube's 120px placeholder
  const load = (url, cors) => new Promise(resolve => {
    const img = new Image();
    if (cors) img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img.naturalWidth > 120 ? img : null);
    img.onerror = () => resolve(null);
    img.src = url;
  });

  function colorOf(img) {
    try {
      const [x, y, side] = hookedCrop(img.naturalWidth, img.naturalHeight);
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 32;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(img, x, y, side, side, 0, 0, 32, 32);
      return hookedColor(ctx.getImageData(0, 0, 32, 32).data);
    } catch { return null; }
  }

  const cache = new Map();
  // Straight from the page: LRCLIB allows cross-origin requests
  const getLrclib = hookedLrclibGetter({ 'Lrclib-Client': 'hooked-lite (https://github.com/Arbesa40/Hooked)' });

  window.__hookedLite = {
    lite: true,
    get: async (defaults, area = 'sync') => ({ ...defaults, ...read(area) }),
    set: async (values, area = 'sync') => {
      try { localStorage.setItem(KEY + area, JSON.stringify({ ...read(area), ...values })); } catch {}
    },
    // Keep other YouTube tabs in sync
    onChange: fn => window.addEventListener('storage', e => {
      if (e.key !== KEY + 'sync') return;
      let next = {}, prev = {};
      try { next = JSON.parse(e.newValue || '{}'); prev = JSON.parse(e.oldValue || '{}'); } catch {}
      const changes = {};
      for (const k in next) if (JSON.stringify(next[k]) !== JSON.stringify(prev[k])) changes[k] = { newValue: next[k] };
      fn(changes);
    }),
    async art(videoId) {
      if (cache.has(videoId)) return cache.get(videoId);
      const url = q => `https://i.ytimg.com/vi/${videoId}/${q}.jpg`;
      let result = null;
      for (const q of ['maxresdefault', 'hqdefault']) {
        const img = await load(url(q), true);
        if (img) { result = { url: url(q), color: colorOf(img) || hashColor(videoId) }; break; }
      }
      // CORS blocked: use the best art and a colour from the track id
      if (!result) result = { url: (await load(url('maxresdefault'), false)) ? url('maxresdefault') : url('hqdefault'), color: hashColor(videoId) };
      cache.set(videoId, result);
      return result;
    },
    lyrics: q => hookedLyrics(q, getLrclib),
    styles(shadow, ready) {
      const style = document.createElement('style');
      style.textContent = HOOKED_UI_CSS;
      shadow.append(style);
      ready();
    }
  };

  // Page-level rules the extension loads from content.css
  const page = document.createElement('style');
  page.textContent = HOOKED_PAGE_CSS;
  (document.head || document.documentElement).append(page);
})();
