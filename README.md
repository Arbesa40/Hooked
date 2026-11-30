<p align="center">
  <img src="icons/logo.png" alt="hooked" width="220">
</p>

<p align="center">A browser extension that turns YouTube into a clean music player.</p>

---

hooked hides the YouTube page and puts a music interface on top. Playback still comes from YouTube's own player, so nothing is downloaded or re-streamed. Turn it off and YouTube is back exactly as it was.

## Features

- **Now playing** with large cover art, a spinning record and a background tinted to the cover's colour
- **Clean titles**: "Artist - Title (Official Video)" becomes a proper title and artist
- **Player bar** with shuffle, repeat (all / one), seek, volume and a queue panel
- **Your own queue**: add any song with the queue button, or on phones search for one right in the Queue tab, and it plays before YouTube's suggestions. Queue songs mid-playlist and hooked returns to the playlist afterwards
- **Home, Search and Library** views powered by YouTube's own data, including your playlists and liked videos
- **Music-only Home**: For you is built from radio mixes of what you've played, and Home hides live streams, Shorts and non-music videos (a Show link brings them back). A Podcasts chip has its own filter. Search, Library and playlists are never filtered
- **Recent** tracks you've played
- **Lyrics** from [LRCLIB](https://lrclib.net): synced lines that follow the song (click one to jump there), with plain lyrics as a fallback
- **Media controls** on the lock screen, notification shade and keyboard media keys
- **Responsive**: sidebar on desktop, bottom tabs and a full-screen player on phones
- **Show YouTube** button to drop back to the real page for comments, sign-in and so on
- **Ad blocking (beta)**, off by default

## Install

### Desktop (Chrome, Edge, Brave, Opera, Arc)

1. Download or clone this repo.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and select the `hooked` folder.
4. Open YouTube and switch **Music mode** on from the toolbar popup, or press **Alt+Shift+M**.

### Android (Brave Nightly)

You need Brave Nightly **1.102.25 or newer**. The Play Store build may be older; if so, install `Bravearm64Universal.apk` from [Brave's GitHub releases](https://github.com/brave/brave-browser/releases).

1. Open `brave://flags/#brave-android-extensions`, set it to **Enabled** and restart Brave.
2. On your phone, open this repo on GitHub and tap **Code → Download ZIP**, then unzip it.
3. Open `brave://extensions`, turn on **Developer mode**, tap **Load unpacked** and pick the unzipped folder (the one with `manifest.json` directly inside).

GitHub's ZIP leaves out the `.git` history, so it loads quickly. Don't copy your local clone to the phone: its hidden `.git` folder makes loading slow. To update, remove hooked in `brave://extensions`, download the ZIP again and load the new folder.

Extensions on Android are still experimental in Brave. If Brave crashes when you open YouTube from a home-screen shortcut, open it in a normal tab instead.

**Alternative: custom scriptlet.** If your Brave build has no extension support, `dist/hooked.user.js` is the whole app in one file. Add it under **Settings → Shields & privacy → Content filtering → Developer mode** as a custom scriptlet named `hooked.js`, then add the filter `youtube.com##+js(user-hooked.js)`.

Then open **youtube.com/#hooked** to start. Enable Brave's background playback to keep music going with the screen off.

`dist/hooked.user.js` is also a standard userscript, so it should work in Violentmonkey or Tampermonkey (untested).

## Usage

Open **youtube.com/#hooked**, tap the floating **hooked** button, or use the popup to turn music mode on.

| Keys | Action |
| --- | --- |
| Space | Play / pause |
| Shift + N / Shift + P | Next / previous |
| ← / → | Seek 5 seconds |
| M | Mute |
| Alt + Shift + M | Toggle music mode |

## Project structure

| File | Purpose |
| --- | --- |
| `manifest.json` | Extension manifest (MV3) |
| `src/config.js` | YouTube selectors, defaults and shared state |
| `src/env.js` | Extension APIs, or the lite build's stand-ins |
| `src/utils.js` | Helpers and the bridge to `page.js` |
| `src/music.js` | Scores videos as music or podcast for Home's filter |
| `src/icons.js` / `src/template.js` | Icons, logo and UI markup |
| `src/render.js` | Rendering and the Home, Search and Library views |
| `src/lyrics.js` | Lyrics panel: LRC parsing, line sync, timing nudge and cache |
| `src/player.js` | Playback, queue, track sync and media session |
| `src/ui.js` | Modes, toasts, clicks and keyboard shortcuts |
| `src/main.js` | Builds the UI and starts hooked |
| `page.js` | Runs in YouTube's page to reach the player and InnerTube API |
| `background.js` | Cover art, dominant colour, lyrics, shortcut and badge |
| `color.js` | Colour extraction shared by the extension and lite build |
| `lrclib.js` | Lyrics lookup on LRCLIB, shared by the extension and lite build |
| `content.css` / `ui.css` | Page hiding rules / UI styles |
| `popup.html` / `popup.js` | Toolbar popup |
| `lite-shim.js` | Extension API stand-ins for the single-file build |
| `build-lite.js` | Builds `dist/hooked.user.js` |

## Development

The files in `src/` are plain scripts that share one scope and load in the order listed in `manifest.json`, so a file can only use what earlier files define. After editing any source file, rebuild the single-file version:

```
node build-lite.js
```

Code that depends on YouTube's markup or API is marked with `⚠ YouTube`. If something breaks after a YouTube update, start there.

## Known limitations

- Search, Home and Library rely on YouTube's internal API, which can change without notice.
- Ad blocking is best effort and may stop working when YouTube changes how ads are delivered.
- Lyrics come from LRCLIB's community database, so some tracks have none, and music videos with long intros may need the timing nudged with − / +.
- Tested in Chromium browsers only.

## Disclaimer

hooked is an independent project and is not affiliated with or endorsed by YouTube or Google.
