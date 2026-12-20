// Goldplay dev smoke test (not part of the shipped app): stubs a minimal DOM
// and executes every game module end-to-end. Run: node scripts/smoke.js
const fs = require('fs');
const path = require('path');

const ROOT = require('path').join(__dirname, '..', 'public', 'js');

/* ---------- in-memory storage ---------- */
function makeStorage() {
  const m = new Map();
  return {
    getItem: k => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: k => m.delete(k),
    clear: () => m.clear(),
  };
}
global.localStorage = makeStorage();
global.sessionStorage = makeStorage();

/* ---------- element stub ---------- */
let elCount = 0;
function makeEl(tag) {
  const listeners = {};
  const el = {
    _id: ++elCount,
    tagName: (tag || 'div').toUpperCase(),
    textContent: '',
    innerHTML: '',
    value: '17',
    disabled: false,
    className: '',
    style: {},
    width: 640,
    height: 320,
    dataset: {},
    children: [],
    classList: {
      _set: new Set(),
      add(...cs) { cs.forEach(c => this._set.add(c)); },
      remove(...cs) { cs.forEach(c => this._set.delete(c)); },
      toggle(c, force) {
        const want = force === undefined ? !this._set.has(c) : !!force;
        if (want) this._set.add(c); else this._set.delete(c);
      },
      contains(c) { return this._set.has(c); },
    },
    addEventListener(type, fn) { (listeners[type] = listeners[type] || []).push(fn); },
    removeEventListener() {},
    click() { (listeners.click || []).forEach(fn => fn({ target: el })); },
    appendChild(child) { el.children.push(child); return child; },
    closest() { return makeEl('div'); },
    getContext() { return makeCtx(); },
    setAttribute() {},
    getAttribute() { return null; },
  };
  return el;
}

function makeCtx() {
  const gradient = { addColorStop() {} };
  return new Proxy({}, {
    get(target, prop) {
      if (prop === 'createRadialGradient' || prop === 'createLinearGradient') return () => gradient;
      if (prop === 'measureText') return () => ({ width: 10 });
      if (typeof prop === 'string' && !(prop in target)) {
        target[prop] = (...a) => {};
      }
      return target[prop];
    },
    set(target, prop, value) { target[prop] = value; return true; },
  });
}

const byId = new Map();
global.document = {
  getElementById(id) {
    if (!byId.has(id)) byId.set(id, makeEl('div'));
    return byId.get(id);
  },
  createElement(tag) { return makeEl(tag); },
  querySelector() { return makeEl('div'); },
  querySelectorAll() { return []; },
};

global.window = global;
window.addEventListener = () => {};
window.dispatchEvent = () => true;
window.scrollTo = () => {};
window.requestAnimationFrame = cb => setTimeout(() => cb(performance.now()), 16);
window.cancelAnimationFrame = id => clearTimeout(id);
global.cancelAnimationFrame = window.cancelAnimationFrame;
window.CustomEvent = class CustomEvent { constructor(type, init) { this.type = type; this.detail = init && init.detail; } };
global.CustomEvent = window.CustomEvent;

/* ---------- load modules in page order ---------- */
for (const f of ['audio.js', 'wallet.js', 'slots.js', 'blackjack.js', 'roulette.js', 'crash.js', 'app.js']) {
  const code = fs.readFileSync(path.join(ROOT, f), 'utf8');
  // eslint-disable-next-line no-eval
  eval(code);
  console.log('loaded', f);
}

const sleep = ms => new Promise(r => setTimeout(r, ms));
const log = (...a) => console.log('•', ...a);

(async function run() {
  const W = global.Wallet;
  console.log('starting balance =', W.balance());
  if (W.balance() !== 1000) throw new Error('expected 1000 starting chips');

  // --- slots ---
  document.getElementById('slotSpinBtn').click();
  await sleep(1800);
  log('after slots: balance =', W.balance(), '| stats =', JSON.stringify(W.stats()));
  if (W.stats().rounds !== 1) throw new Error('slot round not recorded');

  // --- blackjack: auto-play with basic-ish policy (stand on 17+) ---
  document.getElementById('bjDealBtn').click();
  for (let i = 0; i < 12; i++) {
    const hit = document.getElementById('bjHitBtn');
    const stand = document.getElementById('bjStandBtn');
    const total = parseInt(document.getElementById('playerTotal').textContent, 10);
    if (!hit.disabled && total < 17) { hit.click(); await sleep(50); continue; }
    if (!stand.disabled) { stand.click(); break; }
    await sleep(50);
  }
  await sleep(100);
  log('after blackjack: balance =', W.balance(), '| stats =', JSON.stringify(W.stats()));
  if (W.stats().rounds !== 2) throw new Error('blackjack round not recorded');

  // --- roulette: spin (4.2s animation) ---
  document.getElementById('rouletteSpinBtn').click();
  await sleep(4800);
  log('after roulette: balance =', W.balance(), '| stats =', JSON.stringify(W.stats()));
  if (W.stats().rounds !== 3) throw new Error('roulette round not recorded');

  // --- crash: place bet and cash out quickly ---
  document.getElementById('crashPlaceBtn').click();
  await sleep(250);
  const cashout = document.getElementById('crashCashoutBtn');
  if (!cashout.disabled) cashout.click();
  await sleep(100);
  log('after crash: balance =', W.balance(), '| stats =', JSON.stringify(W.stats()));
  if (W.stats().rounds !== 4) throw new Error('crash round not recorded');

  // --- wallet integrity: balance + stats are consistent non-negative numbers ---
  const b = W.balance();
  if (!Number.isFinite(b) || b < 0) throw new Error('bad balance');
  log('SMOKE OK — all four games executed end-to-end');
  process.exit(0);
})().catch(e => { console.error('SMOKE FAILED:', e); process.exit(1); });
