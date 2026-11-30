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
