// ==UserScript==
// @name         hooked lite
// @namespace    hooked
// @version      1.0.0
// @description  Turns YouTube into a clean music player (single-file build of hooked)
// @match        https://www.youtube.com/*
// @match        https://m.youtube.com/*
// @run-at       document-start
// @grant        none
// ==/UserScript==
(() => {
'use strict';
if (window.top !== window || window.__hooked) return;
window.__hooked = true;
const HOOKED_UI_CSS = "/* hooked UI, loaded inside the Shadow DOM */\n:host {\n  all: initial;\n  --bg: #121212;\n  --panel: #181818;\n  --raise: #242424;\n  --hover: rgba(255, 255, 255, .07);\n  --line: rgba(255, 255, 255, .08);\n  --text: #fff;\n  --muted: #a7a7a7;\n  --accent: #1DB954;\n  --r: 12px;\n  --font: Inter, \"SF Pro Display\", \"Segoe UI Variable Display\", \"Segoe UI\", Roboto, \"Helvetica Neue\", Arial, system-ui, sans-serif;\n}\n\n*, *::before, *::after { box-sizing: border-box; }\nbutton { font: inherit; color: inherit; background: none; border: 0; padding: 0; margin: 0; cursor: pointer; text-align: inherit; -webkit-tap-highlight-color: transparent; }\nimg { display: block; }\nsvg { display: block; }\nh1, h2, h3, p { margin: 0; }\nbutton:focus-visible, input:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }\n\n/* shell */\n.app {\n  --np: #2b2b2b;\n  --on: #fff;\n  --on-muted: rgba(255, 255, 255, .72);\n  --side-w: 248px;\n  --panel-w: 340px;\n  --bar-h: 84px;\n  position: fixed;\n  inset: 0;\n  display: none;\n  pointer-events: auto;\n  grid-template-columns: var(--side-w) minmax(0, 1fr) auto;\n  grid-template-rows: minmax(0, 1fr) var(--bar-h);\n  grid-template-areas: \"side main panel\" \"bar bar bar\";\n  gap: 8px;\n  padding: 8px 8px 0;\n  background: var(--bg);\n  color: var(--text);\n  font: 14px/1.45 var(--font);\n  letter-spacing: -0.01em;\n  -webkit-font-smoothing: antialiased;\n  overflow: hidden;\n}\n:host(.on) .app { display: grid; }\n:host(.on.peek) .app { display: none; }\n\n/* sidebar */\n.side {\n  grid-area: side;\n  display: flex;\n  flex-direction: column;\n  gap: 18px;\n  min-height: 0;\n  padding: 18px 12px 12px;\n  border-radius: var(--r);\n  background: var(--panel);\n  overflow: hidden;\n}\n.brand { padding: 0 10px; color: var(--text); }\n.brand .logo { width: 150px; height: auto; }\n.brand .mark { display: none; width: 40px; height: 40px; }\n.nav { display: flex; flex-direction: column; gap: 2px; }\n.nav button {\n  display: flex;\n  align-items: center;\n  gap: 16px;\n  padding: 10px 12px;\n  border-radius: 8px;\n  color: var(--muted);\n  font-size: 15px;\n  font-weight: 700;\n  transition: color .15s, background .15s;\n}\n.nav button svg { width: 24px; height: 24px; flex: none; }\n.nav button:hover { color: var(--text); }\n.nav button.on { color: var(--text); background: var(--hover); }\n.side-lib { flex: 1; min-height: 0; overflow-y: auto; padding-top: 14px; border-top: 1px solid var(--line); scrollbar-width: thin; scrollbar-color: rgba(255,255,255,.15) transparent; }\n.side-label { margin: 0 12px 8px; color: var(--muted); font-size: 11px; font-weight: 800; letter-spacing: .1em; text-transform: uppercase; }\n.side-note { margin: 0 12px; color: var(--muted); font-size: 13px; }\n.side-item { display: flex; align-items: center; gap: 12px; width: 100%; padding: 6px 8px; border-radius: 8px; transition: background .15s; }\n.side-item:hover { background: var(--hover); }\n.side-item > span:last-child { min-width: 0; }\n.side-item img, .side-item .liked-tile { width: 44px; height: 44px; flex: none; border-radius: 6px; object-fit: cover; background: var(--raise); }\n.side-item b, .side-item small { display: block; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }\n.side-item b { font-size: 14px; font-weight: 600; }\n.side-item small { color: var(--muted); font-size: 12px; }\n.liked-tile { display: grid; place-items: center; color: #fff; background: linear-gradient(135deg, #1DB954, #0b6b30 55%, #121212); }\n.liked-tile svg { width: 40%; height: 40%; }\n\n/* main */\n.main {\n  grid-area: main;\n  position: relative;\n  min-width: 0;\n  min-height: 0;\n  border-radius: var(--r);\n  background: var(--panel);\n  overflow: hidden;\n  transition: background-color .6s;\n}\n.main::before {\n  content: \"\";\n  position: absolute;\n  inset: 0 0 auto;\n  height: 360px;\n  background: linear-gradient(180deg, color-mix(in srgb, var(--np) 65%, transparent), transparent);\n  pointer-events: none;\n  transition: background .6s;\n}\n.now-bg {\n  display: none;\n  position: absolute;\n  inset: -15%;\n  background: var(--art, none) center / cover;\n  filter: blur(80px) saturate(1.4);\n  opacity: .4;\n  pointer-events: none;\n}\n.app[data-view=\"now\"] .main { background: var(--np); }\n.app[data-view=\"now\"] .main::before { display: none; }\n.app[data-view=\"now\"] .now-bg { display: block; }\n\n.top {\n  position: absolute;\n  z-index: 3;\n  inset: 0 0 auto;\n  height: 64px;\n  display: flex;\n  align-items: center;\n  gap: 12px;\n  padding: 0 20px;\n  pointer-events: none;\n}\n.top > * { pointer-events: auto; }\n.top-brand { display: none; color: var(--text); }\n.top-brand .logo { width: 108px; height: auto; }\n.top-right { display: flex; align-items: center; gap: 8px; margin-left: auto; }\n.top .icon { background: rgba(0, 0, 0, .4); color: #fff; }\n.app[data-view=\"now\"] .top { color: var(--on); }\n.top .only-now-mobile { display: none; }\n\n.view {\n  position: absolute;\n  inset: 0;\n  display: none;\n  padding: 72px clamp(16px, 3vw, 36px) 40px;\n  overflow: hidden auto;\n  overscroll-behavior: contain;\n  scrollbar-width: thin;\n  scrollbar-color: rgba(255, 255, 255, .2) transparent;\n}\n.app[data-view=\"now\"] .view-now,\n.app[data-view=\"home\"] .view-home,\n.app[data-view=\"search\"] .view-search,\n.app[data-view=\"library\"] .view-library,\n.app[data-view=\"list\"] .view-list { display: block; }\n\n/* big type */\n.h-xl, .btab {\n  font-size: clamp(34px, 4.6vw, 64px);\n  font-weight: 800;\n  line-height: 1;\n  letter-spacing: -0.05em;\n  white-space: nowrap;\n}\n.h-xl { margin: 8px 0 22px; }\n.btabs { display: flex; align-items: baseline; gap: clamp(16px, 2.4vw, 32px); margin: 8px 0 18px; overflow-x: auto; scrollbar-width: none; }\n.btab { opacity: .28; transition: opacity .2s; }\n.btab:hover { opacity: .6; }\n.btab.on { opacity: 1; }\n.sec { margin: 28px 0 10px; font-size: 22px; font-weight: 800; letter-spacing: -0.035em; }\n.eyebrow { margin-bottom: 12px; color: var(--on-muted); font-size: 12px; font-weight: 700; letter-spacing: .12em; text-transform: uppercase; }\n\n.chips { display: flex; gap: 22px; padding: 4px 0 14px; margin-bottom: 6px; overflow-x: auto; scrollbar-width: none; }\n.chips[hidden] { display: none; }\n.chip { position: relative; flex: none; color: var(--muted); font-size: 18px; font-weight: 700; letter-spacing: -0.03em; transition: color .15s; }\n.chip sup { margin-left: 2px; font-size: 10px; font-weight: 600; opacity: .85; }\n.chip:hover, .chip.on { color: var(--text); }\n.chip.on::after { content: \"\"; position: absolute; left: 0; bottom: -6px; width: 18px; height: 3px; border-radius: 3px; background: var(--accent); }\n\n/* now playing */\n.view-now { color: var(--on); }\n.now {\n  position: relative;\n  min-height: 100%;\n  max-width: 1100px;\n  margin: 0 auto;\n  display: grid;\n  grid-template-columns: minmax(200px, .9fr) minmax(0, 1fr);\n  align-items: center;\n  gap: clamp(28px, 5vw, 80px);\n}\n.deck { position: relative; width: 100%; max-width: 480px; aspect-ratio: 1.3; }\n.sleeve {\n  position: absolute;\n  z-index: 2;\n  top: 0;\n  left: 0;\n  width: 76.9%;\n  aspect-ratio: 1;\n  border-radius: 10px;\n  overflow: hidden;\n  background: rgba(0, 0, 0, .25);\n  box-shadow: 0 28px 60px rgba(0, 0, 0, .45);\n}\n.sleeve img { width: 100%; height: 100%; object-fit: cover; }\n/* crop letterbox bars from hqdefault thumbnails */\n.app.hq .js-art, .cover img { object-view-box: inset(12.5% 0); }\n.sleeve-empty { display: none; position: absolute; inset: 0; place-items: center; color: rgba(255, 255, 255, .25); background: linear-gradient(135deg, #2a2a2a, #161616); }\n.sleeve-empty svg { width: 42%; height: 42%; }\n.app.empty .sleeve-empty { display: grid; }\n.app.empty .sleeve img, .app.empty .label { visibility: hidden; }\n.record {\n  position: absolute;\n  z-index: 1;\n  top: 3.5%;\n  left: 3%;\n  height: 93%;\n  aspect-ratio: 1;\n  border-radius: 50%;\n  transform: translateX(6%);\n  transition: transform .9s cubic-bezier(.2, .8, .2, 1);\n  filter: drop-shadow(0 16px 30px rgba(0, 0, 0, .45));\n}\n.app.playing .record { transform: translateX(34%); }\n.record::after {\n  content: \"\";\n  position: absolute;\n  inset: 0;\n  border-radius: 50%;\n  background: conic-gradient(from 20deg, transparent 0 40deg, rgba(255,255,255,.12) 60deg, transparent 80deg 220deg, rgba(255,255,255,.09) 240deg, transparent 260deg);\n  pointer-events: none;\n}\n.disc {\n  position: relative;\n  width: 100%;\n  height: 100%;\n  display: grid;\n  place-items: center;\n  border-radius: 50%;\n  background: repeating-radial-gradient(circle, #101010 0 1.5px, #1d1d1d 1.5px 3px);\n  animation: spin 3.2s linear infinite paused;\n}\n.app.playing .disc { animation-play-state: running; }\n.label { width: 38%; height: 38%; border-radius: 50%; object-fit: cover; box-shadow: 0 0 0 3px rgba(0, 0, 0, .6); }\n.disc::after { content: \"\"; position: absolute; inset: 0; margin: auto; width: 4.5%; height: 4.5%; border-radius: 50%; background: var(--np); }\n@keyframes spin { to { transform: rotate(360deg); } }\n\n.now-meta { min-width: 0; container-type: inline-size; }\n.now-title {\n  display: -webkit-box;\n  -webkit-box-orient: vertical;\n  -webkit-line-clamp: 3;\n  overflow: hidden;\n  overflow-wrap: break-word;\n  font-size: clamp(30px, 16cqi, 84px);\n  font-weight: 800;\n  line-height: .98;\n  letter-spacing: -0.05em;\n}\n.now-artist { margin-top: 14px; color: var(--on-muted); font-size: clamp(16px, 1.6vw, 22px); font-weight: 600; }\n.now-ctrls { display: none; margin-top: 26px; }\n.now-extra { display: flex; justify-content: space-between; margin-top: 10px; }\n\n/* icon buttons & controls */\n.icon {\n  position: relative;\n  flex: none;\n  width: 36px;\n  height: 36px;\n  display: grid;\n  place-items: center;\n  border-radius: 50%;\n  color: var(--muted);\n  transition: color .15s, transform .15s, background .15s, opacity .15s;\n}\n.icon svg { width: 20px; height: 20px; }\n.icon:hover { color: var(--text); transform: scale(1.06); }\n.icon:active { transform: scale(.94); }\n.play { width: 40px; height: 40px; color: #000; background: var(--text); }\n.play svg { width: 18px; height: 18px; }\n.play:hover { color: #000; }\n.app.playing [data-act=\"toggle\"] .i-play,\n.app:not(.playing) [data-act=\"toggle\"] .i-pause,\n.app[data-repeat=\"one\"] .i-rep,\n.app:not([data-repeat=\"one\"]) .i-rep1,\n.app:not([data-vol=\"high\"]) .i-vhigh,\n.app:not([data-vol=\"low\"]) .i-vlow,\n.app:not([data-vol=\"mute\"]) .i-vmute { display: none; }\n\n.app.shuffle [data-act=\"shuffle\"],\n.app:not([data-repeat=\"off\"]) [data-act=\"repeat\"],\n.app.panel-open[data-panel=\"queue\"] [data-act=\"queue\"],\n.app.panel-open[data-panel=\"lyrics\"] [data-act=\"lyrics\"] { color: var(--accent); }\n.app.shuffle [data-act=\"shuffle\"]::after,\n.app:not([data-repeat=\"off\"]) [data-act=\"repeat\"]::after,\n.app.panel-open[data-panel=\"queue\"] [data-act=\"queue\"]::after,\n.app.panel-open[data-panel=\"lyrics\"] [data-act=\"lyrics\"]::after {\n  content: \"\";\n  position: absolute;\n  bottom: 0;\n  left: 50%;\n  width: 4px;\n  height: 4px;\n  margin-left: -2px;\n  border-radius: 50%;\n  background: currentColor;\n}\n\n.ctrls { display: flex; align-items: center; gap: 14px; }\n.seekrow { display: flex; align-items: center; gap: 10px; width: 100%; color: var(--muted); font-size: 11px; font-variant-numeric: tabular-nums; }\n.seekrow span { min-width: 40px; }\n.t-cur { text-align: right; }\n\ninput[type=\"range\"] {\n  --p: 0%;\n  --fill: var(--text);\n  --rest: rgba(255, 255, 255, .25);\n  -webkit-appearance: none;\n  appearance: none;\n  width: 100%;\n  height: 18px;\n  margin: 0;\n  background: transparent;\n  cursor: pointer;\n}\ninput[type=\"range\"]::-webkit-slider-runnable-track { height: 4px; border-radius: 4px; background: linear-gradient(90deg, var(--fill) var(--p), var(--rest) var(--p)); }\ninput[type=\"range\"]::-moz-range-track { height: 4px; border-radius: 4px; background: linear-gradient(90deg, var(--fill) var(--p), var(--rest) var(--p)); }\ninput[type=\"range\"]::-webkit-slider-thumb { -webkit-appearance: none; width: 12px; height: 12px; margin-top: -4px; border-radius: 50%; background: #fff; box-shadow: 0 2px 6px rgba(0,0,0,.4); opacity: 0; transition: opacity .15s; }\ninput[type=\"range\"]::-moz-range-thumb { width: 12px; height: 12px; border: 0; border-radius: 50%; background: #fff; opacity: 0; }\ninput[type=\"range\"]:hover, input[type=\"range\"]:focus-visible { --fill: var(--accent); }\ninput[type=\"range\"]:hover::-webkit-slider-thumb, input[type=\"range\"]:focus-visible::-webkit-slider-thumb { opacity: 1; }\ninput[type=\"range\"]:hover::-moz-range-thumb { opacity: 1; }\ninput[type=\"range\"]:disabled { cursor: not-allowed; opacity: .5; }\n\n/* controls on the coloured now playing background */\n.view-now .icon { color: var(--on); opacity: .75; }\n.view-now .icon:hover { opacity: 1; }\n.view-now .play { color: var(--np); background: var(--on); opacity: 1; }\n.view-now .seekrow { color: var(--on-muted); }\n.view-now input[type=\"range\"] { --fill: var(--on); --rest: color-mix(in srgb, var(--on) 25%, transparent); }\n.app.shuffle .view-now [data-act=\"shuffle\"],\n.app:not([data-repeat=\"off\"]) .view-now [data-act=\"repeat\"] { color: var(--on); opacity: 1; }\n\n/* buffering ring around play/pause */\n.app.buffering [data-act=\"toggle\"]::after {\n  content: \"\";\n  position: absolute;\n  inset: -4px;\n  border: 2px solid transparent;\n  border-top-color: var(--accent);\n  border-radius: 50%;\n  animation: spin .8s linear infinite;\n}\n.view-now [data-act=\"toggle\"]::after { border-top-color: var(--on); }\n.app.buffering .disc { animation-play-state: paused; }\n\n/* pills */\n.pill {\n  display: inline-flex;\n  align-items: center;\n  gap: 8px;\n  height: 34px;\n  padding: 0 14px;\n  border-radius: 999px;\n  color: #fff;\n  background: rgba(0, 0, 0, .4);\n  font-size: 13px;\n  font-weight: 700;\n  white-space: nowrap;\n  transition: background .15s, transform .15s;\n}\n.pill svg { width: 18px; height: 18px; }\n.pill:hover { background: rgba(0, 0, 0, .6); transform: scale(1.03); }\n.pill.accent { color: #000; background: var(--accent); }\n.pill.solid { color: #000; background: var(--text); }\n\n/* covers carousel */\n.covers { display: flex; margin: 0 -8px 4px; padding: 18px 8px 30px; overflow-x: auto; scroll-snap-type: x proximity; scrollbar-width: none; }\n.cover {\n  position: relative;\n  flex: none;\n  width: clamp(150px, 17vw, 220px);\n  aspect-ratio: 1;\n  margin-right: -22px;\n  border-radius: 10px;\n  overflow: hidden;\n  background: var(--raise);\n  box-shadow: 0 14px 30px rgba(0, 0, 0, .5);\n  transform: rotate(var(--rot));\n  transition: transform .25s ease, box-shadow .25s;\n  scroll-snap-align: start;\n}\n.cover:hover, .cover:focus-visible { z-index: 5; transform: rotate(0) translateY(-8px) scale(1.04); box-shadow: 0 22px 40px rgba(0, 0, 0, .6); }\n.cover img { width: 100%; height: 100%; object-fit: cover; }\n.cover-cap { position: absolute; inset: auto 0 0; padding: 34px 12px 10px; text-align: left; background: linear-gradient(transparent, rgba(0, 0, 0, .85)); }\n.cover-cap b { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; font-size: 15px; font-weight: 800; line-height: 1.15; letter-spacing: -0.03em; }\n.cover-cap span { display: block; overflow: hidden; color: rgba(255, 255, 255, .75); font-size: 12px; white-space: nowrap; text-overflow: ellipsis; }\n.cover-play, .card-play {\n  position: absolute;\n  top: 10px;\n  right: 10px;\n  width: 42px;\n  height: 42px;\n  display: grid;\n  place-items: center;\n  border-radius: 50%;\n  color: #000;\n  background: var(--accent);\n  box-shadow: 0 8px 16px rgba(0, 0, 0, .35);\n  opacity: 0;\n  transform: translateY(6px);\n  transition: opacity .2s, transform .2s;\n}\n.cover-play svg, .card-play svg { width: 18px; height: 18px; }\n.cover:hover .cover-play, .card:hover .card-play { opacity: 1; transform: none; }\n\n/* track rows */\n.tracks { display: flex; flex-direction: column; gap: 2px; }\n.row {\n  display: grid;\n  grid-template-columns: 28px 48px minmax(0, 1fr) 32px auto;\n  align-items: center;\n  gap: 14px;\n  width: 100%;\n  padding: 8px 12px;\n  border-radius: 8px;\n  text-align: left;\n  transition: background .15s;\n}\n.row:hover { background: var(--hover); }\n.row-n { display: flex; justify-content: flex-end; color: var(--muted); font-variant-numeric: tabular-nums; }\n.row-art { width: 48px; height: 48px; border-radius: 6px; object-fit: cover; background: var(--raise); }\n.row-text { min-width: 0; }\n.row-title, .row-artist { display: block; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }\n.row-title { font-size: 15px; font-weight: 600; }\n.row-artist { color: var(--muted); font-size: 13px; }\n.row-dur { color: var(--muted); font-size: 13px; font-variant-numeric: tabular-nums; }\n/* add to / remove from queue: shows on hover, always on touch screens */\n.row-act { width: 32px; height: 32px; display: grid; place-items: center; border-radius: 50%; color: var(--muted); opacity: 0; transition: opacity .15s, color .15s, background .15s; }\n.row-act svg { width: 18px; height: 18px; }\n.row:hover .row-act, .row:focus-visible .row-act { opacity: 1; }\n.row-act:hover { color: var(--text); background: rgba(255, 255, 255, .1); }\n.cover-add { position: absolute; top: 10px; left: 10px; width: 34px; height: 34px; display: grid; place-items: center; border-radius: 50%; color: #fff; background: rgba(0, 0, 0, .55); opacity: 0; transition: opacity .2s, background .15s; }\n.cover-add svg { width: 17px; height: 17px; }\n.cover:hover .cover-add, .cover:focus-visible .cover-add { opacity: 1; }\n.cover-add:hover { background: rgba(0, 0, 0, .8); }\n@media (hover: none) { .row-act, .cover-add { opacity: 1; } }\n.row.cur .row-title { color: var(--accent); }\n.eq { display: none; align-items: flex-end; gap: 2px; height: 14px; }\n.eq i { width: 3px; height: 30%; border-radius: 1px; background: var(--accent); animation: eq .9s ease-in-out infinite; }\n.eq i:nth-child(2) { animation-delay: -.3s; }\n.eq i:nth-child(3) { animation-delay: -.6s; }\n.app:not(.playing) .eq i { animation-play-state: paused; }\n.row.cur .num { display: none; }\n.row.cur .eq { display: flex; }\n@keyframes eq { 0%, 100% { height: 30%; } 50% { height: 100%; } }\n\n/* cards, tiles, search */\n.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(160px, 1fr)); gap: 18px; }\n.card { position: relative; min-width: 0; padding: 12px; border-radius: 10px; text-align: left; background: rgba(255, 255, 255, .03); transition: background .2s; }\n.card:hover { background: rgba(255, 255, 255, .08); }\n.card-img { position: relative; display: block; aspect-ratio: 1; margin-bottom: 10px; border-radius: 8px; overflow: hidden; background: var(--raise); box-shadow: 0 8px 24px rgba(0, 0, 0, .4); }\n.card-img img, .card-img .liked-tile { width: 100%; height: 100%; object-fit: cover; }\n.card-play { top: auto; bottom: 8px; }\n.card b, .card small { display: block; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }\n.card b { font-weight: 700; }\n.card small { color: var(--muted); font-size: 13px; }\n\n.tiles { display: grid; grid-template-columns: repeat(auto-fill, minmax(170px, 1fr)); gap: 16px; }\n.tile {\n  position: relative;\n  aspect-ratio: 1.6;\n  padding: 14px;\n  border-radius: 10px;\n  overflow: hidden;\n  color: var(--fg);\n  background: var(--c);\n  font-size: 22px;\n  font-weight: 800;\n  letter-spacing: -0.04em;\n  text-align: left;\n  vertical-align: top;\n  transition: transform .2s;\n  display: flex;\n  align-items: flex-start;\n}\n.tile:hover { transform: scale(1.03); }\n.tile::after {\n  content: \"\";\n  position: absolute;\n  right: -18px;\n  bottom: -18px;\n  width: 84px;\n  height: 84px;\n  border-radius: 50%;\n  background: radial-gradient(circle, rgba(255,255,255,.5) 0 6%, transparent 7%), repeating-radial-gradient(circle, rgba(0,0,0,.45) 0 2px, rgba(0,0,0,.28) 2px 4px);\n  box-shadow: -6px -6px 20px rgba(0, 0, 0, .25);\n}\n\n.search {\n  display: flex;\n  align-items: center;\n  gap: 10px;\n  max-width: 540px;\n  height: 50px;\n  margin-bottom: 18px;\n  padding: 0 18px;\n  border: 2px solid transparent;\n  border-radius: 999px;\n  background: var(--raise);\n  transition: border-color .15s, background .15s;\n}\n.search:hover { background: #2a2a2a; }\n.search:focus-within { border-color: var(--text); }\n.search > span { flex: none; width: 22px; height: 22px; color: var(--muted); }\n.search > span svg { width: 100%; height: 100%; }\n.search input { flex: 1; min-width: 0; height: 100%; border: 0; outline: 0; color: var(--text); background: none; font: 600 16px var(--font); }\n.search input::placeholder { color: var(--muted); font-weight: 500; }\n\n/* playlist detail */\n.list-head { display: flex; align-items: flex-end; gap: 24px; margin: 8px 0 22px; }\n.list-cover { flex: none; width: clamp(120px, 18vw, 220px); aspect-ratio: 1; border-radius: 10px; object-fit: cover; background: var(--raise); box-shadow: 0 20px 50px rgba(0, 0, 0, .5); }\n.list-info { min-width: 0; }\n.list-info .eyebrow { color: var(--muted); }\n.list-title { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; margin: 4px 0 8px; white-space: normal; }\n.list-meta { color: var(--muted); font-weight: 600; }\n.list-actions { display: flex; align-items: center; gap: 16px; margin-bottom: 18px; }\n.big-play { width: 56px; height: 56px; display: grid; place-items: center; border-radius: 50%; color: #000; background: var(--accent); transition: transform .15s, filter .15s; }\n.big-play svg { width: 24px; height: 24px; }\n.big-play:hover { transform: scale(1.05); filter: brightness(1.08); }\n\n/* queue / lyrics panel */\n.panel {\n  grid-area: panel;\n  width: var(--panel-w);\n  min-height: 0;\n  display: none;\n  flex-direction: column;\n  border-radius: var(--r);\n  background: var(--panel);\n  overflow: hidden;\n}\n.app.panel-open .panel { display: flex; }\n.panel-head { display: flex; align-items: center; justify-content: space-between; padding: 14px 12px 8px 18px; }\n.ptabs { display: flex; gap: 18px; }\n.ptab { font-size: 20px; font-weight: 800; letter-spacing: -0.035em; opacity: .3; transition: opacity .15s; }\n.ptab:hover { opacity: .65; }\n.app[data-panel=\"queue\"] .ptab[data-panel=\"queue\"], .app[data-panel=\"lyrics\"] .ptab[data-panel=\"lyrics\"] { opacity: 1; }\n.app[data-panel=\"queue\"] .pb-lyrics, .app[data-panel=\"lyrics\"] .pb-queue { display: none; }\n.panel-body { flex: 1; min-height: 0; overflow-y: auto; padding: 4px 8px 20px; scrollbar-width: thin; scrollbar-color: rgba(255,255,255,.15) transparent; }\n.plabel { margin: 12px 10px 6px; color: var(--muted); font-size: 13px; font-weight: 700; }\n.panel .row { grid-template-columns: 44px minmax(0, 1fr) 32px auto; gap: 10px; padding: 6px 10px; }\n/* queue tab search: phones only (see the phone section below) */\n.q-search, .q-results { display: none !important; }\n.q-main[hidden] { display: block; }\n.q-search { height: 42px; margin: 6px 4px 6px; padding: 0 6px 0 14px; }\n.q-search > span { width: 18px; height: 18px; }\n.q-search input { font-size: 14px; }\n.q-search input::-webkit-search-cancel-button { display: none; }\n.q-search-clear { flex: none; width: 30px; height: 30px; display: none; place-items: center; border-radius: 50%; color: var(--muted); }\n.q-search-clear svg { width: 16px; height: 16px; }\n.q-search-clear:hover { color: var(--text); background: var(--hover); }\n.q-search.has-text .q-search-clear { display: grid; }\n.q-results .row { cursor: copy; }\n.row-act .i-check, .cover-add .i-check { display: none; }\n.q-mine-head { display: flex; align-items: center; justify-content: space-between; }\n.q-mine-head small { margin-left: 6px; font-weight: 500; }\n.q-clear { padding: 4px 10px; border-radius: 999px; color: var(--muted); font-size: 12px; font-weight: 700; }\n.q-clear:hover { color: var(--text); background: var(--hover); }\n/* how many songs you've queued, on the queue button */\n[data-act=\"queue\"] { position: relative; }\n[data-act=\"queue\"]:not([data-count=\"\"])[data-count]::before { content: attr(data-count); position: absolute; top: 0; right: -2px; min-width: 16px; height: 16px; padding: 0 4px; border-radius: 8px; color: #000; background: var(--accent); font-size: 10px; font-weight: 800; line-height: 16px; text-align: center; }\n.panel .row-art { width: 44px; height: 44px; }\n.lyrics-empty { height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; padding: 30px; color: var(--muted); text-align: center; }\n.lyrics-empty svg { width: 44px; height: 44px; color: var(--accent); }\n.lyrics-empty h3 { margin-top: 6px; color: var(--text); font-size: 20px; letter-spacing: -0.035em; }\n.lyrics-empty .pill { margin-top: 10px; color: var(--text); text-decoration: none; }\n\n/* lyrics: the panel takes on the cover colour */\n.app[data-panel=\"lyrics\"] .panel { --ly-bg: color-mix(in srgb, var(--np) 40%, #121212); background: var(--ly-bg); transition: background .4s; }\n.pb-lyrics { position: relative; padding: 0 20px; scrollbar-color: rgba(255,255,255,.25) transparent; }\n.ly { display: flex; flex-direction: column; gap: 2px; padding: 10px 0 24px; }\n.ly-synced { padding-bottom: 45%; }\n.ly-line { padding: 5px 0; color: rgba(255, 255, 255, .42); font-size: 22px; font-weight: 800; line-height: 1.3; letter-spacing: -0.02em; overflow-wrap: anywhere; transition: color .25s; }\n.ly-line.past { color: rgba(255, 255, 255, .68); }\n.ly-line.on { color: #fff; }\n.ly-line:hover { color: rgba(255, 255, 255, .88); }\n.ly-line.gap { font-size: 18px; }\n.ly-plain p { margin-bottom: 18px; color: rgba(255, 255, 255, .88); font-size: 18px; font-weight: 700; line-height: 1.5; white-space: pre-line; overflow-wrap: anywhere; }\n.ly-plain .ly-note, .ly-note { margin: 4px 0 12px; color: rgba(255, 255, 255, .62); font-size: 12.5px; font-weight: 500; line-height: 1.4; }\n.ly-loading { padding-top: 8px; }\n.ly-foot { position: sticky; bottom: 0; display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 18px 0 14px; color: rgba(255, 255, 255, .7); font-size: 12px; background: linear-gradient(transparent, var(--ly-bg, var(--panel)) 45%); }\n.ly-foot a { color: inherit; font-weight: 700; }\n.ly-off { display: flex; align-items: center; gap: 6px; }\n.ly-off button { width: 26px; height: 26px; display: grid; place-items: center; border-radius: 50%; background: rgba(255, 255, 255, .12); font-size: 16px; font-weight: 700; line-height: 1; }\n.ly-off button:hover { background: rgba(255, 255, 255, .22); }\n.ly-off-v { min-width: 42px; text-align: center; font-variant-numeric: tabular-nums; }\n\n/* player bar */\n.bar {\n  grid-area: bar;\n  position: relative;\n  display: grid;\n  grid-template-columns: minmax(0, 1fr) minmax(300px, 680px) minmax(0, 1fr);\n  align-items: center;\n  gap: 16px;\n  min-width: 0;\n  padding: 0 8px;\n}\n.bar-left { display: flex; align-items: center; gap: 12px; min-width: 0; cursor: pointer; }\n.bar-art { flex: none; width: 56px; height: 56px; border-radius: 6px; object-fit: cover; background: var(--raise); box-shadow: 0 4px 12px rgba(0, 0, 0, .4); }\n.app.empty .bar-art { visibility: hidden; }\n.bar-text { display: flex; flex-direction: column; min-width: 0; }\n.bar-title, .bar-artist { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }\n.bar-title { font-size: 14px; font-weight: 700; }\n.bar-left:hover .bar-title { text-decoration: underline; }\n.bar-artist { color: var(--muted); font-size: 12px; }\n.ad-pill { display: none; flex: none; padding: 2px 8px; border-radius: 4px; color: #000; background: #FFD23F; font-size: 11px; font-weight: 800; }\n.app.ad .ad-pill { display: inline-block; }\n.ad-only { display: none; }\n.app.ad .ad-only { display: inline-flex; color: #000; background: #FFD23F; height: 30px; }\n.bar-center { display: flex; flex-direction: column; align-items: center; gap: 2px; min-width: 0; }\n.bar-right { display: flex; align-items: center; justify-content: flex-end; gap: 4px; }\n.bar-right .vol { width: clamp(80px, 9vw, 120px); }\n.mini-prog { display: none; }\n.tabbar { display: none; }\n\n/* settings menu */\n.menu {\n  position: absolute;\n  z-index: 10;\n  top: 58px;\n  right: 16px;\n  display: none;\n  width: 268px;\n  padding: 6px;\n  border-radius: 12px;\n  color: var(--text);\n  background: #282828;\n  box-shadow: 0 16px 40px rgba(0, 0, 0, .5);\n}\n.app.menu-open .menu { display: block; }\n.app.menu-open [data-act=\"menu\"] { color: #fff; background: rgba(0, 0, 0, .7); }\n.menu-item { display: flex; align-items: center; gap: 12px; width: 100%; padding: 12px; border-radius: 8px; font-size: 14px; font-weight: 600; text-align: left; transition: background .15s; }\n.menu-item:hover { background: var(--hover); }\n.menu-item > span:not(.toggle) { flex: 1; }\n.menu-item svg { flex: none; width: 18px; height: 18px; color: var(--muted); }\n.toggle { position: relative; flex: none; width: 36px; height: 20px; border-radius: 999px; background: #535353; transition: background .2s; }\n.toggle::after { content: \"\"; position: absolute; top: 2px; left: 2px; width: 16px; height: 16px; border-radius: 50%; background: #fff; transition: transform .2s; }\n.app.fab-on .toggle-fab, .app.ads-on .toggle-ads { background: var(--accent); }\n.app.fab-on .toggle-fab::after, .app.ads-on .toggle-ads::after { transform: translateX(16px); }\n.menu-item small { margin-left: 4px; padding: 1px 6px; border-radius: 4px; color: var(--muted); background: var(--raise); font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: .04em; }\n.menu-note { margin: 4px 12px 8px; padding-top: 10px; border-top: 1px solid var(--line); color: var(--muted); font-size: 12px; line-height: 1.45; }\n.menu-note b { color: var(--text); font-weight: 600; }\n\n/* toast, fab, peek */\n.toast {\n  position: fixed;\n  z-index: 50;\n  left: 50%;\n  bottom: calc(var(--bar-h) + 18px);\n  display: flex;\n  align-items: center;\n  gap: 12px;\n  min-width: 240px;\n  max-width: min(440px, calc(100vw - 32px));\n  min-height: 52px;\n  padding: 8px 8px 8px 18px;\n  border-radius: var(--r);\n  color: var(--text);\n  background: rgba(36, 36, 36, .94);\n  -webkit-backdrop-filter: blur(18px) saturate(1.4);\n  backdrop-filter: blur(18px) saturate(1.4);\n  box-shadow: 0 16px 40px rgba(0, 0, 0, .55), inset 0 0 0 1px rgba(255, 255, 255, .1);\n  font: 600 14px/1.3 var(--font);\n  letter-spacing: -0.01em;\n  opacity: 0;\n  transform: translate(-50%, 16px) scale(.98);\n  pointer-events: none;\n  transition: opacity .2s, transform .25s cubic-bezier(.2, .9, .3, 1.2);\n}\n.toast.show { opacity: 1; transform: translate(-50%, 0) scale(1); pointer-events: auto; }\n.toast.has-art { padding-left: 8px; }\n.toast-art { display: none; flex: none; width: 38px; height: 38px; border-radius: 6px; object-fit: cover; background: var(--raise); box-shadow: 0 4px 10px rgba(0, 0, 0, .4); }\n.toast.has-art .toast-art { display: block; }\n.toast-text { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px; }\n.toast-title { overflow: hidden; font-weight: 800; white-space: nowrap; text-overflow: ellipsis; }\n.toast-title:empty { display: none; }\n.toast-title:not(:empty) + .toast-msg { color: var(--muted); font-size: 12.5px; font-weight: 600; }\n.toast-btn { flex: none; padding: 8px 16px; border-radius: 999px; color: #000; background: var(--accent); font-size: 13px; font-weight: 800; transition: transform .15s, filter .15s; }\n.toast-btn:hover { filter: brightness(1.08); transform: scale(1.04); }\n.toast-btn:active { transform: scale(.97); }\n.toast-btn:empty { display: none; }\n.toast:not(:has(.toast-btn:not(:empty))) { padding-right: 18px; }\n\n.fab {\n  position: fixed;\n  left: 16px;\n  bottom: 16px;\n  display: none;\n  align-items: center;\n  gap: 8px;\n  height: 46px;\n  padding: 0 18px 0 8px;\n  border-radius: 999px;\n  color: #fff;\n  background: #121212;\n  box-shadow: 0 8px 24px rgba(0, 0, 0, .35), inset 0 0 0 1px rgba(255, 255, 255, .12);\n  font: 800 15px/1 var(--font);\n  letter-spacing: -0.02em;\n  pointer-events: auto;\n  transition: transform .15s;\n}\n.fab:hover { transform: translateY(-2px); }\n.fab-mark { width: 32px; height: 32px; display: grid; place-items: center; border-radius: 50%; color: #000; background: var(--accent); }\n.fab-mark svg { width: 20px; height: 20px; }\n:host(.fab-on:not(.on)) .fab { display: flex; }\n\n.peekbar {\n  position: fixed;\n  top: 12px;\n  left: 50%;\n  display: none;\n  align-items: center;\n  gap: 12px;\n  padding: 6px 6px 6px 16px;\n  border-radius: 999px;\n  color: #fff;\n  background: #121212;\n  box-shadow: 0 10px 30px rgba(0, 0, 0, .4);\n  font: 600 13px var(--font);\n  transform: translateX(-50%);\n  pointer-events: auto;\n}\n:host(.on.peek) .peekbar { display: flex; }\n\n/* loading & empty */\n.skel { display: grid; gap: 10px; }\n.skel i { height: 56px; border-radius: 8px; background: linear-gradient(90deg, #1f1f1f 0, #2a2a2a 40%, #1f1f1f 80%) 0 0 / 300% 100%; animation: shimmer 1.2s linear infinite; }\n@keyframes shimmer { from { background-position: 100% 0; } to { background-position: 0 0; } }\n.empty { padding: 48px 16px; color: var(--muted); text-align: center; }\n.empty b { display: block; margin-bottom: 6px; color: var(--text); font-size: 20px; letter-spacing: -0.03em; }\n.empty .pill { margin-top: 16px; }\n/* Home: what the music filter left out */\n.home-hidden { display: flex; align-items: center; justify-content: center; gap: 12px; margin: 22px 0 8px; padding: 14px; border-top: 1px solid var(--line); color: var(--muted); font-size: 13px; font-weight: 600; }\n\n/* tablet */\n@media (min-width: 761px) and (max-width: 1100px) {\n  .app { --side-w: 76px; }\n  .side { align-items: center; padding: 18px 8px; }\n  .brand { padding: 0; }\n  .brand .logo, .nav button span, .side-lib { display: none; }\n  .brand .mark { display: block; }\n  .nav button { justify-content: center; padding: 12px; }\n  .panel { position: absolute; z-index: 20; top: 8px; right: 8px; bottom: var(--bar-h); box-shadow: -20px 0 60px rgba(0, 0, 0, .6); }\n  .bar { grid-template-columns: minmax(0, 1fr) minmax(260px, 2fr) auto; }\n  .bar-right .vol { width: 80px; }\n  .now { grid-template-columns: minmax(200px, 380px) minmax(0, 1fr); }\n}\n\n/* mobile */\n@media (max-width: 760px) {\n  .app {\n    --bar-h: 64px;\n    grid-template-columns: minmax(0, 1fr);\n    grid-template-rows: minmax(0, 1fr) auto auto;\n    grid-template-areas: \"main\" \"bar\" \"tabbar\";\n    gap: 0;\n    padding: 0;\n    background: var(--panel);\n  }\n  .side { display: none; }\n  .main { border-radius: 0; }\n  .top { height: 56px; padding: 0 12px; padding-top: env(safe-area-inset-top); }\n  .top-brand { display: block; }\n  .app[data-view=\"now\"] .top-brand { display: none; }\n  .app[data-view=\"now\"] .top .only-now-mobile { display: grid; }\n  .top .pill { width: 36px; padding: 0; justify-content: center; }\n  .top .pill span { display: none; }\n  .top-right > [data-act=\"exit\"] { display: none; }\n  .menu { right: 12px; top: 52px; }\n  .view { padding: 60px 16px 24px; }\n\n  .now { grid-template-columns: minmax(0, 1fr); align-content: start; gap: 22px; padding-top: 4px; }\n  .deck { width: 100%; max-width: calc((100dvh - 360px) * 1.3); margin: 0 auto; }\n  .now-title { -webkit-line-clamp: 2; font-size: clamp(28px, 11cqi, 44px); }\n  .now-artist { margin-top: 8px; font-size: 16px; }\n  .now-ctrls { display: block; }\n  .now-ctrls input[type=\"range\"] { height: 24px; }\n  .now-ctrls input[type=\"range\"]::-webkit-slider-thumb { opacity: 1; background: var(--on); }\n  .ctrls.big { justify-content: space-between; margin-top: 6px; }\n  .ctrls.big .icon { width: 48px; height: 48px; }\n  .ctrls.big .icon svg { width: 24px; height: 24px; }\n  .ctrls.big .play { width: 68px; height: 68px; }\n  .ctrls.big .play svg { width: 28px; height: 28px; }\n\n  .bar {\n    grid-template-columns: minmax(0, 1fr) auto;\n    gap: 8px;\n    height: 58px;\n    margin: 0 8px 4px;\n    padding: 0 6px;\n    border-radius: 10px;\n    background: color-mix(in srgb, var(--np) 70%, #000);\n    overflow: hidden;\n  }\n  .app[data-view=\"now\"] .bar { display: none; }\n  .bar-art { width: 44px; height: 44px; }\n  .bar .seekrow, .bar-right, .bar [data-act=\"shuffle\"], .bar [data-act=\"repeat\"], .bar [data-act=\"prev\"] { display: none; }\n  .bar .ctrls { gap: 2px; }\n  .bar .icon { width: 44px; height: 44px; color: var(--text); }\n  .bar .play { background: none; color: var(--text); }\n  .bar .play svg, .bar .icon svg { width: 24px; height: 24px; }\n  .mini-prog { position: absolute; left: 8px; right: 8px; bottom: 0; display: block; height: 2px; border-radius: 2px; background: rgba(255, 255, 255, .2); overflow: hidden; }\n  .mini-prog::after { content: \"\"; position: absolute; inset: 0 auto 0 0; width: var(--prog, 0%); background: var(--text); }\n\n  .tabbar { grid-area: tabbar; display: flex; justify-content: space-around; padding: 6px 4px calc(6px + env(safe-area-inset-bottom)); background: var(--bg); }\n  .tabbar button { flex: 1; display: flex; flex-direction: column; align-items: center; gap: 3px; padding: 4px; color: var(--muted); font-size: 10.5px; font-weight: 600; }\n  .tabbar svg { width: 24px; height: 24px; }\n  .tabbar button.on { color: var(--text); }\n\n  .panel { position: absolute; z-index: 30; inset: 0; width: auto; border-radius: 0; padding-top: env(safe-area-inset-top); }\n  .ly-line { font-size: 24px; }\n  /* queue tab search */\n  .q-search { display: flex !important; }\n  .q-results:not([hidden]) { display: block !important; }\n  .q-main[hidden] { display: none; }\n  /* added to the queue: the add button turns into a tick */\n  .row.added .row-act, .cover.added .cover-add { opacity: 1; color: var(--accent); }\n  .row.added .row-act .i-add, .cover.added .cover-add .i-add { display: none; }\n  .row.added .row-act .i-check, .cover.added .cover-add .i-check { display: block; }\n  .ly-foot { padding-bottom: calc(14px + env(safe-area-inset-bottom)); }\n  .row { grid-template-columns: 22px 44px minmax(0, 1fr) 32px auto; gap: 10px; padding: 8px 6px; }\n  .row-art { width: 44px; height: 44px; }\n  .cover { width: 150px; }\n  .grid { grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 12px; }\n  .card { padding: 8px; }\n  .tiles { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }\n  .tile { font-size: 19px; }\n  .search { height: 46px; }\n  .list-head { flex-direction: column; align-items: flex-start; }\n  .toast { bottom: calc(var(--bar-h) + 76px); }\n  .fab { bottom: 72px; }\n  .cover-play, .card-play { opacity: 1; transform: none; }\n}\n\n@media (prefers-reduced-motion: reduce) {\n  .disc, .eq i, .skel i { animation: none; }\n  .toast { transition: opacity .2s; }\n  .ly-line { transition: none; }\n  .record { transition: none; }\n}\n";
const HOOKED_PAGE_CSS = "/* hooked: hides YouTube's layout with CSS only */\n#hooked-root {\n  position: fixed !important;\n  inset: 0 !important;\n  z-index: 2147483646 !important;\n  pointer-events: none !important;\n  display: block !important;\n}\n\n#hooked-root:not(.ready) {\n  visibility: hidden !important;\n}\n\nhtml.hooked-on:not(.hooked-peek) {\n  background: #121212 !important;\n  overflow: hidden !important;\n}\n\n/* ⚠ YouTube: hide body; the video keeps playing */\nhtml.hooked-on:not(.hooked-peek) body {\n  visibility: hidden !important;\n  overflow: hidden !important;\n}\n";
// Colour helpers shared by background.js and the lite build
const hookedHex = (r, g, b) => '#' + [r, g, b].map(v => Math.round(v).toString(16).padStart(2, '0')).join('');

// Dominant, preferably saturated, colour from RGBA pixels
function hookedColor(data) {
  const buckets = new Map();
  let ar = 0, ag = 0, ab = 0, n = 0;
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i], g = data[i + 1], b = data[i + 2];
    ar += r; ag += g; ab += b; n++;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    const light = (max + min) / 510;
    if (light < 0.1 || light > 0.92) continue;
    const sat = max === min ? 0 : (max - min) / (255 - Math.abs(max + min - 255));
    const key = (r >> 5) << 6 | (g >> 5) << 3 | (b >> 5);
    const bucket = buckets.get(key) || { r: 0, g: 0, b: 0, n: 0, w: 0 };
    bucket.r += r; bucket.g += g; bucket.b += b; bucket.n++;
    bucket.w += 0.25 + sat; // favour saturated colours over greys
    buckets.set(key, bucket);
  }
  let best = null;
  for (const bucket of buckets.values()) if (!best || bucket.w > best.w) best = bucket;
  return best && best.n > 8 ? hookedHex(best.r / best.n, best.g / best.n, best.b / best.n) : hookedHex(ar / n, ag / n, ab / n);
}

// Centre square of a 16:9 frame: [x, y, side]
function hookedCrop(w, h) {
  const side = Math.min(h, Math.round(w * 9 / 16));
  return [Math.round((w - side) / 2), Math.round((h - side) / 2), side];
}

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

// hooked: selectors, defaults and shared state
'use strict';

// ⚠ YouTube: DOM selectors
const SEL = {
  video: '#movie_player video.html5-main-video, #movie_player video, video.html5-main-video',
  player: '#movie_player, .html5-video-player',
  adClass: 'ad-showing',
  playerError: '#movie_player .ytp-error, .html5-video-player .ytp-error',
  // YouTube's tap-to-play buttons (mostly mobile)
  startButtons: ['.ytp-large-play-button', '.ytp-cued-thumbnail-overlay', '.player-control-play-pause-icon', 'ytm-custom-control .player-controls-middle button'],
  unstarted: 'unstarted-mode',
  miniplayer: 'ytd-miniplayer, ytm-miniplayer',
  // YouTube's "Tap to unmute" button
  unmuteButtons: '.ytp-unmute, .ytp-unmute-inner, [aria-label*="unmute" i]',
  stillWatching: 'yt-confirm-dialog-renderer #confirm-button button, yt-confirm-dialog-renderer #confirm-button',
  adBlockWarning: 'ytd-enforcement-message-view-model, ytm-enforcement-message-view-model',
  navEvents: ['yt-navigate-finish', 'state-navigateend']
};

const DEFAULTS = { enabled: false, volume: 80, muted: false, repeat: 'off', shuffle: false, showFab: true, blockAds: false };
const GENRES = ['For you', 'Pop', 'Hip-hop', 'Afrobeats', 'Amapiano', 'R&B', 'Rock', 'K-Pop', 'Lo-fi', 'Podcasts'];
const TILES = [
  ['Pop', '#E8115B'], ['Hip-hop', '#BA5D07'], ['Afrobeats', '#FFD23F', '#111'], ['Amapiano', '#8BD000', '#111'],
  ['R&B', '#2D46B9'], ['Rock', '#E3201B'], ['K-Pop', '#8D67AB'], ['Lo-fi', '#148A84'],
  ['Gospel', '#F59B23', '#111'], ['Bongo Flava', '#1E3264'], ['Jazz', '#503750'], ['Workout', '#5F6B73']
];
const ROT = [-4, 3, -2, 5, -3, 2, -5, 4];
const LIKED = { type: 'playlist', playlistId: 'LL', title: 'Liked videos', count: 'Your likes', liked: true };

const S = {
  ...DEFAULTS, view: 'home', viewHist: [], panel: 'queue', panelOpen: innerWidth > 1100,
  track: null, queue: [], queueTitle: 'Up next', inPlaylist: false, ad: false, peek: false, peekForAd: false,
  upNext: [], resume: null, showHidden: false,
  recent: [], hist: [], homeTab: 'foryou', genre: 'For you', libTab: 'playlists', lists: {}, cache: {}, loggedIn: null
};

let host, root, app, boundVideo = null, dragging = false, goingBack = false, advancedFor = null, lastHref = location.href;
let userPaused = false, pendingId = null;

// hooked: extension APIs, or the lite build's stand-ins
'use strict';

const ENV = window.__hookedLite || {
  lite: false,
  get: (defaults, area = 'sync') => chrome.storage[area].get(defaults),
  set: (values, area = 'sync') => chrome.storage[area].set(values),
  onChange: fn => chrome.storage.onChanged.addListener((changes, area) => { if (area === 'sync') fn(changes); }),
  art: videoId => chrome.runtime.sendMessage({ type: 'art', videoId }),
  lyrics: ({ artist, title, rawTitle, channel, duration }) => chrome.runtime.sendMessage({ type: 'lyrics', artist, title, rawTitle, channel, duration }),
  styles(shadow, ready) {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = chrome.runtime.getURL('ui.css');
    link.onload = ready;
    shadow.append(link);
  }
};

// YouTube enforces Trusted Types
const ttPolicy = (() => {
  try { return window.trustedTypes?.createPolicy('hooked', { createHTML: s => s }) || null; } catch { return null; }
})();
const html = s => ttPolicy ? ttPolicy.createHTML(s) : s;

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

// hooked: icons and logo
'use strict';

const svg = (body, cls = '') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
const F = 'fill="currentColor" stroke="none"';
const SPEAKER = `<path ${F} d="M3 9.5v5a1 1 0 0 0 1 1h3l4.4 3.7a1 1 0 0 0 1.6-.8V5.6a1 1 0 0 0-1.6-.8L7 8.5H4a1 1 0 0 0-1 1z"/>`;
const REPEAT = '<path d="m17 2 4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15"/><path d="m7 22-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/>';
const IC = {
  play: svg(`<path ${F} d="M7 4.6v14.8a1 1 0 0 0 1.53.85l11.8-7.4a1 1 0 0 0 0-1.7L8.53 3.75A1 1 0 0 0 7 4.6z"/>`, 'i-play'),
  pause: svg(`<rect ${F} x="6" y="4" width="4" height="16" rx="1.2"/><rect ${F} x="14" y="4" width="4" height="16" rx="1.2"/>`, 'i-pause'),
  next: svg(`<path ${F} d="M5 5.6v12.8a1 1 0 0 0 1.55.83L16 12.9V18a1 1 0 0 0 2 0V6a1 1 0 0 0-2 0v5.1L6.55 4.77A1 1 0 0 0 5 5.6z"/>`),
  prev: svg(`<path ${F} d="M19 5.6v12.8a1 1 0 0 1-1.55.83L8 12.9V18a1 1 0 0 1-2 0V6a1 1 0 0 1 2 0v5.1l9.45-6.33A1 1 0 0 1 19 5.6z"/>`),
  shuffle: svg('<path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/>'),
  repeat: svg(REPEAT, 'i-rep'),
  repeatOne: svg(REPEAT + '<path d="M11 10h1.5v5"/>', 'i-rep1'),
  addQueue: svg('<path d="M3 6h13M3 12h13M3 18h8M18 14v7M14.5 17.5h7"/>', 'i-add'),
  queue: svg(`<path d="M3 6h14M3 12h10M3 18h8"/><path ${F} d="M16 14.2v6.6a.6.6 0 0 0 .92.5l5-3.3a.6.6 0 0 0 0-1l-5-3.3a.6.6 0 0 0-.92.5z"/>`),
  // notepad with a music note
  lyrics: svg(`<path d="M13 21H4.5A1.5 1.5 0 0 1 3 19.5v-14A1.5 1.5 0 0 1 4.5 4h9A1.5 1.5 0 0 1 15 5.5V11"/><path d="M6 2.5v3M9 2.5v3M12 2.5v3M6 9.5h6M6 13h6M6 16.5h3"/><path d="M19 18.5V8.5c1.6.3 2.8 1.5 2.8 3.2"/><ellipse ${F} cx="16.6" cy="18.7" rx="2.6" ry="2.1" transform="rotate(-20 16.6 18.7)"/>`),
  volHigh: svg(SPEAKER + '<path d="M16 8.5a5 5 0 0 1 0 7M19 5.5a9 9 0 0 1 0 13"/>', 'i-vhigh'),
  volLow: svg(SPEAKER + '<path d="M16 8.5a5 5 0 0 1 0 7"/>', 'i-vlow'),
  volMute: svg(SPEAKER + '<path d="m16 9.5 5 5M21 9.5l-5 5"/>', 'i-vmute'),
  home: svg('<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>'),
  search: svg('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>'),
  library: svg('<path d="M4 3v18M9 3v18M14 4l5.5 16.5"/>'),
  disc: svg('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.5"/>'),
  check: svg('<path d="m5 12.5 4.5 4.5L19 7"/>', 'i-check'),
  close: svg('<path d="M6 6l12 12M18 6 6 18"/>'),
  down: svg('<path d="m6 9 6 6 6-6"/>'),
  heart: svg(`<path ${F} d="M12 20.5s-7.5-4.6-7.5-10.4A4.3 4.3 0 0 1 12 7.3a4.3 4.3 0 0 1 7.5 2.8c0 5.8-7.5 10.4-7.5 10.4z"/>`),
  yt: svg(`<rect x="2.5" y="5" width="19" height="14" rx="4"/><path ${F} d="M10 9.3v5.4l4.6-2.7z"/>`),
  power: svg('<path d="M12 3v9M6.3 6.3a8 8 0 1 0 11.4 0"/>'),
  more: svg(`<circle ${F} cx="5" cy="12" r="2"/><circle ${F} cx="12" cy="12" r="2"/><circle ${F} cx="19" cy="12" r="2"/>`)
};

const LOGO = `<svg class="logo" viewBox="0 0 856 203" aria-label="hooked" role="img" fill="currentColor"><path fill-rule="evenodd" transform="scale(0.5531)" d="M159.2 121.8L155.2 126.2L154.0 128.8L153.5 131.0L153.8 211.5L155.0 211.8L162.2 205.2L173.0 197.2L186.2 189.5L198.8 184.2L205.5 182.0L213.5 180.2L225.2 179.0L233.8 179.2L241.5 180.2L250.0 182.5L254.0 184.0L259.2 186.8L265.2 191.0L271.8 197.2L277.5 205.5L281.2 213.8L284.0 224.2L284.8 231.8L284.5 325.2L285.5 332.5L287.2 338.0L291.0 344.8L297.5 352.0L304.0 356.8L314.8 362.0L324.0 364.8L335.8 366.5L343.0 366.2L346.8 365.5L349.8 364.0L350.5 363.0L350.2 209.2L347.5 192.5L342.5 176.0L334.5 160.0L330.2 153.2L325.2 146.5L319.5 139.8L310.0 130.8L302.5 125.0L295.2 120.2L284.0 114.2L277.0 111.2L267.5 108.0L251.8 104.2L233.5 102.5L223.5 102.5L212.8 103.2L205.2 104.2L188.5 108.2L180.0 111.2L164.8 118.2ZM131.8 0.8L126.2 0.0L121.0 0.0L112.8 0.8L100.8 4.0L92.0 8.0L85.0 12.8L77.2 20.5L73.2 27.0L71.0 33.2L69.8 40.8L69.8 251.0L69.2 252.0L67.8 253.0L60.2 253.0L54.2 253.8L41.0 257.0L28.8 262.8L22.2 267.0L18.2 270.2L13.0 275.5L8.0 282.0L3.0 291.5L0.2 302.0L0.0 313.5L0.8 318.2L3.0 325.2L5.2 330.0L7.8 334.0L15.0 341.8L20.5 345.8L26.8 349.0L34.0 351.8L43.2 353.8L49.5 354.2L56.8 354.2L64.8 353.5L70.5 352.5L78.0 350.5L87.0 347.2L94.2 343.8L101.2 339.5L107.5 335.0L114.0 329.2L120.5 322.2L127.5 312.0L131.2 304.0L133.5 297.8L135.2 289.2L136.0 280.2L136.0 3.8L134.8 2.0Z"/><path fill-rule="evenodd" transform="translate(234.1 72)" d="M457.2 34.2L448.0 36.8L439.5 41.0L434.0 45.0L429.0 50.0L425.2 55.0L423.0 58.8L419.5 67.2L418.0 74.0L417.5 78.5L417.5 85.2L418.0 90.5L419.0 95.2L422.8 105.0L426.8 111.8L429.2 114.8L434.8 120.0L440.0 123.8L443.8 125.8L453.5 129.2L460.5 130.5L471.8 130.5L482.0 128.8L490.2 125.5L498.2 120.2L505.0 114.0L507.8 110.2L508.5 108.8L508.2 108.0L504.0 105.2L497.8 102.2L492.2 100.5L489.5 100.2L483.0 106.0L477.0 109.2L468.8 111.0L464.2 111.0L458.2 110.0L452.5 107.5L448.2 104.5L445.0 101.2L441.5 95.5L440.2 91.8L440.5 91.0L441.5 90.5L513.2 90.5L514.0 89.8L514.2 87.5L514.2 77.8L512.8 69.0L509.8 60.2L505.8 53.0L499.2 45.8L493.2 41.0L485.2 37.0L475.8 34.2L470.0 33.5L464.2 33.5ZM440.2 72.0L442.5 66.8L444.8 63.2L448.0 59.8L451.8 57.0L456.2 54.8L459.8 53.8L465.0 53.0L468.5 53.0L476.0 54.8L480.8 57.0L483.2 58.8L487.0 62.5L488.8 65.0L490.8 68.8L491.8 72.5L490.8 73.2L441.2 73.2ZM261.2 34.2L250.8 37.2L242.2 41.5L236.8 45.5L231.8 50.5L228.8 54.5L225.8 59.5L223.0 65.5L220.8 74.0L220.2 78.2L220.2 85.5L221.8 94.8L224.5 102.2L226.8 106.8L230.5 112.2L236.8 118.8L244.8 124.2L252.5 127.8L262.5 130.2L276.5 130.5L284.5 129.2L294.0 125.8L301.0 121.8L307.5 116.2L312.0 111.0L314.8 107.0L317.8 101.0L320.8 91.8L321.8 83.0L320.8 72.8L317.8 63.5L315.5 58.8L312.8 54.2L309.5 50.2L305.2 46.0L299.0 41.2L290.2 37.0L280.5 34.2L274.8 33.5L267.5 33.5ZM268.2 53.2L273.8 53.2L278.8 54.2L284.8 56.8L289.5 60.0L294.0 64.8L297.0 69.8L299.0 75.5L299.0 77.5L299.8 80.8L299.8 84.5L298.0 92.0L295.8 96.8L292.0 101.8L288.5 105.0L283.8 108.0L278.5 110.0L272.5 111.0L265.5 110.5L260.8 109.2L255.8 106.8L252.0 104.0L247.5 99.2L244.5 94.0L242.8 88.2L242.2 84.2L242.5 77.2L243.5 73.2L246.2 67.0L249.0 63.2L253.8 58.8L258.8 55.8L263.0 54.2ZM149.2 34.2L145.2 35.0L139.2 37.0L130.5 41.2L126.5 44.0L122.0 48.0L117.0 54.0L112.0 62.5L109.2 71.0L108.0 79.5L108.0 85.0L109.0 92.5L112.2 102.0L114.0 105.8L117.0 110.5L122.5 116.8L131.5 123.5L135.5 125.8L139.8 127.5L144.5 129.0L150.8 130.2L164.8 130.5L172.2 129.2L180.0 126.8L189.2 121.5L192.5 119.0L197.5 114.0L201.8 108.5L206.0 100.5L208.0 95.0L209.0 90.8L209.8 85.0L209.8 80.0L208.2 70.2L205.5 62.5L203.2 58.0L199.8 52.8L193.8 46.2L186.0 40.8L178.5 37.0L168.0 34.2L162.2 33.5L156.8 33.5ZM156.2 53.2L163.2 53.5L168.2 54.8L173.2 57.0L176.0 58.8L180.5 63.0L184.0 67.8L186.2 72.8L187.5 78.5L187.5 86.0L187.0 88.8L185.2 94.0L181.8 99.8L177.8 104.0L172.0 108.0L165.5 110.2L160.8 111.0L155.2 110.8L148.0 109.0L144.0 107.0L139.5 103.8L136.0 100.0L133.2 95.8L130.8 89.5L130.0 85.2L130.0 79.5L131.0 74.2L132.8 69.5L135.8 64.5L139.0 61.0L144.8 56.8L149.0 54.8ZM0.5 0.5L0.0 1.2L0.2 128.2L5.0 128.8L20.2 128.8L21.8 128.2L22.0 77.8L22.5 73.8L23.8 69.2L25.8 65.2L28.0 62.2L31.2 59.0L34.2 57.0L38.8 54.8L41.2 54.0L46.0 53.2L50.8 53.2L58.5 55.0L63.8 57.8L66.0 59.5L69.0 62.8L72.8 69.5L74.2 76.5L74.2 128.0L75.2 128.8L96.2 128.5L96.8 128.0L96.5 70.8L95.5 65.5L93.8 60.0L91.5 54.8L89.5 51.5L83.5 44.8L77.2 40.0L68.8 36.0L63.5 34.5L58.8 33.8L49.2 33.5L40.5 35.0L34.5 37.0L30.0 39.2L26.2 41.8L23.2 44.5L22.5 44.5L22.0 44.0L22.0 1.0L21.5 0.5ZM621.5 0.5L600.5 0.5L599.8 1.2L600.0 34.8L599.5 43.5L598.5 43.5L596.8 41.8L593.0 39.2L588.5 37.0L582.5 35.0L573.8 33.5L566.5 33.5L562.5 34.0L553.8 36.2L547.8 38.8L543.8 41.0L538.8 44.8L534.2 49.2L529.2 56.0L526.0 62.2L524.0 68.0L522.8 73.2L522.0 82.5L523.2 93.8L525.2 100.2L527.0 104.2L531.2 111.5L536.2 117.2L542.5 122.5L550.2 126.8L561.0 130.0L564.8 130.5L575.2 130.5L581.8 129.5L587.2 127.8L593.2 124.5L598.8 120.2L599.8 120.5L599.8 123.8L601.0 124.8L604.8 124.8L610.0 123.5L616.0 120.2L618.5 117.8L620.0 115.5L621.2 112.5L621.8 109.8ZM569.5 53.2L575.5 53.2L579.8 54.0L584.8 56.0L590.2 59.8L593.8 63.2L597.0 67.8L599.0 72.2L600.2 79.0L600.2 86.8L599.5 90.5L597.0 96.5L594.2 100.5L589.8 105.0L585.5 107.8L580.0 110.0L574.2 111.0L567.2 110.5L562.2 109.2L557.5 107.0L553.8 104.2L550.5 101.0L547.2 96.0L544.8 89.8L544.8 88.2L544.0 85.8L544.0 78.5L545.0 74.0L548.0 67.0L550.5 63.5L554.5 59.5L560.0 56.0L563.8 54.5ZM334.0 0.5L333.5 1.0L333.2 9.5L333.5 128.2L355.2 128.8L355.8 128.2L355.8 87.2L356.8 87.0L367.8 99.2L374.0 107.0L392.5 128.2L421.5 128.5L421.5 127.2L380.5 80.5L380.8 79.5L421.0 37.0L421.0 36.0L392.0 36.0L361.5 68.8L356.8 74.2L356.2 74.2L355.8 73.8L355.8 1.0L354.8 0.2Z"/></svg>`;
const MARK = `<svg class="mark" viewBox="0 0 351 367" aria-hidden="true" fill="currentColor"><path fill-rule="evenodd" d="M159.2 121.8L155.2 126.2L154.0 128.8L153.5 131.0L153.8 211.5L155.0 211.8L162.2 205.2L173.0 197.2L186.2 189.5L198.8 184.2L205.5 182.0L213.5 180.2L225.2 179.0L233.8 179.2L241.5 180.2L250.0 182.5L254.0 184.0L259.2 186.8L265.2 191.0L271.8 197.2L277.5 205.5L281.2 213.8L284.0 224.2L284.8 231.8L284.5 325.2L285.5 332.5L287.2 338.0L291.0 344.8L297.5 352.0L304.0 356.8L314.8 362.0L324.0 364.8L335.8 366.5L343.0 366.2L346.8 365.5L349.8 364.0L350.5 363.0L350.2 209.2L347.5 192.5L342.5 176.0L334.5 160.0L330.2 153.2L325.2 146.5L319.5 139.8L310.0 130.8L302.5 125.0L295.2 120.2L284.0 114.2L277.0 111.2L267.5 108.0L251.8 104.2L233.5 102.5L223.5 102.5L212.8 103.2L205.2 104.2L188.5 108.2L180.0 111.2L164.8 118.2ZM131.8 0.8L126.2 0.0L121.0 0.0L112.8 0.8L100.8 4.0L92.0 8.0L85.0 12.8L77.2 20.5L73.2 27.0L71.0 33.2L69.8 40.8L69.8 251.0L69.2 252.0L67.8 253.0L60.2 253.0L54.2 253.8L41.0 257.0L28.8 262.8L22.2 267.0L18.2 270.2L13.0 275.5L8.0 282.0L3.0 291.5L0.2 302.0L0.0 313.5L0.8 318.2L3.0 325.2L5.2 330.0L7.8 334.0L15.0 341.8L20.5 345.8L26.8 349.0L34.0 351.8L43.2 353.8L49.5 354.2L56.8 354.2L64.8 353.5L70.5 352.5L78.0 350.5L87.0 347.2L94.2 343.8L101.2 339.5L107.5 335.0L114.0 329.2L120.5 322.2L127.5 312.0L131.2 304.0L133.5 297.8L135.2 289.2L136.0 280.2L136.0 3.8L134.8 2.0Z"/></svg>`;

// hooked: UI markup
'use strict';

const navBtn = (v, icon, label) => `<button data-nav="${v}">${icon}<span>${label}</span></button>`;
const seekRow = () => `<div class="seekrow"><span class="t-cur">00:00</span><input class="seek" type="range" min="0" max="1000" value="0" step="1" aria-label="Seek"><span class="t-dur">00:00</span></div>`;
const controls = () => `
  <button class="icon" data-act="shuffle" title="Shuffle" aria-label="Shuffle">${IC.shuffle}</button>
  <button class="icon" data-act="prev" title="Previous (Shift+P)" aria-label="Previous">${IC.prev}</button>
  <button class="icon play" data-act="toggle" title="Play/Pause (Space)" aria-label="Play or pause">${IC.play}${IC.pause}</button>
  <button class="icon" data-act="next" title="Next (Shift+N)" aria-label="Next">${IC.next}</button>
  <button class="icon" data-act="repeat" title="Repeat" aria-label="Repeat">${IC.repeat}${IC.repeatOne}</button>`;

const TEMPLATE = `
<div class="app empty" data-view="home" data-repeat="off" data-vol="high" data-panel="queue">
<aside class="side">
  <div class="brand">${LOGO}${MARK}</div>
  <nav class="nav">
    ${navBtn('now', IC.disc, 'Now playing')}${navBtn('home', IC.home, 'Home')}${navBtn('search', IC.search, 'Search')}${navBtn('library', IC.library, 'Library')}
  </nav>
  <div class="side-lib"><p class="side-label">Library</p><div class="side-list"></div></div>
</aside>

<main class="main">
  <div class="now-bg"></div>
  <header class="top">
    <button class="icon only-now-mobile" data-act="back" aria-label="Back">${IC.down}</button>
    <div class="top-brand">${LOGO}</div>
    <div class="top-right">
      <button class="pill" data-act="peek" title="Show YouTube">${IC.yt}<span>YouTube</span></button>
      <button class="icon" data-act="exit" title="Exit music mode (Alt+Shift+M)" aria-label="Exit music mode">${IC.power}</button>
      <button class="icon" data-act="menu" title="Settings" aria-label="Settings">${IC.more}</button>
    </div>
    <div class="menu" role="menu">
      <button class="menu-item" data-act="fab-toggle" role="menuitemcheckbox"><span>Floating hooked button</span><span class="toggle toggle-fab"></span></button>
      <button class="menu-item" data-act="ads-toggle" role="menuitemcheckbox"><span>Block ads <small>beta</small></span><span class="toggle toggle-ads"></span></button>
      <button class="menu-item" data-act="peek" role="menuitem">${IC.yt}<span>Show YouTube</span></button>
      <button class="menu-item" data-act="exit" role="menuitem">${IC.power}<span>Exit music mode</span></button>
      <p class="menu-note">Hid the floating button? Open <b>youtube.com/#hooked</b> to turn music mode back on.</p>
    </div>
  </header>

  <section class="view view-now">
    <div class="now">
      <div class="deck">
        <div class="record"><div class="disc"><img class="js-art label" alt=""></div></div>
        <div class="sleeve"><img class="js-art" alt=""><div class="sleeve-empty">${MARK}</div></div>
      </div>
      <div class="now-meta">
        <p class="eyebrow">Now playing<span class="js-src"></span></p>
        <h1 class="now-title js-title">Nothing playing</h1>
        <p class="now-artist js-artist">Pick a track from Home or Search</p>
        <div class="now-ctrls">
          ${seekRow()}
          <div class="ctrls big">${controls()}</div>
          <div class="now-extra">
            <button class="icon" data-act="lyrics" aria-label="Lyrics">${IC.lyrics}</button>
            <button class="icon" data-act="queue" aria-label="Queue">${IC.queue}</button>
          </div>
        </div>
      </div>
    </div>
  </section>

  <section class="view view-home">
    <div class="btabs"><button class="btab on" data-tab="foryou">For you</button><button class="btab" data-tab="recent">Recent</button></div>
    <div class="chips"></div>
    <div class="home-body"></div>
  </section>

  <section class="view view-search">
    <h2 class="h-xl">Search</h2>
    <label class="search"><span>${IC.search}</span><input class="search-input" type="search" placeholder="Search songs, artists or playlists" autocomplete="off" spellcheck="false"></label>
    <div class="search-body"></div>
  </section>

  <section class="view view-library">
    <div class="btabs"><button class="btab on" data-tab="playlists">Playlists</button><button class="btab" data-tab="liked">Liked</button></div>
    <div class="lib-body"></div>
  </section>

  <section class="view view-list">
    <div class="list-head"></div>
    <div class="list-body"></div>
  </section>
</main>

<aside class="panel">
  <header class="panel-head">
    <div class="ptabs"><button class="ptab" data-panel="queue">Queue</button><button class="ptab" data-panel="lyrics">Lyrics</button></div>
    <button class="icon" data-act="closepanel" aria-label="Close">${IC.close}</button>
  </header>
  <div class="panel-body pb-queue">
    <label class="search q-search"><span>${IC.search}</span><input class="q-search-input" type="search" placeholder="Add songs to your queue" autocomplete="off" spellcheck="false" aria-label="Search for songs to add to your queue"><button class="q-search-clear" data-act="qsearch-clear" title="Clear" aria-label="Clear search">${IC.close}</button></label>
    <div class="q-results" hidden></div>
    <div class="q-main">
    <p class="plabel">Now playing</p><div class="tracks q-now"></div>
    <div class="q-mine" hidden>
      <div class="plabel q-mine-head"><span>Next in queue <small class="q-mine-n"></small></span><button class="q-clear" data-act="clearq">Clear</button></div>
      <div class="tracks q-mine-list"></div>
    </div>
    <p class="plabel q-title">Up next</p><div class="tracks q-list"></div>
    </div>
  </div>
  <div class="panel-body pb-lyrics">
    <div class="lyrics-empty">${IC.lyrics}<h3>No track playing</h3><p>Play something and its lyrics show up here.</p></div>
  </div>
</aside>

<footer class="bar">
  <div class="bar-left" data-nav="now">
    <img class="bar-art js-art" alt="">
    <div class="bar-text"><span class="bar-title js-title">Nothing playing</span><span class="bar-artist js-artist"></span></div>
    <span class="ad-pill">Ad</span>
  </div>
  <div class="bar-center"><div class="ctrls">${controls()}</div>${seekRow()}</div>
  <div class="bar-right">
    <button class="pill ad-only" data-act="peek-ad">View ad</button>
    <button class="icon" data-act="lyrics" title="Lyrics" aria-label="Lyrics">${IC.lyrics}</button>
    <button class="icon" data-act="queue" title="Queue" aria-label="Queue">${IC.queue}</button>
    <button class="icon" data-act="mute" title="Mute (M)" aria-label="Mute">${IC.volHigh}${IC.volLow}${IC.volMute}</button>
    <input class="vol" type="range" min="0" max="100" value="80" aria-label="Volume">
  </div>
  <div class="mini-prog"></div>
</footer>

<nav class="tabbar">
  ${navBtn('home', IC.home, 'Home')}${navBtn('search', IC.search, 'Search')}${navBtn('library', IC.library, 'Library')}${navBtn('now', IC.disc, 'Playing')}
</nav>

<div class="toast" role="status"><img class="toast-art" alt=""><span class="toast-text"><b class="toast-title"></b><span class="toast-msg"></span></span><button class="toast-btn" data-act="toast"></button></div>
</div>
<button class="fab" data-act="enable" title="Turn on hooked music mode"><span class="fab-mark">${MARK}</span><span>hooked</span></button>
<div class="peekbar"><span>You're viewing YouTube</span><button class="pill accent" data-act="unpeek">Back to hooked</button></div>`;

// hooked: rendering and views
'use strict';

const EQ = '<span class="eq"><i></i><i></i><i></i></span>';
const skeleton = () => `<div class="skel">${'<i></i>'.repeat(6)}</div>`;
const empty = (msg, extra = '') => `<div class="empty"><b>${esc(msg)}</b>${extra}</div>`;

// Button inside a row: add to queue, remove from queue, or none
const ROW_ACTS = {
  add: `<span class="row-act" role="button" data-act="addq" title="Add to queue" aria-label="Add to queue">${IC.addQueue}${IC.check}</span>`,
  remove: `<span class="row-act" role="button" data-act="rmq" title="Remove from queue" aria-label="Remove from queue">${IC.close}</span>`,
  none: '<span></span>'
};

function rows(key, items, numbered = true, act = 'add') {
  S.lists[key] = items;
  if (!items.length) return empty('Nothing here yet.');
  return items.map((it, i) => {
    const p = parseTitle(it.title, it.channel);
    return `<button class="row" data-list="${key}" data-i="${i}" data-vid="${esc(it.videoId)}">
      ${numbered ? `<span class="row-n"><span class="num">${i + 1}</span>${EQ}</span>` : ''}
      <img class="row-art" loading="lazy" alt="" src="${thumb(esc(it.videoId))}">
      <span class="row-text"><span class="row-title">${esc(p.title)}</span><span class="row-artist">${esc(p.artist)}</span></span>
      ${ROW_ACTS[act]}
      <span class="row-dur">${esc(pad(it.duration))}</span>
    </button>`;
  }).join('');
}

function covers(key, items) {
  S.lists[key] = items;
  return items.map((it, i) => {
    const p = parseTitle(it.title, it.channel);
    return `<button class="cover" style="--rot:${ROT[i % ROT.length]}deg" data-list="${key}" data-i="${i}" data-vid="${esc(it.videoId)}">
      <img loading="lazy" alt="" src="${thumb(esc(it.videoId), 'hqdefault')}">
      <span class="cover-cap"><b>${esc(p.title)}</b><span>${esc(p.artist)}</span></span>
      <span class="cover-play">${IC.play}</span>
      <span class="cover-add" role="button" data-act="addq" title="Add to queue" aria-label="Add to queue">${IC.addQueue}${IC.check}</span>
    </button>`;
  }).join('');
}

function cards(key, items) {
  S.lists[key] = items;
  return items.map((it, i) => `<button class="card" data-list="${key}" data-i="${i}">
    <span class="card-img">${it.liked ? `<span class="liked-tile">${IC.heart}</span>` : `<img loading="lazy" alt="" src="${esc(it.thumb || '')}">`}<span class="card-play">${IC.play}</span></span>
    <b>${esc(it.title)}</b><small>${esc(it.count || it.channel || 'Playlist')}</small>
  </button>`).join('');
}

function markCurrent() {
  const id = S.track?.videoId;
  $$('[data-vid]').forEach(el => el.classList.toggle('cur', !!id && el.dataset.vid === id));
}

function renderTrack() {
  const t = S.track;
  $$('.js-title').forEach(e => { e.textContent = t ? t.title : 'Nothing playing'; });
  $$('.js-artist').forEach(e => { e.textContent = t ? t.artist : 'Pick a track from Home or Search'; });
  if (t) {
    $$('.js-art').forEach(img => { img.src = thumb(t.videoId, 'hqdefault'); });
    app.classList.add('hq');
  }
  app.classList.toggle('empty', !t);
  markCurrent();
}

function renderQueue() {
  const t = S.track;
  $('.q-now').innerHTML = html(t ? rows('qnow', [{ videoId: t.videoId, title: t.title, channel: t.channel, duration: fmt(t.lengthSeconds) }], false, 'none') : empty('Nothing playing'));
  // Your queue, then the playlist you'll go back to, or YouTube's suggestions
  const mine = S.upNext.length;
  $('.q-mine').hidden = !mine;
  $('.q-mine-n').textContent = mine ? `${mine} song${mine > 1 ? 's' : ''}` : '';
  $('.q-mine-list').innerHTML = html(mine ? rows('myq', S.upNext, false, 'remove') : '');
  const i = currentIndex();
  const upcoming = S.resume ? S.resume.items : S.inPlaylist && i >= 0 ? S.queue.slice(i + 1) : S.queue;
  $('.q-title').textContent = S.resume ? `Then back to: ${S.resume.title}` : S.inPlaylist ? `Next from: ${S.queueTitle}` : 'Up next';
  $('.q-list').innerHTML = html(rows('queue', upcoming, false));
  $$('[data-act="queue"]').forEach(b => { b.dataset.count = mine || ''; });
  $$('.js-src').forEach(e => { e.textContent = t && S.inPlaylist ? ` · ${S.queueTitle}` : ''; });
  markCurrent();
}

function renderToggles() {
  app.classList.toggle('shuffle', S.shuffle);
  app.dataset.repeat = S.repeat;
  app.classList.toggle('panel-open', S.panelOpen);
  app.dataset.panel = S.panel;
  if (lyricsOpen()) loadLyrics();
}

function renderVolume() {
  const v = S.muted ? 0 : S.volume;
  app.dataset.vol = v === 0 ? 'mute' : v < 50 ? 'low' : 'high';
  const el = $('.vol');
  el.value = v;
  el.style.setProperty('--p', v + '%');
}

// page.js reads this flag from site storage before YouTube loads
function renderAds() {
  app?.classList.toggle('ads-on', S.blockAds);
  try { localStorage.setItem('hooked:blockAds', S.blockAds ? '1' : '0'); } catch {}
}

function setBlockAds(on, announce = true) {
  if (S.blockAds === on) return;
  S.blockAds = on;
  renderAds();
  if (announce) toast(`Ad blocking ${on ? 'on' : 'off'}. Reload YouTube to apply.`, { label: 'Reload', fn: () => location.reload() });
}

function renderFab() {
  host?.classList.toggle('fab-on', S.showFab);
  app?.classList.toggle('fab-on', S.showFab);
}

function setColor(hex) {
  const n = parseInt(hex.slice(1), 16), r = n >> 16 & 255, g = n >> 8 & 255, b = n & 255;
  const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  app.style.setProperty('--np', hex);
  app.style.setProperty('--on', lum > 0.6 ? '#0b0b0b' : '#ffffff');
  app.style.setProperty('--on-muted', lum > 0.6 ? 'rgba(0,0,0,.62)' : 'rgba(255,255,255,.72)');
}

// views
// Home, Search and Library are top-level, like an app's bottom tabs: Back from Search or Library
// goes Home. Now playing and playlists open on top, so Back returns to where you were.
const TAB_ROOTS = ['home', 'search', 'library'];

function go(view, { back = false } = {}) {
  if (!back && view !== S.view) {
    S.viewHist = TAB_ROOTS.includes(view) ? (view === 'home' ? [] : ['home'])
      : [...S.viewHist.filter(v => v !== view && v !== S.view), S.view].slice(-20);
  }
  S.view = view;
  app.dataset.view = view;
  $$('[data-nav]').forEach(b => b.classList.toggle('on', b.dataset.nav === view));
  if (view === 'home') loadHome();
  if (view === 'library') loadLibrary();
  if (view === 'search') {
    if (!$('.search-body').innerHTML) doSearch('');
    if (!isMobile()) setTimeout(() => $('.search-input').focus(), 60);
  }
}

function renderTabs() {
  $$('.btab').forEach(b => b.classList.toggle('on', b.dataset.tab === S.homeTab || b.dataset.tab === S.libTab));
}

// Take turns from several lists, skipping repeats: [a1, b1, c1, a2, b2, …]
function interleave(lists, skip = new Set()) {
  const out = [], seen = new Set(skip);
  for (let i = 0; lists.some(l => i < l.length); i++) {
    for (const l of lists) {
      const it = l[i];
      if (it && !seen.has(it.videoId)) { seen.add(it.videoId); out.push(it); }
    }
  }
  return out;
}

// For you: radio mixes of what you've played lately, topped up with music from YouTube's feed
async function forYou() {
  const seeds = S.recent.slice(0, 3);
  const mixes = await Promise.all(seeds.map(s => call('watchNext', s.videoId, 'RD' + s.videoId)
    .then(d => (d.playlist || []).map(v => ({ ...v, fromMix: true })), () => [])));
  let feed = [];
  try { feed = (await call('browse', 'FEwhat_to_watch')).videos; } catch {}
  // Skip what you've just played so it feels fresh
  const items = interleave([...mixes, feed], new Set(seeds.map(s => s.videoId)));
  if (splitHome(items).keep.length >= 8) return items;
  try { return interleave([items, (await call('search', 'top music hits this week')).videos]); } catch { return items; }
}

async function podcasts() {
  let items = [];
  try { items = (await call('browse', 'FEpodcasts_destination')).videos; } catch {}
  if (splitHome(items, 'podcast').keep.length < 6) try { items = interleave([items, (await call('search', 'podcast full episode')).videos]); } catch {}
  return items;
}

async function getGenre(g) {
  if (S.cache[g]) return S.cache[g];
  let items = [];
  if (g === 'For you') items = await forYou();
  else if (g === 'Podcasts') items = await podcasts();
  else try { items = (await call('search', `${g} music`)).videos; } catch {}
  if (items.length) S.cache[g] = items;
  return items;
}

// Home shows music only (or podcasts on the Podcasts chip); the rest waits behind "Show hidden"
const homeKind = g => g === 'Podcasts' ? 'podcast' : 'music';
const homeItems = g => splitHome(S.cache[g] || [], homeKind(g));

let homeSeq = 0;
async function loadHome() {
  const seq = ++homeSeq;
  renderTabs();
  const body = $('.home-body'), chips = $('.chips');
  chips.hidden = S.homeTab !== 'foryou';
  if (S.homeTab === 'recent') {
    body.innerHTML = html(S.recent.length ? `<div class="tracks">${rows('recent', S.recent)}</div>` : empty('Play something and it shows up here.'));
    return markCurrent();
  }
  const renderChips = () => {
    chips.innerHTML = html(GENRES.map(g => `<button class="chip${g === S.genre ? ' on' : ''}" data-genre="${esc(g)}">${esc(g)}${S.cache[g] ? `<sup>${homeItems(g).keep.length}</sup>` : ''}</button>`).join(''));
  };
  renderChips();
  if (!S.cache[S.genre]) body.innerHTML = html(skeleton());
  await getGenre(S.genre);
  if (seq !== homeSeq) return;
  renderChips();
  const { keep, hidden } = homeItems(S.genre);
  const items = S.showHidden ? [...keep, ...hidden] : keep;
  const podcast = homeKind(S.genre) === 'podcast';
  const label = podcast ? 'Episodes' : 'Tracks';
  const more = hidden.length
    ? `<div class="home-hidden"><span>${S.showHidden ? `Showing ${hidden.length} ${podcast ? 'other' : 'non-music'} video${hidden.length > 1 ? 's' : ''} too` : `${hidden.length} ${podcast ? 'other' : 'non-music'} video${hidden.length > 1 ? 's' : ''} hidden`}</span><button class="pill" data-act="home-hidden">${S.showHidden ? 'Hide them' : 'Show'}</button></div>`
    : '';
  body.innerHTML = html(items.length
    ? `<div class="covers">${covers('home-c', items.slice(0, 8))}</div><h3 class="sec">${label}</h3><div class="tracks">${rows('home', items.slice(8).length ? items.slice(8) : items)}</div>${more}`
    : empty(hidden.length ? `Nothing ${podcast ? 'podcast-like' : 'musical'} here right now.` : "Couldn't load music right now.",
      `<button class="pill solid" data-genre="${esc(S.genre)}">Try again</button>${hidden.length ? ' <button class="pill" data-act="home-hidden">Show everything</button>' : ''}`));
  markCurrent();
}

let searchSeq = 0, searchTimer;
async function doSearch(q) {
  q = q.trim();
  const seq = ++searchSeq, body = $('.search-body');
  if (!q) {
    body.innerHTML = html(`<h3 class="sec">Genres</h3><div class="tiles">${TILES.map(([name, c, fg]) => `<button class="tile" style="--c:${c};--fg:${fg || '#fff'}" data-tile="${esc(name)}">${esc(name)}</button>`).join('')}</div>`);
    return;
  }
  body.innerHTML = html(skeleton());
  let r = { videos: [], playlists: [] };
  try { r = await call('search', q); } catch {}
  if (seq !== searchSeq) return;
  body.innerHTML = html((r.videos.length ? `<h3 class="sec">Songs</h3><div class="tracks">${rows('search', r.videos)}</div>` : empty(`No results for “${q}”`))
    + (r.playlists.length ? `<h3 class="sec">Playlists &amp; albums</h3><div class="grid">${cards('search-pl', r.playlists)}</div>` : ''));
  markCurrent();
}

// Queue tab search: results add to your queue instead of playing
let qSearchSeq = 0, qSearchTimer;
async function queueSearch(q) {
  q = q.trim();
  const seq = ++qSearchSeq, box = $('.q-results'), main = $('.q-main');
  $('.q-search').classList.toggle('has-text', !!$('.q-search-input').value);
  box.hidden = !q;
  main.hidden = !!q;
  if (!q) { box.innerHTML = html(''); return; }
  box.innerHTML = html(skeleton());
  let r = { videos: [] };
  try { r = await call('search', q); } catch {}
  if (seq !== qSearchSeq) return;
  const queued = new Set(S.upNext.map(x => x.videoId));
  box.innerHTML = html(r.videos.length
    ? `<p class="plabel">Tap a song to add it</p><div class="tracks">${rows('qsearch', r.videos, false)}</div>`
    : empty(`No results for “${q}”`));
  // Songs already in your queue show a tick
  $$('.q-results .row').forEach(el => el.classList.toggle('added', queued.has(el.dataset.vid)));
  markCurrent();
}

function clearQueueSearch() {
  clearTimeout(qSearchTimer);
  $('.q-search-input').value = '';
  queueSearch('');
}

async function getPlaylists() {
  if (S.cache.pl) return S.cache.pl;
  let pls = [];
  for (const id of ['FEplaylist_aggregation', 'FElibrary']) {
    try { pls = (await call('browse', id)).playlists; } catch {}
    if (pls.length) break;
  }
  pls = pls.filter(p => p.playlistId !== 'LL');
  if (pls.length) S.cache.pl = pls;
  return pls;
}

async function isLoggedIn() {
  if (S.loggedIn === null) S.loggedIn = await call('loggedIn').catch(() => null);
  return S.loggedIn;
}

let libSeq = 0;
async function loadLibrary() {
  const seq = ++libSeq, body = $('.lib-body');
  renderTabs();
  if (!(await isLoggedIn())) {
    body.innerHTML = html(empty('Sign in to YouTube to see your playlists and liked videos.', '<button class="pill solid" data-act="peek">Open YouTube to sign in</button>'));
    return;
  }
  if (S.libTab === 'liked') {
    body.innerHTML = html(skeleton());
    let r = null;
    try { r = await call('browse', 'VLLL'); } catch {}
    if (seq !== libSeq) return;
    const items = (r?.videos || []).map((v, i) => ({ ...v, playlistId: 'LL', index: Number.isInteger(v.index) ? v.index : i }));
    body.innerHTML = html(items.length ? `<div class="tracks">${rows('liked', items)}</div>` : empty('No liked videos yet.'));
  } else {
    if (!S.cache.pl) body.innerHTML = html(skeleton());
    const pls = await getPlaylists();
    if (seq !== libSeq) return;
    body.innerHTML = html(`<div class="grid">${cards('lib-pl', [LIKED, ...pls])}</div>`);
  }
  markCurrent();
}

async function loadSide() {
  const list = $('.side-list');
  if (!(await isLoggedIn())) {
    list.innerHTML = html('<p class="side-note">Sign in to YouTube to see your playlists here.</p>');
    return;
  }
  const items = [LIKED, ...(await getPlaylists()).slice(0, 15)];
  S.lists.side = items;
  list.innerHTML = html(items.map((it, i) => `<button class="side-item" data-list="side" data-i="${i}">
    ${it.liked ? `<span class="liked-tile">${IC.heart}</span>` : `<img loading="lazy" alt="" src="${esc(it.thumb || '')}">`}
    <span><b>${esc(it.title)}</b><small>${esc(it.count || 'Playlist')}</small></span></button>`).join(''));
}

let listSeq = 0;
async function openPlaylist(it) {
  const seq = ++listSeq;
  go('list');
  $('.list-head').innerHTML = html(`${it.liked ? `<span class="liked-tile list-cover">${IC.heart}</span>` : `<img class="list-cover" alt="" src="${esc(it.thumb || '')}">`}
    <div class="list-info"><p class="eyebrow">Playlist</p><h2 class="h-xl list-title">${esc(it.title || 'Playlist')}</h2><p class="list-meta">${esc(it.count || '')}</p></div>`);
  $('.list-body').innerHTML = html(skeleton());
  let r = null;
  try { r = await call('browse', 'VL' + it.playlistId); } catch {}
  if (seq !== listSeq) return;
  const items = (r?.videos || []).map((v, i) => ({ ...v, playlistId: v.playlistId || it.playlistId, index: Number.isInteger(v.index) ? v.index : i }));
  if (r?.title) $('.list-title').textContent = r.title;
  if (!it.liked && !it.thumb && items[0]) $('.list-cover').src = thumb(items[0].videoId, 'hqdefault');
  $('.list-meta').textContent = items.length ? `${items.length} tracks` : '';
  $('.list-body').innerHTML = html(items.length
    ? `<div class="list-actions"><button class="big-play" data-act="list-play" aria-label="Play">${IC.play}</button><button class="icon" data-act="list-shuffle" title="Shuffle play" aria-label="Shuffle play">${IC.shuffle}</button></div><div class="tracks">${rows('list', items)}</div>`
    : empty('This playlist is empty or private.'));
  markCurrent();
}

// hooked: lyrics panel, synced lyrics from LRCLIB
'use strict';

// state: idle | loading | synced | plain | instrumental | none | live | error
const LY = { id: null, state: 'idle', lines: null, active: -1, offset: 0, loose: false, seq: 0, raf: 0, userScroll: 0, error: '' };
// Bump LYRICS_VER when matching improves, so cached results are looked up again
const LYRICS_KEEP = 80, LYRICS_MISS_TTL = 3 * 864e5, LYRICS_VER = 4;
let lyricsCache = null, lyricsSaveTimer;

const lyricsOpen = () => S.enabled && !S.peek && S.panelOpen && S.panel === 'lyrics';

// "[01:02.34]line" → [{ t: 62.34, text: 'line' }], honouring [offset:±ms]
function parseLRC(lrc) {
  const lines = [];
  let offset = 0;
  for (const raw of String(lrc).split(/\r?\n/)) {
    const off = raw.match(/^\s*\[offset:\s*([+-]?\d+)\s*\]/i);
    if (off) { offset = +off[1] / 1000; continue; }
    const stamps = [...raw.matchAll(/\[(\d+):(\d+(?:[.:]\d+)?)\]/g)];
    if (!stamps.length) continue;
    const text = raw.replace(/\[\d+:\d+(?:[.:]\d+)?\]/g, '').replace(/<\d+:\d+(?:\.\d+)?>/g, '').trim();
    for (const s of stamps) lines.push({ t: Math.max(0, +s[1] * 60 + parseFloat(s[2].replace(':', '.')) - offset), text });
  }
  return lines.sort((a, b) => a.t - b.t);
}

async function getLyricsCache() {
  if (!lyricsCache) {
    try { lyricsCache = (await ENV.get({ lyricsCache: {} }, 'local')).lyricsCache || {}; } catch { lyricsCache = {}; }
  }
  return lyricsCache;
}

function saveLyricsCache() {
  clearTimeout(lyricsSaveTimer);
  lyricsSaveTimer = setTimeout(() => {
    const keep = Object.entries(lyricsCache).sort((a, b) => b[1].at - a[1].at).slice(0, LYRICS_KEEP);
    lyricsCache = Object.fromEntries(keep);
    try { ENV.set({ lyricsCache }, 'local'); } catch {}
  }, 500);
}

// Loads lyrics for the current track when the panel is showing
async function loadLyrics(force = false) {
  const t = S.track;
  if (!t) { LY.id = null; LY.lines = null; return renderLyrics('idle'); }
  if (!force && LY.id === t.videoId && LY.state !== 'error') {
    if (LY.lines) { syncLyrics(true); lyricsLoop(); }
    return;
  }
  const id = t.videoId, seq = ++LY.seq;
  Object.assign(LY, { id, lines: null, active: -1, offset: 0, loose: false });
  if (t.isLive) return renderLyrics('live');
  renderLyrics('loading');

  const cache = await getLyricsCache();
  let hit = cache[id];
  if (force || !hit || hit.v !== LYRICS_VER || (!hit.r && Date.now() - hit.at > LYRICS_MISS_TTL)) {
    let res;
    const duration = t.lengthSeconds || (isFinite(video()?.duration) ? video().duration : 0);
    try { res = await ENV.lyrics({ artist: t.artist, title: t.title, rawTitle: t.rawTitle, channel: t.channel, duration }); } catch { res = { error: 'offline' }; }
    if (seq !== LY.seq) return;
    if (res?.error) { LY.error = res.error; return renderLyrics('error'); }
    hit = cache[id] = { at: Date.now(), v: LYRICS_VER, r: res || null, off: hit?.off || 0 };
    saveLyricsCache();
  }
  if (seq !== LY.seq) return;
  const r = hit.r;
  LY.offset = hit.off || 0;
  LY.loose = !!r?.loose;
  if (!r) return renderLyrics('none');
  if (r.synced) {
    LY.lines = parseLRC(r.synced);
    if (LY.lines.length) { renderLyrics('synced', r); syncLyrics(true); return lyricsLoop(); }
  }
  if (r.plain) return renderLyrics('plain', r);
  renderLyrics(r.instrumental ? 'instrumental' : 'none');
}

const lyricsCredit = () => 'Lyrics from <a href="https://lrclib.net" target="_blank" rel="noopener noreferrer">LRCLIB</a>';
const lyricsMsg = (title, text, extra = '') => `<div class="lyrics-empty">${IC.lyrics}<h3>${title}</h3><p>${text}</p>${extra}</div>`;
const fmtOffset = o => (o > 0 ? '+' : o < 0 ? '−' : '') + Math.abs(o).toFixed(1) + 's';

function renderLyrics(state, r) {
  LY.state = state;
  const body = $('.pb-lyrics');
  if (!body) return;
  const t = S.track;
  const note = n => n ? `<p class="ly-note">${n}</p>` : '';
  const guess = note(r?.guess && `Best match on LRCLIB: “${esc(r.track)}” by ${esc(r.artist)}.`);
  const timing = note(LY.loose && 'This video is a different length from the version LRCLIB has, so the timing may be off. Nudge it with − and + below.');
  const views = {
    idle: () => lyricsMsg('No track playing', 'Play something and its lyrics show up here.'),
    loading: () => `<div class="ly-loading">${skeleton()}</div>`,
    live: () => lyricsMsg('Live stream', 'Lyrics aren’t available for live streams.'),
    instrumental: () => lyricsMsg('Instrumental', 'No lyrics here, just the music.'),
    none: () => lyricsMsg('No lyrics found', `LRCLIB doesn’t have lyrics for “${esc(t?.title)}” yet.`,
      '<a class="pill" href="https://lrclib.net" target="_blank" rel="noopener noreferrer">Add them on LRCLIB</a>'),
    error: () => lyricsMsg('Couldn’t load lyrics', LY.error === 'busy' ? 'LRCLIB is busy right now. Try again in a minute.' : 'hooked couldn’t reach LRCLIB. Check your connection and try again.',
      '<button class="pill" data-act="lyrics-retry">Try again</button>'),
    plain: () => `<div class="ly ly-plain">
        ${guess}<p class="ly-note">These lyrics aren’t synced to the music.</p>
        ${r.plain.trim().split(/\n\s*\n/).map(s => `<p>${esc(s.trim())}</p>`).join('')}
      </div><div class="ly-foot"><span>${lyricsCredit(r)}</span></div>`,
    synced: () => `<div class="ly ly-synced">
        ${guess}${timing}
        ${LY.lines.map((l, i) => `<button class="ly-line${l.text ? '' : ' gap'}" data-lyt="${i}">${l.text ? esc(l.text) : '♪'}</button>`).join('')}
      </div>
      <div class="ly-foot"><span>${lyricsCredit(r)}</span>
        <span class="ly-off"><button data-act="ly-sooner" title="Show lyrics sooner" aria-label="Show lyrics sooner">−</button><span class="ly-off-v" title="Lyrics timing">${fmtOffset(LY.offset)}</span><button data-act="ly-later" title="Show lyrics later" aria-label="Show lyrics later">+</button></span>
      </div>`
  };
  body.innerHTML = html(views[state]());
  body.scrollTop = 0;
  app.dataset.lyrics = state;
}

// Index of the line being sung at time t
function lyricAt(t) {
  const L = LY.lines;
  let lo = 0, hi = L.length - 1, i = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (L[mid].t <= t) { i = mid; lo = mid + 1; } else hi = mid - 1;
  }
  return i;
}

function syncLyrics(force = false) {
  if (!LY.lines?.length || LY.state !== 'synced' || S.ad) return;
  const v = video();
  if (!v) return;
  // Light each line a moment early so it's on screen as it's sung
  const i = lyricAt(v.currentTime - LY.offset + 0.2);
  if (i === LY.active && !force) return;
  LY.active = i;
  const lines = $$('.ly-line');
  lines.forEach((el, n) => { el.classList.toggle('on', n === i); el.classList.toggle('past', n < i); });
  if (Date.now() - LY.userScroll < 3000) return;
  const body = $('.pb-lyrics'), el = lines[Math.max(i, 0)];
  if (!body || !el) return;
  const top = el.offsetTop - body.clientHeight * 0.38 + el.offsetHeight / 2;
  const smooth = !force && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  body.scrollTo({ top: Math.max(0, top), behavior: smooth ? 'smooth' : 'auto' });
}

function lyricsLoop() {
  cancelAnimationFrame(LY.raf);
  const tick = () => {
    if (!lyricsOpen() || LY.state !== 'synced') return;
    syncLyrics();
    LY.raf = requestAnimationFrame(tick);
  };
  LY.raf = requestAnimationFrame(tick);
}

function seekLyric(i) {
  const line = LY.lines?.[i], v = video();
  if (!line || !v || S.ad) return;
  v.currentTime = Math.max(0, line.t + LY.offset);
  LY.userScroll = 0;
  if (v.paused) togglePlay();
  syncLyrics(true);
}

function nudgeLyrics(by) {
  LY.offset = Math.round((LY.offset + by) * 10) / 10;
  const el = $('.ly-off-v');
  if (el) el.textContent = fmtOffset(LY.offset);
  if (lyricsCache?.[LY.id]) { lyricsCache[LY.id].off = LY.offset; saveLyricsCache(); }
  LY.userScroll = 0;
  syncLyrics(true);
}

function bindLyrics() {
  const body = $('.pb-lyrics');
  // Pause auto-scroll while the user scrolls the lyrics themselves
  ['wheel', 'touchmove'].forEach(ev => body.addEventListener(ev, () => { LY.userScroll = Date.now(); }, { passive: true }));
  body.addEventListener('pointerdown', e => { if (e.target === body) LY.userScroll = Date.now(); });
}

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

})();
