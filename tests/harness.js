// Loads hooked's plain scripts into a sandbox and returns the named globals
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const stubs = () => ({
  console, URL, URLSearchParams, setTimeout, clearTimeout, setInterval, clearInterval,
  innerWidth: 1280,
  location: { href: 'https://www.youtube.com/', pathname: '/', search: '', hash: '' },
  window: { addEventListener() {}, postMessage() {} },
  document: { querySelector: () => null, querySelectorAll: () => [] }
});

function load(files, names, extra = {}) {
  const ctx = vm.createContext({ ...stubs(), ...extra });
  const code = files.map(f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8')).join('\n');
  return vm.runInContext(`${code}\n;({ ${names.join(', ')} })`, ctx);
}

module.exports = { load };
