// hooked page bridge: runs in YouTube's JS world for the player API and InnerTube
(() => {
  if (window.__hookedBridge) return;
  window.__hookedBridge = true;

  // Optional ad blocking: strip ad fields before YouTube's player reads them
  // ⚠ YouTube: fields that carry ads
  const AD_KEYS = ['adPlacements', 'playerAds', 'adSlots', 'adBreakHeartbeatParams'];
  let blockAds = false;
  try { blockAds = localStorage.getItem('hooked:blockAds') === '1'; } catch {}

  function pruneAds(o, depth = 0) {
    if (!o || typeof o !== 'object' || depth > 4) return o;
    if (Array.isArray(o)) { for (const x of o) pruneAds(x, depth + 1); return o; }
    for (const k of AD_KEYS) if (k in o) delete o[k];
    if (o.playerResponse) pruneAds(o.playerResponse, depth + 1);
    if (o.raw_player_response) pruneAds(o.raw_player_response, depth + 1);
    return o;
  }

  // Only patch when enabled
  if (blockAds) {
    // Proxies keep patched functions looking native
    JSON.parse = new Proxy(JSON.parse, { apply: (fn, self, args) => pruneAds(Reflect.apply(fn, self, args)) });
    Response.prototype.json = new Proxy(Response.prototype.json, { apply: (fn, self, args) => Reflect.apply(fn, self, args).then(pruneAds) });
    let initial;
    try {
      Object.defineProperty(window, 'ytInitialPlayerResponse', {
        configurable: true,
        get: () => initial,
        set: v => { initial = pruneAds(v); }
      });
    } catch {}
  }

  // History: in music mode each song YouTube opens replaces the current history entry rather
  // than adding one, so the phone's Back button never walks back into old songs (which stops
  // the music). hooked keeps a few entries of its own on top (state.hookedGuard = 1, 2, …) and
  // handles Back itself.
  // [hooked-history-start]
  {
    const musicMode = () => { const c = document.documentElement.classList; return c.contains('hooked-on') && !c.contains('hooked-peek'); };
    // Changes YouTube makes to one of hooked's entries keep it marked as hooked's
    const keepGuard = state => {
      const mark = history.state?.hookedGuard;
      if (!mark) return state;
      if (state == null) return { hookedGuard: mark };
      return typeof state === 'object' && !('hookedGuard' in state) ? { ...state, hookedGuard: mark } : state;
    };
    const proto = History.prototype, push = proto.pushState, replace = proto.replaceState;
    proto.pushState = new Proxy(push, {
      apply: (fn, self, [state, title, url]) => state?.hookedGuard || !musicMode()
        ? Reflect.apply(fn, self, [state, title, url])
        : Reflect.apply(replace, self, [keepGuard(state), title, url])
    });
    proto.replaceState = new Proxy(replace, { apply: (fn, self, [state, title, url]) => Reflect.apply(fn, self, [keepGuard(state), title, url]) });
  }
  // [hooked-history-end]

  // ⚠ YouTube: player element and ytcfg keys
  const player = () => document.getElementById('movie_player') || document.querySelector('.html5-video-player');
  // ⚠ YouTube: mini player element
  const MINIPLAYER = 'ytd-miniplayer, ytm-miniplayer';
  const onWatch = () => location.pathname === '/watch';
  // Only a video page or the mini player counts, not feed previews
  const realPlayer = () => { const p = player(); return p && (onWatch() || p.closest(MINIPLAYER)) ? p : null; };
  const cfg = key => window.ytcfg?.get?.(key) ?? window.ytcfg?.data_?.[key];
  const qs = key => new URLSearchParams(location.search).get(key);

  // ⚠ YouTube: InnerTube renderer names
  const VIDEO_RENDERERS = ['videoRenderer', 'compactVideoRenderer', 'playlistPanelVideoRenderer', 'playlistVideoRenderer', 'gridVideoRenderer', 'videoWithContextRenderer'];
  const PLAYLIST_RENDERERS = ['playlistRenderer', 'gridPlaylistRenderer', 'compactPlaylistRenderer'];
  const DURATION = /^\d{1,2}(:\d{2}){1,2}$/;
  const THUMB = /^(https:)?\/\/i\d?\.ytimg\.com\//;

  const text = t => !t ? '' : typeof t === 'string' ? t : t.simpleText ?? t.content ?? (t.runs ? t.runs.map(r => r.text).join('') : '');

  function findStr(o, re, depth = 0) {
    if (!o || depth > 14) return '';
    if (typeof o === 'string') return re.test(o) ? o : '';
    if (typeof o !== 'object') return '';
    for (const k in o) {
      const hit = findStr(o[k], re, depth + 1);
      if (hit) return hit;
    }
    return '';
  }

  const findThumb = o => {
    const url = findStr(o, THUMB);
    return url.startsWith('//') ? 'https:' + url : url;
  };

  // ⚠ YouTube: badge markers. Signals Home uses to tell music from everything else
  function flags(r) {
    const s = JSON.stringify(r);
    return {
      artist: /OFFICIAL_ARTIST_BADGE|BADGE_STYLE_TYPE_VERIFIED_ARTIST|AUDIO_BADGE/.test(s),
      live: /BADGE_STYLE_TYPE_LIVE_NOW|LIVE_NOW|"style":"LIVE"|"iconType":"LIVE"|\d[\d,.]*[KMk]?\s+watching\b/.test(s),
      short: /reelWatchEndpoint|"\/shorts\//.test(s)
    };
  }

  function fromVideo(r) {
    if (!r.videoId) return null;
    const ep = r.navigationEndpoint?.watchEndpoint || {};
    return {
      type: 'video',
      videoId: r.videoId,
      title: text(r.title || r.headline),
      channel: text(r.shortBylineText || r.longBylineText || r.ownerText),
      duration: text(r.lengthText) || findStr(r.thumbnailOverlays, DURATION),
      playlistId: ep.playlistId,
      index: ep.index,
      selected: !!r.selected,
      ...flags(r)
    };
  }

  function fromPlaylist(r) {
    return {
      type: 'playlist',
      playlistId: r.playlistId,
      title: text(r.title),
      channel: text(r.shortBylineText || r.longBylineText),
      count: text(r.videoCountText) || (r.videoCount ? `${r.videoCount} videos` : ''),
      thumb: findThumb(r.thumbnail || r.thumbnails || r.thumbnailRenderer)
    };
  }

  function fromLockup(r) {
    const md = r.metadata?.lockupMetadataViewModel;
    const rows = md?.metadata?.contentMetadataViewModel?.metadataRows || [];
    const title = text(md?.title);
    const channel = text(rows[0]?.metadataParts?.[0]?.text);
    const kind = r.contentType || '';
    if (kind.includes('VIDEO')) return { type: 'video', videoId: r.contentId, title, channel, duration: findStr(r.contentImage, DURATION), ...flags(r) };
    if (/PLAYLIST|ALBUM|PODCAST/.test(kind)) {
      return { type: 'playlist', playlistId: r.contentId, title, channel, count: findStr(r.contentImage, /\d.*\b(videos?|songs?|episodes?|tracks?)\b/i), thumb: findThumb(r.contentImage) };
    }
    return null;
  }

  // Pull videos and playlists out of any InnerTube response
  function collect(root) {
    const videos = [], playlists = [], seen = new Set();
    const add = it => {
      if (!it) return;
      if (it.type === 'video' && !it.videoId) return;
      if (it.type === 'playlist' && (!it.playlistId || it.playlistId.startsWith('RD'))) return;
      const key = it.type === 'video' ? `${it.videoId}:${it.index ?? ''}` : `p:${it.playlistId}`;
      if (seen.has(key)) return;
      seen.add(key);
      (it.type === 'video' ? videos : playlists).push(it);
    };
    const walk = (o, depth) => {
      if (!o || typeof o !== 'object' || depth > 80) return;
      if (Array.isArray(o)) { for (const x of o) walk(x, depth + 1); return; }
      for (const k in o) {
        const v = o[k];
        if (v && typeof v === 'object') {
          if (VIDEO_RENDERERS.includes(k)) { add(fromVideo(v)); continue; }
          if (PLAYLIST_RENDERERS.includes(k)) { add(fromPlaylist(v)); continue; }
          if (k === 'lockupViewModel') { add(fromLockup(v)); continue; }
        }
        walk(v, depth + 1);
      }
    };
    walk(root, 0);
    return { videos, playlists };
  }

  async function headers() {
    const h = { 'Content-Type': 'application/json' };
    const name = cfg('INNERTUBE_CONTEXT_CLIENT_NAME'), version = cfg('INNERTUBE_CLIENT_VERSION');
    if (name) h['X-Youtube-Client-Name'] = String(name);
    if (version) h['X-Youtube-Client-Version'] = version;
    const visitor = cfg('VISITOR_DATA');
    if (visitor) h['X-Goog-Visitor-Id'] = visitor;
    // Signed-in requests need a SAPISIDHASH
    const sid = document.cookie.match(/(?:^|;\s*)SAPISID=([^;]+)/) || document.cookie.match(/(?:^|;\s*)__Secure-3PAPISID=([^;]+)/);
    if (sid && crypto.subtle) {
      const ts = Math.floor(Date.now() / 1000);
      const buf = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(`${ts} ${sid[1]} ${location.origin}`));
      const hex = [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
      h.Authorization = `SAPISIDHASH ${ts}_${hex}`;
      h['X-Origin'] = location.origin;
      h['X-Goog-AuthUser'] = String(cfg('SESSION_INDEX') ?? 0);
    }
    return h;
  }

  async function innertube(endpoint, body) {
    const context = cfg('INNERTUBE_CONTEXT');
    if (!context) throw new Error('ytcfg not ready');
    const key = cfg('INNERTUBE_API_KEY');
    const res = await fetch(`/youtubei/v1/${endpoint}?prettyPrint=false${key ? '&key=' + key : ''}`, {
      method: 'POST',
      credentials: 'include',
      headers: await headers(),
      body: JSON.stringify({ context, ...body })
    });
    if (!res.ok) throw new Error(`InnerTube ${endpoint} ${res.status}`);
    return res.json();
  }

  const api = {
    track() {
      const p = realPlayer();
      if (!p) return null;
      const r = p.getPlayerResponse?.() || {};
      const d = p.getVideoData?.() || {};
      const vd = r.videoDetails || {};
      return {
        videoId: vd.videoId || d.video_id || qs('v'),
        title: vd.title || d.title || '',
        channel: vd.author || d.author || '',
        lengthSeconds: Number(vd.lengthSeconds) || p.getDuration?.() || 0,
        playlistId: d.list || qs('list') || undefined,
        isLive: !!vd.isLive
      };
    },

    cmd(name, ...args) {
      const p = player();
      if (typeof p?.[name] !== 'function') return false;
      try {
        const out = p[name](...args);
        return out === undefined ? true : out;
      } catch { return false; }
    },

    loggedIn: () => !!cfg('LOGGED_IN'),

    // Navigate with YouTube's router, falling back to a full load
    navigate({ url, videoId, playlistId, index }) {
      const app = document.querySelector('ytd-app');
      if (!app) {
        // m.youtube.com: swap the video in place so autoplay rules can't stop it
        const p = realPlayer();
        if (onWatch() && typeof p?.loadVideoById === 'function') {
          try {
            p.loadVideoById(videoId);
            history.pushState(history.state, '', url);
            return true;
          } catch {}
        }
        // Elsewhere on mobile: try the app router, else load normally
        history.pushState(history.state, '', url);
        window.dispatchEvent(new PopStateEvent('popstate', { state: history.state }));
        setTimeout(() => {
          if (realPlayer()?.getVideoData?.()?.video_id !== videoId) { console.warn('hooked: mobile navigation failed, full load'); location.assign(url); }
        }, 2500);
        return true;
      }
      const before = location.href;
      const watchEndpoint = { videoId };
      if (playlistId) watchEndpoint.playlistId = playlistId;
      if (Number.isInteger(index)) watchEndpoint.index = index;
      app.dispatchEvent(new CustomEvent('yt-navigate', {
        bubbles: true,
        composed: true,
        detail: { endpoint: { commandMetadata: { webCommandMetadata: { url, webPageType: 'WEB_PAGE_TYPE_WATCH', rootVe: 3832 } }, watchEndpoint } }
      }));
      setTimeout(() => {
        if (location.href === before) { console.warn('hooked: YouTube ignored navigation, full load'); location.assign(url); }
      }, 1500);
      return true;
    },

    async watchNext(videoId, playlistId) {
      const data = await innertube('next', playlistId ? { videoId, playlistId } : { videoId });
      const c = data.contents?.twoColumnWatchNextResults || data.contents?.singleColumnWatchNextResults || {};
      const pl = c.playlist?.playlist;
      return {
        playlist: pl ? collect(pl.contents).videos : [],
        playlistTitle: text(pl?.title),
        related: collect(c.secondaryResults || c.results).videos.filter(v => v.videoId !== videoId)
      };
    },

    async search(query) {
      const r = collect(await innertube('search', { query }));
      return { videos: r.videos.slice(0, 40), playlists: r.playlists.slice(0, 12) };
    },

    async browse(browseId) {
      const data = await innertube('browse', { browseId });
      const r = collect(data);
      r.title = text(data.metadata?.playlistMetadataRenderer?.title) || text(data.header?.playlistHeaderRenderer?.title) || text(data.header?.pageHeaderRenderer?.pageTitle);
      return r;
    }
  };

  window.addEventListener('message', async e => {
    if (e.source !== window || e.data?.source !== 'hooked-cs') return;
    const { id, method, args = [] } = e.data;
    let result = null, error = null;
    try {
      if (!Object.hasOwn(api, method)) throw new Error('Unknown method ' + method);
      result = await api[method](...args);
    } catch (err) { error = String(err?.message || err); }
    window.postMessage({ source: 'hooked-page', id, result, error }, '*');
  });
})();
