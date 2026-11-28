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
