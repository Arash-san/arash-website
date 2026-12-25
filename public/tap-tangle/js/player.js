// A phone: join, pick a critter, then lie on the table as a board full of critters to grab.
import { Net } from './net.js?v=45afa012fa';
import { CHARS, CHAR_BY_ID, charSVG } from './chars.js?v=45afa012fa';
import { $, esc, logo } from './main.js?v=45afa012fa';
import { sfx, unlockAudio } from './audio.js?v=45afa012fa';
import { burst, confetti } from './fx.js?v=45afa012fa';

const POINTS = { normal: 1, gold: 3, fake: -2 };
let net;
let code = '';
let extra = false;
let me = null; // {pid, secret, name, char}
let lobby = null;
let screen = '';
let slots = 2;
let tiles = new Map(); // id -> {el, slot, kind, char}
let playEnd = 0;
let playDur = 60;
let chosen = null;
let wake = null;

const idKey = () => `tt-id-${code}`;

export function startPlayer(c, asExtra) {
  code = String(c || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
  extra = asExtra;
  document.body.className = 'page-phone';
  me = JSON.parse(localStorage.getItem(idKey()) || 'null');
  if (me && !!me.extra !== extra) me = null;
  net = new Net(() => {
    if (me) net.send({ t: 'join', code, pid: me.pid, secret: me.secret });
    else if (extra && screen === 'extra-wait') net.send({ t: 'join', code, extra: true });
    else net.send({ t: 'peek', code });
  });
  net.on('lobby', (m) => {
    lobby = m;
    if (!me) {
      if (extra) { if (!screen) renderExtraIntro(); return; }
      if (screen === 'join') refreshPicker();
      else if (!screen || screen === 'noroom') renderJoin();
      return;
    }
    if (screen === 'wait' || (m.state === 'lobby' && screen !== 'simple')) renderWait();
  });
  net.on('joined', (m) => {
    me = { pid: m.pid, secret: m.secret, name: m.name, char: m.char, extra: !!m.extra };
    localStorage.setItem(idKey(), JSON.stringify(me));
    if (m.name) localStorage.setItem('tt-name', m.name);
    if (screen !== 'play' && screen !== 'countdown') { screen = ''; renderWait(); }
  });
  net.on('error', (m) => {
    if (m.code === 'noroom') { localStorage.removeItem(idKey()); me = null; return renderNoRoom(m.msg); }
    if (m.code === 'taken') { chosen = null; refreshPicker(); }
    toast(m.msg);
    const b = $('#joinBtn'); if (b) b.disabled = false;
  });
  net.on('layout', (m) => { slots = m.slots; if (screen === 'play') buildBoard(); });
  net.on('countdown', (m) => countdown(m));
  net.on('play', (m) => play(m));
  net.on('tile', (m) => addTile(m));
  net.on('gone', (m) => goneTile(m));
  net.on('phase', (m) => { if (screen === 'play') phase(m.phase); });
  net.on('results', (m) => results(m));
  net.on('kicked', () => { localStorage.removeItem(idKey()); me = null; net.close(); simple('You were removed from the room', 'The host took you out of this game. You can join again with the code.', 'Join again', () => { location.reload(); }); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && wake === 'lost') keepAwake(); });
  // any touch (re)starts sound and keeps the screen awake, even after a reload
  document.addEventListener('pointerdown', () => { unlockAudio(); if (wake !== 'on' && me) keepAwake(); }, { capture: true });
  // no zooming, no long press menus while playing
  document.addEventListener('contextmenu', (e) => { if (screen === 'play') e.preventDefault(); });
  document.addEventListener('gesturestart', (e) => e.preventDefault());
  setupFullscreen();
  screen = '';
  $('#app').innerHTML = `<div class="phone-loading">${logo('small')}<p>Connecting to room <b>${esc(code)}</b>…</p></div>`;
}

async function keepAwake() {
  try {
    if (!('wakeLock' in navigator)) { wake = 'none'; return; }
    const l = await navigator.wakeLock.request('screen');
    wake = 'on';
    l.addEventListener('release', () => { wake = 'lost'; });
  } catch { wake = 'lost'; }
}

// ------------------------------------------------------------------ full screen
// Browsers allow full screen only from a tap, so it starts with "Join" and comes back on the
// next tap of a round if the system dropped it. Leaving it with the button turns that off.
const FS_ICON_IN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></svg>';
const FS_ICON_OUT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5"/></svg>';
const fsCan = () => !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);
const fsOn = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
const standalone = () => navigator.standalone === true || matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches;
const fsWanted = () => localStorage.getItem('tt-fs') !== 'off';

function enterFS() {
  if (!fsCan() || fsOn()) return;
  const el = document.documentElement;
  const p = el.requestFullscreen ? el.requestFullscreen({ navigationUI: 'hide' }) : el.webkitRequestFullscreen?.();
  // a phone lying flat flips between portrait and landscape: hold it in portrait where allowed
  Promise.resolve(p).then(() => window.screen.orientation?.lock?.('portrait').catch(() => {}), () => {});
}

function exitFS() {
  try { window.screen.orientation?.unlock?.(); } catch {}
  (document.exitFullscreen || document.webkitExitFullscreen)?.call(document)?.catch?.(() => {});
}

function setupFullscreen() {
  if (standalone()) return; // opened from the home screen: already full screen
  const b = document.createElement('button');
  b.className = 'fs-btn';
  b.id = 'fsBtn';
  b.setAttribute('aria-label', 'Full screen');
  document.body.appendChild(b);
  const sync = () => {
    b.innerHTML = fsOn() ? FS_ICON_OUT : FS_ICON_IN;
    b.setAttribute('aria-label', fsOn() ? 'Leave full screen' : 'Full screen');
  };
  sync();
  document.addEventListener('fullscreenchange', sync);
  document.addEventListener('webkitfullscreenchange', sync);
  b.onclick = () => {
    if (!fsCan()) return fsHelp();
    if (fsOn()) { localStorage.setItem('tt-fs', 'off'); exitFS(); }
    else { localStorage.removeItem('tt-fs'); enterFS(); }
  };
  // pointerup counts as a user tap for the Fullscreen API (pointerdown from a finger does not)
  document.addEventListener('pointerup', () => {
    if (fsWanted() && me && (screen === 'countdown' || screen === 'play')) enterFS();
  }, { capture: true });
}

function fsHelp() {
  // iPhone Safari has no full screen for web pages; a home screen icon opens without browser bars
  const sheet = document.createElement('div');
  sheet.className = 'sheet';
  sheet.innerHTML = `<div class="sheet-card fs-help"><h3>Full screen on iPhone</h3>
    <p>Safari can't hide its bars for a web page. For a full screen board:</p>
    <ol><li>Tap the <b>Share</b> button <span class="fs-share">⬆︎</span></li><li>Choose <b>Add to Home Screen</b></li><li>Open <b>Tap Tangle</b> from your home screen and type the room code <b>${esc(code)}</b></li></ol>
    <div class="sheet-actions"><button class="btn btn-pink" id="fsOk">Got it</button></div></div>`;
  document.body.appendChild(sheet);
  $('#fsOk').onclick = () => sheet.remove();
  sheet.onclick = (e) => { if (e.target === sheet) sheet.remove(); };
}

function toast(msg) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 2800);
}

function simple(title, text, btn, fn) {
  screen = 'simple';
  $('#app').innerHTML = `<main class="phone-simple">${logo('small')}<h2>${esc(title)}</h2><p>${esc(text)}</p>${btn ? `<button class="btn btn-pink" id="simpleBtn">${esc(btn)}</button>` : ''}</main>`;
  if (btn) $('#simpleBtn').onclick = fn;
}

function renderNoRoom(msg) {
  screen = 'noroom';
  $('#app').innerHTML = `<main class="phone-simple">${logo('small')}<h2>Room ${esc(code)} not found</h2><p>${esc(msg)}</p>
    <form id="f2" class="code-form"><input id="c2" class="code-input" maxlength="4" placeholder="CODE" autocapitalize="characters" spellcheck="false"><button class="btn btn-pink">Join</button></form></main>`;
  $('#c2').addEventListener('input', (e) => { e.target.value = e.target.value.toUpperCase().replace(/[^A-Z]/g, ''); });
  $('#f2').onsubmit = (e) => { e.preventDefault(); const v = $('#c2').value; if (v.length === 4) location.search = `?join=${v}`; };
}

// ------------------------------------------------------------------ join
function takenSet() {
  return new Set((lobby?.players || []).filter((p) => p.pid !== me?.pid).map((p) => p.char));
}

function renderJoin() {
  screen = 'join';
  const taken = takenSet();
  if (!chosen || taken.has(chosen)) {
    const free = CHARS.filter((c) => !taken.has(c.id));
    chosen = free.length ? free[Math.floor(Math.random() * free.length)].id : null;
  }
  $('#app').innerHTML = `<main class="phone-join">
    <header class="pj-head">${logo('small')}<div class="pj-room">Room <b>${esc(code)}</b></div></header>
    <label class="pj-label" for="nameIn">Your name</label>
    <input id="nameIn" class="name-input" maxlength="14" placeholder="e.g. Sam" autocomplete="nickname" value="${esc(localStorage.getItem('tt-name') || '')}">
    <div class="pj-label">Pick your critter <span class="pj-sub">you will hunt for this face</span></div>
    <div class="picker" id="picker"></div>
    <div class="pj-foot">
      <div class="pj-chosen" id="chosenBox"></div>
      <button class="btn btn-pink btn-big" id="joinBtn">Join the game</button>
      <a class="pj-extra" href="?board=${esc(code)}">Spare phone or tablet? Use it as an extra board</a>
    </div>
  </main>`;
  refreshPicker();
  $('#picker').onclick = (e) => {
    const b = e.target.closest('button[data-c]');
    if (!b || b.disabled) return;
    chosen = b.dataset.c;
    sfx.pop();
    refreshPicker();
  };
  $('#joinBtn').onclick = () => {
    unlockAudio();
    const name = $('#nameIn').value.trim();
    if (!name) { $('#nameIn').focus(); $('#nameIn').classList.add('shake'); setTimeout(() => $('#nameIn').classList.remove('shake'), 500); return; }
    if (!chosen) return toast('Pick a critter first');
    keepAwake();
    if (fsWanted()) enterFS();
    $('#joinBtn').disabled = true;
    net.send({ t: 'join', code, name, char: chosen });
  };
}

function refreshPicker() {
  const box = $('#picker');
  if (!box) return;
  const taken = takenSet();
  if (chosen && taken.has(chosen)) chosen = null;
  box.innerHTML = CHARS.map((c) => {
    const t = taken.has(c.id);
    return `<button data-c="${c.id}" class="pick ${chosen === c.id ? 'on' : ''} ${t ? 'taken' : ''}" ${t ? 'disabled' : ''} style="--bg:${c.bg}" aria-label="${esc(c.name)}">${charSVG(c.id)}${t ? '<span class="taken-tag">taken</span>' : ''}</button>`;
  }).join('');
  const cb = $('#chosenBox');
  if (cb) cb.innerHTML = chosen ? `<span class="cb-art" style="background:${CHAR_BY_ID[chosen].bg}">${charSVG(chosen)}</span><span><small>You are</small><b>${esc(CHAR_BY_ID[chosen].name)}</b></span>` : '<span>Pick a critter</span>';
}

// ------------------------------------------------------------------ waiting room
function renderWait() {
  if (extra) return renderExtraWait();
  if (!me) return;
  if (lobby && lobby.state !== 'lobby' && lobby.state !== 'results' && screen !== 'wait') { /* a round is on; the server sends play */ }
  const c = CHAR_BY_ID[me.char];
  const n = lobby?.players.length || 1;
  const others = (lobby?.players || []).filter((p) => p.pid !== me.pid);
  const prevScreen = screen;
  screen = 'wait';
  if (prevScreen === 'wait' && $('#waitOthers')) {
    $('#waitOthers').innerHTML = othersHTML(others);
    $('#waitCount').textContent = `${n} player${n > 1 ? 's' : ''} in room ${code}`;
    return;
  }
  $('#app').innerHTML = `<main class="phone-wait" style="--bg:${c.bg}">
    <div class="pw-top"><span id="waitCount">${n} player${n > 1 ? 's' : ''} in room ${esc(code)}</span><button class="link-btn" id="changeBtn">Change</button></div>
    <div class="pw-you">
      <div class="pw-label">This is you, <b>${esc(me.name)}</b>!</div>
      <div class="pw-art wobble">${charSVG(me.char)}</div>
      <div class="pw-name">${esc(c.name)}</div>
      <div class="pw-twin"><span class="pw-twin-art">${charSVG(me.char, true)}</span><span>Its <b>evil twin</b> costs you 2 points. Don't touch it!</span></div>
    </div>
    <div class="pw-steps">
      <div><b>When the host starts:</b> put this phone face up in the middle of the table.</div>
      <div>Tap <b>your</b> critter on <b>any</b> phone. Be quick!</div>
    </div>
    <div class="pw-others" id="waitOthers">${othersHTML(others)}</div>
    <button class="link-btn faint" id="leaveBtn">Leave room</button>
  </main>`;
  $('#changeBtn').onclick = () => changeCritter();
  $('#leaveBtn').onclick = () => {
    if (!confirm('Leave this room?')) return;
    net.send({ t: 'leave' });
    localStorage.removeItem(idKey());
    me = null;
    renderJoin();
  };
}

function othersHTML(others) {
  if (!others.length) return '<span class="faint">Waiting for friends to join…</span>';
  return others.map((p) => `<span class="ow" style="background:${CHAR_BY_ID[p.char]?.bg}" title="${esc(p.name)}">${charSVG(p.char)}</span>`).join('');
}

function changeCritter() {
  if (lobby && lobby.state !== 'lobby' && lobby.state !== 'results') return toast('Wait for this round to end');
  chosen = me.char;
  const sheet = document.createElement('div');
  sheet.className = 'sheet';
  sheet.innerHTML = `<div class="sheet-card"><div class="pj-label">Your name</div><input id="nameIn2" class="name-input" maxlength="14" value="${esc(me.name)}"><div class="pj-label">Pick your critter</div><div class="picker" id="picker"></div><div class="sheet-actions"><button class="btn btn-ghost" id="cancelPick">Cancel</button><button class="btn btn-pink" id="okPick">Done</button></div></div>`;
  document.body.appendChild(sheet);
  refreshPicker();
  $('#picker', sheet).onclick = (e) => { const b = e.target.closest('button[data-c]'); if (!b || b.disabled) return; chosen = b.dataset.c; refreshPicker(); };
  $('#cancelPick').onclick = () => sheet.remove();
  $('#okPick').onclick = () => {
    net.send({ t: 'pick', char: chosen, name: $('#nameIn2').value.trim() });
    sheet.remove();
  };
}

// ------------------------------------------------------------------ extra board
function renderExtraIntro() {
  screen = 'extra-intro';
  $('#app').innerHTML = `<main class="phone-simple">${logo('small')}<h2>Extra board</h2><p>This device joins room <b>${esc(code)}</b> as an extra board: no critter of its own, just more places for critters to pop up. Great for tablets!</p><button class="btn btn-yellow" id="exBtn">Use as extra board</button><a class="pj-extra" href="?join=${esc(code)}">No, I want to play</a></main>`;
  $('#exBtn').onclick = () => { unlockAudio(); keepAwake(); if (fsWanted()) enterFS(); screen = 'extra-wait'; net.send({ t: 'join', code, extra: true }); };
}

function renderExtraWait() {
  screen = 'wait';
  $('#app').innerHTML = `<main class="phone-simple">${logo('small')}<h2>Extra board ready</h2><p>Put this device face up with the phones when the round starts.</p><div class="parade-mini">${CHARS.slice(0, 6).map((c) => `<span class="ow" style="background:${c.bg}">${charSVG(c.id)}</span>`).join('')}</div></main>`;
}

// ------------------------------------------------------------------ countdown & board
function countdown(m) {
  screen = 'countdown';
  tiles.clear();
  keepAwake();
  const c = me?.char && !extra ? CHAR_BY_ID[me.char] : null;
  $('#app').innerHTML = `<main class="phone-count" style="--bg:${c ? c.bg : '#4fc3ff'}">
    <div class="pc-msg">Put me down in the middle!</div>
    ${c ? `<div class="pc-art">${charSVG(c.id)}</div><div class="pc-find">Find <b>${esc(c.name)}</b> on any phone</div>` : '<div class="pc-art">📱</div>'}
    <div class="pc-num" id="pcn"></div>
  </main>`;
  const t0 = performance.now();
  let last = -1;
  const step = () => {
    if (screen !== 'countdown') return;
    const left = m.ms - (performance.now() - t0);
    const n = Math.ceil(left / 1000) - 1;
    if (n !== last) { last = n; const el = $('#pcn'); if (el) { el.textContent = n >= 1 && n <= 3 ? n : n <= 0 ? 'GO!' : ''; el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); } }
    if (left > 0) requestAnimationFrame(step);
  };
  step();
}

function play(m) {
  playEnd = performance.now() + m.ms;
  playDur = m.duration;
  if (screen === 'play') return;
  screen = 'play';
  buildBoard();
}

function buildBoard() {
  tiles.clear();
  $('#app').innerHTML = `<main class="phone-board slots-${slots}" id="board">
    <div class="time-line"><i id="tline"></i></div>
    ${Array.from({ length: slots }, (_, i) => `<div class="slot" data-s="${i}"><div class="slot-empty"></div></div>`).join('')}
  </main>`;
  const board = $('#board');
  board.addEventListener('pointerdown', onTap, { passive: false });
  const line = () => {
    if (screen !== 'play') return;
    const left = Math.max(0, playEnd - performance.now());
    const el = $('#tline');
    if (el) el.style.transform = `scaleX(${left / (playDur * 1000)})`;
    requestAnimationFrame(line);
  };
  line();
}

function addTile(m) {
  if (screen !== 'play') return;
  const slot = document.querySelector(`.slot[data-s="${m.slot}"]`);
  if (!slot) return;
  slot.querySelector('.tile')?.remove();
  const c = CHAR_BY_ID[m.char];
  const el = document.createElement('div');
  el.className = `tile ${m.kind}`;
  el.dataset.id = m.id;
  el.dataset.char = m.char;
  el.style.setProperty('--bg', c.bg);
  el.style.setProperty('--ttl', `${m.ttl}ms`);
  el.innerHTML = `<div class="tile-ring"></div><div class="tile-art">${charSVG(m.char, m.kind === 'fake')}</div>${m.kind === 'gold' ? '<div class="gold-badge">+3</div><div class="shine"></div>' : ''}`;
  slot.appendChild(el);
  tiles.set(m.id, { el, slot: m.slot, kind: m.kind, char: m.char });
}

function onTap(e) {
  e.preventDefault();
  const el = e.target.closest('.tile');
  if (!el || el.classList.contains('hit')) return;
  const id = +el.dataset.id;
  const t = tiles.get(id);
  if (!t) return;
  net.send({ t: 'tap', id });
  hit(t, POINTS[t.kind], e);
  tiles.delete(id);
}

function hit(t, delta, e) {
  const el = t.el;
  el.classList.add('hit', t.kind === 'fake' ? 'hit-fake' : 'hit-good');
  const slot = el.parentElement;
  const r = slot.getBoundingClientRect();
  const x = e ? e.clientX - r.left : r.width / 2;
  const y = e ? e.clientY - r.top : r.height / 2;
  const pts = document.createElement('div');
  pts.className = `pts ${t.kind}`;
  pts.textContent = delta > 0 ? `+${delta}` : `${delta}`;
  if (t.kind === 'fake') pts.innerHTML = `${delta} <small>${esc(CHAR_BY_ID[t.char].name)}</small>`;
  pts.style.left = `${x}px`; pts.style.top = `${y}px`;
  slot.appendChild(pts);
  burst(slot, x, y, t.kind === 'gold' ? '#ffd23f' : t.kind === 'fake' ? '#ff2a3d' : CHAR_BY_ID[t.char].bg, t.kind === 'gold' ? 20 : 12);
  if (t.kind === 'gold') sfx.gold(); else if (t.kind === 'fake') sfx.fake(); else sfx.pop();
  try { navigator.vibrate?.(t.kind === 'fake' ? [60, 40, 60] : 25); } catch {}
  setTimeout(() => pts.remove(), 800);
  setTimeout(() => el.remove(), 380);
}

function goneTile(m) {
  const t = tiles.get(m.id);
  if (!t) return;
  tiles.delete(m.id);
  if (m.how === 'tap') { hit(t, m.delta); return; } // tapped somewhere else? (only this phone sees its own tiles)
  t.el.classList.add('bye');
  setTimeout(() => t.el.remove(), 300);
}

function phase(p) {
  const b = $('#board');
  if (!b) return;
  b.classList.toggle('frenzy', p === 'frenzy');
}

// ------------------------------------------------------------------ results
function results(m) {
  screen = 'results';
  tiles.clear();
  if (extra || !me) {
    const w = m.list[0];
    $('#app').innerHTML = `<main class="phone-simple">${logo('small')}<h2>${w ? `${esc(w.name)} wins!` : 'Round over'}</h2>${w ? `<div class="pr-art" style="background:${CHAR_BY_ID[w.char].bg}">${charSVG(w.char)}</div>` : ''}<p>Look at the big screen for the podium.</p></main>`;
    return;
  }
  const mine = m.list.find((e) => e.pid === me.pid);
  if (!mine) return renderWait();
  const c = CHAR_BY_ID[me.char];
  const myAwards = m.awards.filter((a) => a.pid === me.pid);
  const place = mine.rank;
  const won = place === 1 && mine.score > 0;
  $('#app').innerHTML = `<main class="phone-results ${won ? 'won' : ''}" style="--bg:${c.bg}">
    <div class="pr-place">${won ? 'You win!' : `#${place}`}<small>of ${m.list.length}</small></div>
    <div class="pr-art ${won ? 'dance' : place === m.list.length && m.list.length > 1 ? 'sad' : 'wobble'}">${won ? '<div class="crown">👑</div>' : ''}${charSVG(me.char)}</div>
    <div class="pr-score">${mine.score} <small>points</small></div>
    <div class="pr-stats"><span><b>${mine.grabs}</b> grabs</span><span><b>${mine.golds}</b> gold</span><span><b>${mine.fooled}</b> twins</span>${mine.best ? `<span><b>${(mine.best / 1000).toFixed(2)}s</b> best</span>` : ''}</div>
    ${myAwards.map((a) => `<div class="pr-award">🏅 ${esc(a.title)}</div>`).join('')}
    <div class="pr-wait">The host can start the next round. Pick your phone back up!</div>
    <button class="link-btn" id="changeBtn2">Change critter</button>
  </main>`;
  $('#changeBtn2').onclick = () => changeCritter();
  if (won) { confetti(document.body, 90); sfx.fanfare(); }
}
