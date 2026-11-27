// Builds dist/hooked.user.js: node build-lite.js
const fs = require('fs');
const path = require('path');

const read = file => fs.readFileSync(path.join(__dirname, file), 'utf8');
const manifest = JSON.parse(read('manifest.json'));
const { version } = manifest;
// Content scripts in manifest order
const content = manifest.content_scripts.find(c => c.css).js.map(read).join('\n');

const out = `// ==UserScript==
// @name         hooked lite
// @namespace    hooked
// @version      ${version}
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
const HOOKED_UI_CSS = ${JSON.stringify(read('ui.css'))};
const HOOKED_PAGE_CSS = ${JSON.stringify(read('content.css'))};
${read('color.js')}
${read('lrclib.js')}
${read('lite-shim.js')}
${read('page.js')}
${content}
})();
`;

// Brave treats "{{" as a scriptlet placeholder
if (out.includes('{{')) throw new Error('Output contains "{{", which Brave scriptlets treat as a placeholder');

fs.mkdirSync(path.join(__dirname, 'dist'), { recursive: true });
fs.writeFileSync(path.join(__dirname, 'dist', 'hooked.user.js'), out);
console.log(`dist/hooked.user.js written (${(out.length / 1024).toFixed(1)} KB)`);
