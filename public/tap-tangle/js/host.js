// The big screen: QR code and lobby, the live scoreboard, the podium.
import { Net } from './net.js?v=45afa012fa';
import { CHAR_BY_ID, charSVG } from './chars.js?v=45afa012fa';
import { $, esc, logo, parade } from './main.js?v=45afa012fa';
import { sfx, unlockAudio, startMusic, stopMusic, isMuted, setMuted } from './audio.js?v=45afa012fa';
import { confetti } from './fx.js?v=45afa012fa';

let net;
let room = null; // {code, hostKey}
let lobby = null;
let screen = '';
let settings = JSON.parse(localStorage.getItem('tt-settings') || '{"duration":60,"imposters":true}');
let scores = {};
let order = [];
let timerEnd = 0;
let duration = 60;
let raf = 0;
let known = new Set();

const joinURL = (code) => `${location.origin}${location.pathname}?join=${code}`;

export function startHost() {
  document.body.className = 'page-host';
  const saved = JSON.parse(sessionStorage.getItem('tt-host') || 'null');
  net = new Net(() => net.send({ t: 'host', code: saved?.code || room?.code, hostKey: saved?.hostKey || room?.hostKey }));
  net.on('room', (m) => {
    room = { code: m.code, hostKey: m.hostKey };
    sessionStorage.setItem('tt-host', JSON.stringify(room));
  });
  net.on('lobby', (m) => {
    const fresh = m.players.filter((p) => !known.has(p.pid));
    if (lobby && fresh.length) sfx.join();
    known = new Set(m.players.map((p) => p.pid));
    lobby = m;
    if (m.state === 'lobby') { if (screen !== 'lobby') renderLobby(); else updateLobby(); }
  });
  net.on('countdown', (m) => countdown(m));
  net.on('play', (m) => play(m));
  net.on('scores', (m) => { scores = m.scores; timerEnd = performance.now() + m.left; updateBoard(); });
  net.on('phase', (m) => phaseBanner(m.phase));
  net.on('event', (m) => eventToast(m));
  net.on('results', (m) => results(m));
  net.on('error', (m) => toast(m.msg));
  addEventListener('pointerdown', unlockAudio, { once: false });
  addEventListener('keydown', (e) => {
    if (e.key === 'f' && !e.target.closest('input')) fullscreen();
    if (e.key === 'Enter' && screen === 'lobby') startGame();
  });
}

function fullscreen() {
  if (document.fullscreenElement) document.exitFullscreen?.();
  else document.documentElement.requestFullscreen?.().catch(() => {});
}

function topbar() {
  return `<div class="host-top">
    <div class="host-logo">${logo('small')}</div>
    <div class="host-tools">
      <button class="icon-btn" id="muteBtn" title="Sound">${isMuted() ? '🔇' : '🔊'}</button>
      <button class="icon-btn" id="fsBtn" title="Full screen (F)">⛶</button>
    </div>
  </div>`;
}

function wireTop() {
  $('#muteBtn').onclick = () => { setMuted(!isMuted()); $('#muteBtn').textContent = isMuted() ? '🔇' : '🔊'; };
  $('#fsBtn').onclick = fullscreen;
}

// ------------------------------------------------------------------ lobby
function qrSVG(text) {
  const qr = window.qrcode(0, 'M');
  qr.addData(text);
  qr.make();
  const n = qr.getModuleCount();
  let d = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) d += `M${c} ${r}h1v1h-1z`;
  return `<svg viewBox="-2 -2 ${n + 4} ${n + 4}" shape-rendering="crispEdges"><rect x="-2" y="-2" width="${n + 4}" height="${n + 4}" fill="#fff"/><path d="${d}" fill="#1a0f2e"/></svg>`;
}

function renderLobby() {
  screen = 'lobby';
  stopMusic();
  const code = lobby.code;
  const url = joinURL(code);
  const shortURL = `${location.host}${location.pathname}`.replace(/\/$/, '');
  $('#app').innerHTML = `
    ${topbar()}
    <main class="host-lobby">
      <section class="join-panel card">
        <div class="scan-title">Scan to join</div>
        <div class="qr">${qrSVG(url)}</div>
        <div class="or-type">or open <b>${esc(shortURL)}</b> and type</div>
        <div class="room-code">${[...code].map((c, i) => `<span style="--i:${i}">${c}</span>`).join('')}</div>
      </section>
      <section class="players-panel">
        <div class="players-head"><h2>Critters in the room <span id="pcount" class="pill"></span></h2><span class="hint" id="extraHint"></span></div>
        <div class="player-grid" id="pgrid"></div>
        <div class="empty-hint" id="emptyHint">${parade(10)}<div>Waiting for players… scan the code with your phone camera!</div></div>
      </section>
      <section class="start-panel">
        <div class="rules">
          <div class="rule"><div class="rule-pic phones">📱📱📱</div><b>All phones face up</b> in the middle of the table</div>
          <div class="rule"><div class="rule-pic" id="rulePic1"></div><b>Tap YOUR critter</b> on ANY phone: +1</div>
          <div class="rule"><div class="rule-pic gold" id="rulePic2"></div><b>Golden</b> critter: +3</div>
          <div class="rule"><div class="rule-pic" id="rulePic3"></div><b class="evil">Evil twin</b> (red eyes, horns): −2. Tap your friends' twins to sabotage them!</div>
        </div>
        <div class="settings">
          <div class="set-row"><span>Round</span><div class="seg" id="durSeg">${[45, 60, 90, 120].map((d) => `<button data-d="${d}" class="${settings.duration === d ? 'on' : ''}">${d}s</button>`).join('')}</div></div>
          <div class="set-row"><span>Evil twins</span><button class="toggle ${settings.imposters ? 'on' : ''}" id="impTog"><i></i></button></div>
          <button class="btn btn-pink btn-huge" id="startBtn">Start!</button>
        </div>
      </section>
    </main>`;
  wireTop();
  const ex = ['pickle', 'frog', 'donut'];
  $('#rulePic1').innerHTML = `<div class="mini-tile" style="background:${CHAR_BY_ID[ex[0]].bg}">${charSVG(ex[0])}</div>`;
  $('#rulePic2').innerHTML = `<div class="mini-tile gold" style="background:${CHAR_BY_ID[ex[1]].bg}">${charSVG(ex[1])}</div>`;
  $('#rulePic3').innerHTML = `<div class="mini-tile" style="background:${CHAR_BY_ID[ex[2]].bg}">${charSVG(ex[2], true)}</div>`;
  $('#durSeg').onclick = (e) => {
    const b = e.target.closest('button'); if (!b) return;
    settings.duration = +b.dataset.d; saveSettings();
    [...$('#durSeg').children].forEach((x) => x.classList.toggle('on', x === b));
  };
  $('#impTog').onclick = () => { settings.imposters = !settings.imposters; $('#impTog').classList.toggle('on', settings.imposters); saveSettings(); };
  $('#startBtn').onclick = startGame;
  $('#pgrid').onclick = (e) => {
    const k = e.target.closest('[data-kick]');
    if (k && confirm(`Remove ${k.dataset.name} from the room?`)) net.send({ t: 'kick', pid: k.dataset.kick });
  };
  updateLobby();
}

function saveSettings() {
  localStorage.setItem('tt-settings', JSON.stringify(settings));
  net.send({ t: 'settings', settings });
}

function updateLobby() {
  const g = $('#pgrid');
  if (!g) return;
  const ps = lobby.players;
  $('#pcount').textContent = `${ps.length} / 20`;
  $('#emptyHint').hidden = ps.length > 0;
  g.hidden = ps.length === 0;
  $('#extraHint').textContent = lobby.extras ? `+ ${lobby.extras} extra board${lobby.extras > 1 ? 's' : ''}` : '';
  g.classList.toggle('dense', ps.length > 10);
  const have = new Map([...g.children].map((el) => [el.dataset.pid, el]));
  for (const p of ps) {
    let el = have.get(p.pid);
    const key = `${p.char}|${p.name}|${p.on}|${p.crowns}`;
    if (!el) { el = document.createElement('div'); el.dataset.pid = p.pid; el.className = 'pcard pop-in'; g.appendChild(el); }
    if (el.dataset.key !== key) {
      el.dataset.key = key;
      el.style.setProperty('--bg', CHAR_BY_ID[p.char]?.bg || '#888');
      el.classList.toggle('off', !p.on);
      el.innerHTML = `<div class="pcard-art">${charSVG(p.char)}</div><div class="pcard-name">${p.crowns ? `<span class="crowns">${'👑'.repeat(Math.min(p.crowns, 3))}${p.crowns > 3 ? `×${p.crowns}` : ''}</span>` : ''}${esc(p.name)}</div><div class="pcard-critter">${esc(CHAR_BY_ID[p.char]?.name)}</div><button class="kick" data-kick="${p.pid}" data-name="${esc(p.name)}" title="Remove">✕</button>`;
    }
    have.delete(p.pid);
  }
  for (const el of have.values()) el.remove();
  $('#startBtn').disabled = ps.length === 0;
  $('#startBtn').textContent = ps.length === 0 ? 'Waiting for players' : ps.length === 1 ? 'Start (solo practice)' : `Start with ${ps.length}!`;
}

function startGame() {
  if (!lobby?.players.length) return;
  unlockAudio();
  net.send({ t: 'start', settings });
}

// ------------------------------------------------------------------ countdown & play
function countdown(m) {
  screen = 'countdown';
  duration = m.duration;
  stopMusic();
  $('#app').innerHTML = `${topbar()}<main class="host-count">
    <div class="count-msg">Phones in the middle! <span>Face up, hands off…</span></div>
    <div class="count-num" id="cnum"></div>
    <div class="count-sub">${m.imposters ? 'Watch out for <b class="evil">evil twins</b> later on!' : 'No evil twins this round.'}</div>
  </main>`;
  wireTop();
  const t0 = performance.now();
  const total = m.ms;
  let last = -1;
  const step = () => {
    if (screen !== 'countdown') return;
    const left = total - (performance.now() - t0);
    const n = Math.ceil(left / 1000) - 1;
    if (n !== last) {
      last = n;
      const el = $('#cnum');
      if (n >= 1 && n <= 3) { el.textContent = n; sfx.tick(); } else if (n <= 0) { el.textContent = 'GRAB!'; sfx.go(); } else el.textContent = '';
      el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump');
    }
    if (left > 0) requestAnimationFrame(step);
  };
  step();
}

function play(m) {
  screen = 'play';
  duration = m.duration;
  timerEnd = performance.now() + m.ms;
  scores = {};
  order = lobby.players.map((p) => p.pid);
  startMusic(false);
  $('#app').innerHTML = `${topbar()}<main class="host-play">
    <div class="play-head">
      <div class="timer" id="timer"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="52" class="tr-bg"/><circle cx="60" cy="60" r="52" class="tr-fg" id="tring"/></svg><div class="timer-num" id="tnum"></div></div>
      <div class="phase-tag" id="ptag">Warm-up</div>
    </div>
    <div class="board ${lobby.players.length > 10 ? 'two-col' : ''}" id="board"></div>
    <aside class="feed">
      <div class="feed-tip"><div class="ft-row"><span class="mini-tile gold" style="background:${CHAR_BY_ID.frog.bg}">${charSVG('frog')}</span><span><b>Gold</b> +3</span></div><div class="ft-row"><span class="mini-tile" style="background:${CHAR_BY_ID.donut.bg}">${charSVG('donut', true)}</span><span><b class="evil">Evil twin</b> −2</span></div></div>
      <div class="toasts" id="toasts"></div>
    </aside>
  </main>`;
  wireTop();
  for (const p of lobby.players) addRow(p);
  updateBoard();
  cancelAnimationFrame(raf);
  let lastSec = -1;
  const tickT = () => {
    if (screen !== 'play') return;
    const left = Math.max(0, timerEnd - performance.now());
    const s = Math.ceil(left / 1000);
    $('#tnum').textContent = s;
    const c = 2 * Math.PI * 52;
    $('#tring').style.strokeDasharray = c;
    $('#tring').style.strokeDashoffset = c * (1 - left / (duration * 1000));
    if (s !== lastSec) { lastSec = s; if (s <= 5 && s > 0) { sfx.tick(); $('#timer').classList.add('hurry'); } }
    raf = requestAnimationFrame(tickT);
  };
  tickT();
}

function addRow(p) {
  const row = document.createElement('div');
  row.className = 'row';
  row.dataset.pid = p.pid;
  row.style.setProperty('--bg', CHAR_BY_ID[p.char]?.bg);
  row.innerHTML = `<div class="row-art">${charSVG(p.char)}</div><div class="row-main"><div class="row-name">${esc(p.name)}</div><div class="bar"><i></i></div></div><div class="row-score">0</div>`;
  $('#board').appendChild(row);
}

function updateBoard() {
  const b = $('#board');
  if (!b || screen !== 'play') return;
  // someone joined in the middle of the round
  for (const pid of Object.keys(scores)) {
    if (!b.querySelector(`[data-pid="${pid}"]`)) { const p = lobby.players.find((x) => x.pid === pid); if (p) addRow(p); }
  }
  b.classList.toggle('two-col', b.children.length > 10);
  const rows = [...b.children];
  const max = Math.max(5, ...Object.values(scores));
  // FLIP: remember positions, reorder, animate
  const first = new Map(rows.map((r) => [r, r.getBoundingClientRect().top]));
  const sorted = rows.slice().sort((a, c) => (scores[c.dataset.pid] || 0) - (scores[a.dataset.pid] || 0) || order.indexOf(a.dataset.pid) - order.indexOf(c.dataset.pid));
  sorted.forEach((r, i) => {
    const s = scores[r.dataset.pid] || 0;
    const sc = r.querySelector('.row-score');
    if (sc.textContent !== String(s)) {
      sc.textContent = s;
      r.classList.remove('bump'); void r.offsetWidth; r.classList.add('bump');
    }
    r.querySelector('.bar i').style.width = `${Math.max(2, (s / max) * 100)}%`;
    r.classList.toggle('lead', i === 0 && s > 0);
    if (b.children[i] !== r) b.insertBefore(r, b.children[i]);
  });
  for (const r of rows) {
    const dy = first.get(r) - r.getBoundingClientRect().top;
    if (dy) {
      r.animate([{ transform: `translateY(${dy}px)` }, { transform: 'translateY(0)' }], { duration: 350, easing: 'cubic-bezier(.2,.9,.3,1.2)' });
    }
  }
  order = sorted.map((r) => r.dataset.pid);
}

function phaseBanner(phase) {
  if (screen !== 'play') return;
  const txt = { warmup: ['Warm-up', ''], twins: ['Evil twins are loose!', 'Red eyes + horns = −2. Tap your friends’ twins!'], frenzy: ['FRENZY!', 'Faster! More gold (+3)!'] }[phase];
  if (!txt) return;
  $('#ptag').textContent = txt[0];
  $('#ptag').className = `phase-tag ${phase}`;
  if (phase === 'warmup') return;
  if (phase === 'frenzy') { sfx.phase(); startMusic(true); } else sfx.evil();
  const el = document.createElement('div');
  el.className = `banner ${phase}`;
  el.innerHTML = `<div class="banner-big">${txt[0]}</div><div class="banner-small">${txt[1]}</div>`;
  $('.host-play').appendChild(el);
  setTimeout(() => el.remove(), 2600);
}

function eventToast(m) {
  const p = lobby?.players.find((x) => x.pid === m.pid);
  if (!p) return;
  const el = document.createElement('div');
  el.className = `toast-ev ${m.kind}`;
  el.innerHTML = `<div class="toast-art" style="background:${CHAR_BY_ID[p.char]?.bg}">${charSVG(p.char, m.kind === 'fake')}</div><div>${m.kind === 'gold' ? `<b>${esc(p.name)}</b> struck gold! <span class="d">+${m.delta}</span>` : `<b>${esc(p.name)}</b>'s evil twin got tapped! <span class="d">${m.delta || '−0'}</span>`}</div>`;
  const box = $('#toasts');
  if (!box) return;
  box.prepend(el);
  while (box.children.length > 4) box.lastChild.remove();
  setTimeout(() => el.classList.add('out'), 2600);
  setTimeout(() => el.remove(), 3100);
}

function toast(msg) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 3000);
}

// ------------------------------------------------------------------ results
function results(m) {
  screen = 'results';
  stopMusic();
  cancelAnimationFrame(raf);
  sfx.end();
  setTimeout(() => sfx.fanfare(), 700);
  const L = m.list;
  const byPid = Object.fromEntries(L.map((e) => [e.pid, e]));
  const pod = [L[1], L[0], L[2]];
  const podium = pod.map((e, i) => {
    if (!e) return '<div class="pod empty"></div>';
    const place = [2, 1, 3][i];
    return `<div class="pod p${place}" style="--bg:${CHAR_BY_ID[e.char]?.bg};--d:${[0.9, 1.5, 0.4][i]}s">
      <div class="pod-art">${place === 1 && e.score > 0 ? '<div class="crown">👑</div>' : ''}${charSVG(e.char)}</div>
      <div class="pod-name">${esc(e.name)}</div>
      <div class="pod-score-line">${e.score} pts</div>
      <div class="pod-block"><div class="pod-place">${e.rank}</div></div>
    </div>`;
  }).join('');
  const rest = L.slice(3).map((e) => `<div class="rest-row"><span class="rr">${e.rank}</span><span class="rest-art" style="background:${CHAR_BY_ID[e.char]?.bg}">${charSVG(e.char)}</span><span class="rn">${esc(e.name)}</span><span class="rs">${e.score}</span></div>`).join('');
  const awards = m.awards.map((a, i) => {
    const e = byPid[a.pid];
    return `<div class="award" style="--i:${i}"><div class="award-art" style="background:${CHAR_BY_ID[e.char]?.bg}">${charSVG(e.char, a.id === 'fooled')}</div><div><div class="award-title">${esc(a.title)}</div><div class="award-who">${esc(e.name)} · ${esc(a.text)}</div></div></div>`;
  }).join('');
  const winner = L[0];
  $('#app').innerHTML = `${topbar()}<main class="host-results">
    <h1 class="winner-line">${winner && winner.score > 0 ? `${esc(winner.name)} wins round ${m.round}!` : 'Nobody scored… try again!'}</h1>
    <div class="podium">${podium}</div>
    <div class="results-bottom">
      <div class="awards">${awards}</div>
      ${rest ? `<div class="rest">${rest}</div>` : ''}
    </div>
    <div class="results-actions">
      <button class="btn btn-pink btn-big" id="againBtn">Play again</button>
      <button class="btn btn-ghost" id="lobbyBtn">Back to lobby</button>
    </div>
  </main>`;
  wireTop();
  if (winner && winner.score > 0) setTimeout(() => confetti(document.body, 160), 1500);
  $('#againBtn').onclick = () => { unlockAudio(); net.send({ t: 'start', settings }); };
  $('#lobbyBtn').onclick = () => net.send({ t: 'lobby' });
}
