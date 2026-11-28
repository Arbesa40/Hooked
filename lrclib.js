// Lyrics lookup on LRCLIB (lrclib.net), shared by background.js and the lite build
const HOOKED_LRCLIB = 'https://lrclib.net/api';

const hookedNorm = s => String(s || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const hookedSameName = (a, b) => { a = hookedNorm(a); b = hookedNorm(b); return !!a && !!b && (a === b || a.includes(b) || b.includes(a)); };

// "Song (feat. X)" → "Song"; "Song (Remix) [Uploader]" → "Song"; "A, B & C" → "A"
const hookedNoFeat = t => t.replace(/\s*[([](?:feat|ft|with|prod)\.?\s[^)\]]*[)\]]/gi, '').replace(/\s+(?:feat|ft)\.?\s.*$/i, '').trim() || t;
const hookedNoTags = t => t.replace(/\s*\[[^\]]*\]|\s*\([^)]*\)/g, '').trim() || t;
const hookedLyricsArtist = a => a.split(/\s*,\s*|\s+&\s+|\s+x\s+|\s+(?:feat|ft)\.?\s+|\s+with\s+/i)[0].trim() || a;
const hookedChannel = c => c.replace(/\s*-\s*Topic$/i, '').replace(/\s*(?:VEVO|official|music|tv)$/gi, '').trim();
// Names after "feat." in a title: "Song (feat. A & B)" → ['A', 'B']
const hookedFeatNames = t => (t.match(/(?:feat|ft)\.?\s+([^)\]]+)/i)?.[1] || '').split(/\s*,\s*|\s+&\s+|\s+and\s+/i).map(x => x.trim()).filter(Boolean);
// A track name reduced to the song itself: tags, "feat." and artist names removed.
// "LOCATION 58 - BURUKLYN BOYZ ( Dir By AllDayAmar )" → "location 58"
function hookedCanon(name, artists) {
  let x = ` ${hookedNorm(hookedNoTags(hookedNoFeat(name)))} `;
  for (const a of artists) { const n = hookedNorm(a); if (n) x = x.split(` ${n} `).join(' '); }
  return x.trim() || hookedNorm(name);
}
// Same song: equal once reduced, or one contains the other as whole words and is most of it
function hookedSameTrack(a, b, artists) {
  a = hookedCanon(a, artists); b = hookedCanon(b, artists);
  if (a === b) return true;
  const [s, l] = a.length < b.length ? [a, b] : [b, a];
  return s.length >= 3 && ` ${l} `.includes(` ${s} `) && s.length / l.length >= 0.6;
}
const hookedUniq = list => [...new Map(list.filter(x => hookedNorm(x).length >= 2).map(x => [hookedNorm(x), x])).values()];

// GET helper: JSON on 200, null on 404, throws { status } otherwise.
// Sends an identifying header; if the browser rejects it, retries without.
function hookedLrclibGetter(headers) {
  let withHeaders = !!headers;
  return async path => {
    let res;
    try { res = await fetch(HOOKED_LRCLIB + path, withHeaders ? { headers } : {}); }
    catch (e) {
      if (!withHeaders) throw e;
      withHeaders = false;
      res = await fetch(HOOKED_LRCLIB + path);
    }
    if (res.status === 404) return null;
    if (!res.ok) throw Object.assign(new Error(`LRCLIB ${res.status}`), { status: res.status });
    return res.json();
  };
}

const hookedHasLyrics = r => !!r && (!!r.syncedLyrics || !!r.plainLyrics || !!r.instrumental);
// loose: timing may be off (length differs). guess: matched on title alone, artist unconfirmed
const hookedLyricsResult = (r, loose = false, guess = false) => ({
  id: r.id, track: r.trackName, artist: r.artistName, duration: r.duration,
  synced: r.syncedLyrics || null, plain: r.plainLyrics || null, instrumental: !!r.instrumental && !r.syncedLyrics && !r.plainLyrics, loose, guess
});

// Best lyrics for a track, or null. Prefers synced lyrics with a matching duration.
async function hookedFindLyrics({ artist = '', title = '', rawTitle = '', channel = '', duration = 0 }, getJson) {
  const d = Math.round(duration) || 0;
  const qs = o => new URLSearchParams(Object.entries(o).filter(([, v]) => v)).toString();
  const main = hookedLyricsArtist(artist), plain = hookedNoTags(hookedNoFeat(title));
  // Anyone credited counts as the artist: the parsed artist, the uploader, featured names
  const artists = hookedUniq([artist, main, hookedChannel(channel), ...hookedFeatNames(title)]);
  let fallback = null, loose = null;
  const exactTitle = new Map();

  // 1. Exact match (LRCLIB allows ±2s on duration). Many entries are stored under the
  //    video's own title, so try that first
  const pairs = hookedUniq([rawTitle && `${hookedChannel(channel) || artist}\n${rawTitle}`, `${artist}\n${title}`, `${main}\n${hookedNoFeat(title)}`, `${main}\n${plain}`]).map(p => p.split('\n'));
  for (const [a, t] of pairs) {
    const r = await getJson(`/get?${qs({ artist_name: a, track_name: t, duration: d })}`);
    if (!hookedHasLyrics(r)) continue;
    if (r.syncedLyrics || !d) return hookedLyricsResult(r);
    fallback ||= r;
  }

  // 2. Search, keeping results whose title and artist match
  const off = r => d ? Math.abs((r.duration || 0) - d) : 0;
  const rank = (x, y) => (!!y.syncedLyrics - !!x.syncedLyrics) || off(x) - off(y);
  const queries = hookedUniq([qs({ track_name: plain, artist_name: main }), qs({ track_name: plain }), qs({ q: `${main} ${plain}` })]);
  for (const query of queries) {
    const names = r => [...artists, r.artistName];
    const list = ((await getJson(`/search?${query}`)) || []).filter(r => hookedHasLyrics(r) && hookedSameTrack(r.trackName, plain, names(r)));
    const byArtist = r => artists.some(a => hookedSameName(r.artistName, a));
    const exact = r => hookedCanon(r.trackName, names(r)) === hookedCanon(plain, names(r));
    list.filter(exact).forEach(r => exactTitle.set(r.id, r));
    const good = list.filter(r => byArtist(r) && off(r) <= 4).sort(rank);
    if (good[0]?.syncedLyrics) return hookedLyricsResult(good[0]);
    fallback ||= good[0];
    // A music video can run longer than the album version: keep the nearest as a last resort
    loose ||= list.filter(r => r.syncedLyrics && byArtist(r)).sort(rank)[0];
    if (fallback && !d) break;
  }
  if (fallback?.syncedLyrics || (fallback && !loose)) return hookedLyricsResult(fallback);
  if (loose) return hookedLyricsResult(loose, true);

  // 3. Artist unconfirmed (an uploader channel, a group member): go by the exact title when
  //    only one artist has it at roughly this length, or only one artist has it at this length
  const same = [...exactTitle.values()];
  const owners = list => new Set(list.map(r => hookedNorm(r.artistName))).size;
  const within = s => same.filter(r => !d || off(r) <= s);
  const pick = owners(same) === 1 ? within(45).sort(rank)[0]
    : d && owners(within(3)) === 1 && owners(within(15)) === 1 ? within(3).sort(rank)[0] : null;
  return pick ? hookedLyricsResult(pick, off(pick) > 4, true) : null;
}

// Wraps the lookup so callers get a result, null (not found) or { error }
async function hookedLyrics(query, getJson) {
  try { return await hookedFindLyrics(query, getJson); }
  catch (e) { return { error: e?.status === 429 ? 'busy' : 'offline' }; }
}
