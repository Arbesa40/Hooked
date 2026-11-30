// hooked: tells music (and podcasts) apart from everything else, for Home
'use strict';

const secs = d => String(d || '').split(':').reduce((a, n) => a * 60 + (+n || 0), 0);
const lower = s => String(s || '').toLowerCase();

// Words that mark a song
const MUSIC_WORDS = /\b(official\s+(music\s+)?(video|audio|visuali[sz]er|lyric(s)?\s+video)|lyric(s)?(\s+video)?|visuali[sz]er|music\s+video|audio|ft\.?|feat\.?|featuring|remix|prod\.?\s+by|acoustic|unplugged|freestyle|cover|riddim|instrumental|dj\s+mix|mixtape|amapiano|gengetone|genge|bongo\s*flava|afrobeats?|afro\s*pop|dancehall|reggae|drill|trap|hip[\s-]?hop|r&b|rnb|gospel|worship|benga|rhumba|zouk|kizomba|singeli|arbantone|taarab|lo-?fi|playlist|nonstop|non-stop|mix)\b|\(\s*(ft|feat)\b|\bm\/v\b|\bmv\b|♪|🎵|🎶/i;
// Words that mark something else
const OTHER_WORDS = /\b(repair(s|ing)?|fix(ing)?|tutorial|how\s+to|course|lesson|explained|review|unboxing|gaming|gameplay|gamer|pubg|fortnite|minecraft|gta|valorant|warzone|call\s+of\s+duty|fifa|efootball|challenge|restoration|restor(e|ing)|wreck(ed)?|engine|vlog|prank|news|breaking|documentary|interview|trailer|highlights|goals?|match\s+day|hacking|ctf|coding|programming|recipe|cooking|mukbang|haul|diy|tips|asmr|sermon|debate|politics|parliament|reacts?|reaction|reacting|podcast|episode|ep\.?\s*\d+)\b/i;
const NEWS_CHANNELS = /\b(ntv|citizen\s*(tv|digital)|ktn|k24|kbc|nation|tuko|bbc|cnn|al\s*jazeera|sky\s+news|news)\b/i;
const MUSIC_CHANNELS = /(\s-\s*topic$|vevo$|\bmusic\b|\brecords?\b|\bentertainment\b|\bent\b|\bsounds?\b|\bbeats\b|\bstudios?\b|\bofficial\b|\btunes\b|\bmusik\b|\bmuziki\b)/i;

// Artists and channels you've played, so their new uploads always count
function knownArtists() {
  const set = new Set();
  for (const r of S.recent || []) {
    const p = parseTitle(r.title, r.channel);
    [p.artist, r.channel].forEach(n => { n = lower(n).replace(/\s*-\s*topic$|vevo$/g, '').trim(); if (n.length > 1) set.add(n); });
  }
  return set;
}

// Positive = evidence of music. Home shows only videos scoring 2 or more.
function musicScore(it, known = knownArtists()) {
  if (it.live) return -10;
  const d = secs(it.duration);
  if (it.short || (d && d < 60)) return -10;
  const title = it.title || '', channel = it.channel || '';
  const p = parseTitle(title, channel);
  let score = 0;
  if (it.artist) score += 3;                                   // Official Artist Channel badge
  if (it.fromMix) score += 3;                                  // came from a song's radio mix
  if (/\s-\s*topic$|vevo$/i.test(channel)) score += 3;
  if ([lower(p.artist), lower(channel)].some(n => known.has(n))) score += 2;
  if (MUSIC_WORDS.test(title)) score += 2;
  if (MUSIC_CHANNELS.test(channel)) score += 1;
  if (/^.+\s[-–—]\s.+$/.test(title)) score += 1;               // "Artist - Song"
  if (d >= 90 && d <= 480) score += 1;                         // song length
  // 15+ minutes: not a song, unless it's a DJ mix, nonstop or full album
  if (d > 900 && !/\b(mix(tape)?|non-?stop|playlist|full\s+album|album|medley|megamix)\b/i.test(title)) score -= 3;
  if (OTHER_WORDS.test(title)) score -= 4;
  if (NEWS_CHANNELS.test(channel)) score -= 4;
  return score;
}

// Podcasts: long talk shows and episodes
function podcastScore(it) {
  if (it.live || it.short) return -10;
  const d = secs(it.duration), title = it.title || '';
  let score = 0;
  if (/\b(podcast|episode|ep\.?\s*\d+|#\d+|full\s+episode|conversation|talk\s+show|interview|the\s+\w+\s+show)\b/i.test(title)) score += 2;
  if (/\b(podcast|show|radio|talks?)\b/i.test(it.channel || '')) score += 1;
  if (d >= 900) score += 2;
  else if (d && d < 300) score -= 2;
  if (/\b(gaming|gameplay|pubg|fortnite|repair|tutorial|unboxing|official\s+(music\s+)?video)\b/i.test(title)) score -= 3;
  return score;
}

// Split a Home list into what shows and what's hidden
function splitHome(items, kind = 'music') {
  const known = knownArtists(), keep = [], hidden = [];
  for (const it of items) {
    const ok = kind === 'podcast' ? podcastScore(it) >= 2 : musicScore(it, known) >= 2;
    (ok ? keep : hidden).push(it);
  }
  return { keep, hidden };
}
