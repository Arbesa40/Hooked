// hooked popup
const $ = id => document.getElementById(id);

function show(on) {
  $('enabled').checked = on;
  $('card').classList.toggle('on', on);
  $('status').textContent = on ? 'On · YouTube is now a music player' : 'Off · normal YouTube';
}

chrome.storage.sync.get({ enabled: false, showFab: true, blockAds: false }).then(s => {
  show(s.enabled);
  $('fab').checked = s.showFab;
  $('ads').checked = s.blockAds;
});

$('enabled').addEventListener('change', e => {
  show(e.target.checked);
  chrome.storage.sync.set({ enabled: e.target.checked });
});

$('fab').addEventListener('change', e => chrome.storage.sync.set({ showFab: e.target.checked }));
$('ads').addEventListener('change', e => chrome.storage.sync.set({ blockAds: e.target.checked }));

// Show "Open YouTube" when not on YouTube
chrome.tabs.query({ active: true, currentWindow: true }).then(([tab]) => {
  if (!/^https:\/\/(www|m)\.youtube\.com\//.test(tab?.url || '')) $('open').hidden = false;
});

$('open').addEventListener('click', () => chrome.tabs.create({ url: 'https://www.youtube.com/' }));
