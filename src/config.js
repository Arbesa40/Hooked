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
  ...DEFAULTS, view: 'home', lastView: 'home', panel: 'queue', panelOpen: innerWidth > 1100,
  track: null, queue: [], queueTitle: 'Up next', inPlaylist: false, ad: false, peek: false, peekForAd: false,
  upNext: [], resume: null, showHidden: false,
  recent: [], hist: [], homeTab: 'foryou', genre: 'For you', libTab: 'playlists', lists: {}, cache: {}, loggedIn: null
};

let host, root, app, boundVideo = null, dragging = false, goingBack = false, advancedFor = null, lastHref = location.href;
let userPaused = false, pendingId = null;
