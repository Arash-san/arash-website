// Entry point: the landing page, and routing to the host screen or a phone.
import { CHARS, charSVG } from './chars.js?v=391941a6db';
import { unlockAudio } from './audio.js?v=391941a6db';

export const $ = (sel, root = document) => root.querySelector(sel);
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function logo(size = '') {
  const word = (w, cols, rot) => [...w].map((ch, i) => `<span style="color:${cols[i % cols.length]};--r:${rot[i % rot.length]}deg">${ch}</span>`).join('');
  return `<div class="logo ${size}">
    <svg class="logo-arms" viewBox="0 0 400 120" aria-hidden="true">
      <path d="M10 100 C110 -20 210 150 390 20" fill="none" stroke="#ff3d7f" stroke-width="14" stroke-linecap="round"/>
      <path d="M10 20 C140 140 260 -30 390 100" fill="none" stroke="#3ddc97" stroke-width="14" stroke-linecap="round"/>
      <path d="M30 60 C150 0 250 120 370 60" fill="none" stroke="#ffd23f" stroke-width="14" stroke-linecap="round"/>
    </svg>
    <div class="logo-text"><span class="w">${word('TAP', ['#ffd23f', '#ff3d7f', '#3ddc97'], [-6, 4, -3])}</span><span class="w">${word('TANGLE', ['#4fc3ff', '#ff9f1c', '#c56bff', '#3ddc97', '#ff3d7f', '#ffd23f'], [5, -4, 3, -5, 4, -2])}</span></div>
  </div>`;
}

export function parade(n = 12) {
  const list = [...CHARS].sort(() => Math.random() - 0.5).slice(0, n);
  return `<div class="parade">${list.map((c, i) => `<div class="parade-item" style="--i:${i};background:${c.bg}">${charSVG(c.id)}</div>`).join('')}</div>`;
}

function landing() {
  const mobile = matchMedia('(pointer: coarse)').matches && innerWidth < 900;
  document.body.className = 'page-landing';
  $('#app').innerHTML = `
    <main class="landing">
      ${logo('big')}
      <p class="tagline">Everyone puts their phone in the middle of the table.<br><b>Grab YOUR critter on ANY phone</b> before it runs away.</p>
      ${parade(14)}
      <div class="landing-cards ${mobile ? 'mobile' : ''}">
        <section class="card join-card">
          <h2>Join a game</h2>
          <p>Type the code on the big screen.</p>
          <form id="joinForm" class="code-form" autocomplete="off">
            <input id="codeIn" class="code-input" maxlength="4" placeholder="CODE" autocapitalize="characters" spellcheck="false" inputmode="text" aria-label="Room code">
            <button class="btn btn-pink" type="submit">Join</button>
          </form>
        </section>
        <section class="card host-card">
          <h2>Host a game</h2>
          <p>Open this on a laptop or TV everyone can see. It shows a QR code your friends scan.</p>
          <button class="btn btn-yellow" id="hostBtn">Host on this screen</button>
        </section>
      </div>
      <section class="how">
        <div class="how-step"><div class="how-num">1</div><div><b>Scan &amp; pick a critter</b><br>2 to 20 players, one phone each. 20 silly critters to choose from.</div></div>
        <div class="how-step"><div class="how-num">2</div><div><b>Phones in the middle</b><br>Lay every phone face up on the table. Screens stay on by themselves.</div></div>
        <div class="how-step"><div class="how-num">3</div><div><b>Grab yours, anywhere</b><br>Tap your critter on any phone: +1. Gold: +3. Its <b class="evil">evil twin</b> (red eyes, horns): −2!</div></div>
      </section>
      <footer class="foot">Made for game night by <a href="/">Arash Ahmadi</a>. Free, no accounts, nothing stored.</footer>
    </main>`;
  $('#codeIn').addEventListener('input', (e) => { e.target.value = e.target.value.toUpperCase().replace(/[^A-Z]/g, ''); });
  $('#joinForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const c = $('#codeIn').value.trim();
    if (c.length !== 4) { $('#codeIn').classList.add('shake'); setTimeout(() => $('#codeIn').classList.remove('shake'), 500); return; }
    unlockAudio();
    location.search = `?join=${c}`;
  });
  $('#hostBtn').addEventListener('click', () => { unlockAudio(); location.search = '?host'; });
}

const q = new URLSearchParams(location.search);
if (q.has('host')) import('./host.js?v=391941a6db').then((m) => m.startHost());
else if (q.has('join')) import('./player.js?v=391941a6db').then((m) => m.startPlayer(q.get('join'), false));
else if (q.has('board')) import('./player.js?v=391941a6db').then((m) => m.startPlayer(q.get('board'), true));
else landing();
window.__ready = true;
