// The 20 critters of Tap Tangle, drawn as SVG (viewBox 0 0 200 200).
// Every critter can be drawn normally or as its "evil twin" (red eyes, horns, sharp grin).
// The evil twin is the trap tile: tapping it costs the critter's owner points.

export const INK = '#2a1b3d';
const S = `stroke="${INK}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"`;
const S4 = `stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"`;

let EVIL = false;

// ---------- face parts ----------
function eye(x, y, r = 13, o = {}) {
  const [lx, ly] = o.look || [0, 2];
  if (EVIL) {
    const tilt = o.side === 'r' ? -1 : 1;
    return `<g>
      <circle cx="${x}" cy="${y}" r="${r}" fill="#fff6d8" ${S}/>
      <ellipse cx="${x + lx * 0.4}" cy="${y + 2}" rx="${r * 0.42}" ry="${r * 0.62}" fill="#ff2a3d"/>
      <ellipse cx="${x + lx * 0.4}" cy="${y + 2}" rx="${r * 0.16}" ry="${r * 0.5}" fill="${INK}"/>
      <path d="M${x - r - 3} ${y - r * 0.55 - tilt * 6} L${x + r + 3} ${y - r * 0.55 + tilt * 6} L${x + r + 3} ${y - r - 6} L${x - r - 3} ${y - r - 6} Z" fill="${o.skin || '#000'}" opacity="${o.skin ? 1 : 0}"/>
      <path d="M${x - r - 4} ${y - r * 0.45 - tilt * 7} L${x + r + 4} ${y - r * 0.45 + tilt * 7}" ${S}/>
    </g>`;
  }
  if (o.closed) {
    return `<path d="M${x - r} ${y} Q${x} ${y + r * 0.9} ${x + r} ${y}" fill="none" ${S}/>`;
  }
  let lid = '';
  if (o.lid === 'sleepy') lid = `<path d="M${x - r} ${y} A${r} ${r} 0 0 1 ${x + r} ${y} Z" fill="${o.skin || '#ddd'}" ${S4}/>`;
  if (o.lid === 'angry') {
    const t = o.side === 'r' ? -1 : 1;
    lid = `<path d="M${x - r - 4} ${y - r * 0.5 - t * 6} L${x + r + 4} ${y - r * 0.5 + t * 6}" ${S}/>`;
  }
  if (o.lid === 'worried') {
    const t = o.side === 'r' ? 1 : -1;
    lid = `<path d="M${x - r - 2} ${y - r - 4 - t * 5} Q${x} ${y - r - 10} ${x + r + 2} ${y - r - 4 + t * 5}" fill="none" ${S4}/>`;
  }
  const pr = o.pupil || r * 0.48;
  return `<g>
    <circle cx="${x}" cy="${y}" r="${r}" fill="#fff" ${S}/>
    <circle cx="${x + lx}" cy="${y + ly}" r="${pr}" fill="${INK}"/>
    <circle cx="${x + lx - pr * 0.35}" cy="${y + ly - pr * 0.4}" r="${pr * 0.36}" fill="#fff"/>
    ${lid}
  </g>`;
}

function mouth(x, y, kind = 'smile', w = 26) {
  const h = w / 2;
  if (EVIL) {
    let teeth = '';
    const n = 4;
    for (let i = 0; i < n; i++) {
      const a = x - h + (i * w) / n;
      teeth += `<path d="M${a + 1} ${y - 1} L${a + w / n / 2} ${y + 7} L${a + w / n - 1} ${y - 1} Z" fill="#fff"/>`;
    }
    return `<g>
      <path d="M${x - h - 4} ${y - 6} Q${x} ${y + w * 0.75} ${x + h + 4} ${y - 6} Q${x} ${y + 2} ${x - h - 4} ${y - 6} Z" fill="#5b0f1e" ${S}/>
      ${teeth}
    </g>`;
  }
  switch (kind) {
    case 'grin':
      return `<g>
        <path d="M${x - h} ${y - 3} Q${x} ${y + w * 0.85} ${x + h} ${y - 3} Z" fill="#7a2140" ${S}/>
        <path d="M${x - h + 4} ${y} L${x + h - 4} ${y} L${x + h - 8} ${y + 6} L${x - h + 8} ${y + 6} Z" fill="#fff"/>
        <path d="M${x - h * 0.45} ${y + w * 0.42} Q${x} ${y + w * 0.25} ${x + h * 0.45} ${y + w * 0.42}" fill="#ff7aa0" opacity=".9"/>
      </g>`;
    case 'o':
      return `<ellipse cx="${x}" cy="${y + 4}" rx="${w * 0.22}" ry="${w * 0.3}" fill="#7a2140" ${S}/>`;
    case 'frown':
      return `<path d="M${x - h} ${y + 8} Q${x} ${y - 6} ${x + h} ${y + 8}" fill="none" ${S}/>`;
    case 'tongue':
      return `<g>
        <path d="M${x - h} ${y - 2} Q${x} ${y + w * 0.6} ${x + h} ${y - 2} Z" fill="#7a2140" ${S}/>
        <path d="M${x - 2} ${y + 6} q4 22 14 16 q8 -6 0 -20 Z" fill="#ff6f91" ${S4}/>
      </g>`;
    case 'smirk':
      return `<path d="M${x - h} ${y + 2} Q${x + 2} ${y + 10} ${x + h} ${y - 6}" fill="none" ${S}/>`;
    case 'wavy':
      return `<path d="M${x - h} ${y + 2} q${w / 6} -7 ${w / 3} 0 t${w / 3} 0 t${w / 3} 0" fill="none" ${S}/>`;
    case 'cat':
      return `<path d="M${x - h} ${y} q${h / 2} 9 ${h} 0 q${h / 2} 9 ${h} 0" fill="none" ${S}/>`;
    default:
      return `<path d="M${x - h} ${y} Q${x} ${y + w * 0.55} ${x + h} ${y}" fill="none" ${S}/>`;
  }
}

const blush = (x, y, r = 8) => (EVIL ? '' : `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.6}" fill="#ff7aa0" opacity=".55"/>`);

function horns(spots) {
  if (!EVIL || !spots) return '';
  return spots
    .map(([x, y, flip]) => {
      const f = flip ? -1 : 1;
      return `<path d="M${x - 11 * f} ${y + 8} Q${x - 14 * f} ${y - 18} ${x + 6 * f} ${y - 30} Q${x - 2 * f} ${y - 12} ${x + 12 * f} ${y + 4} Z" fill="#e0213a" ${S}/>`;
    })
    .join('');
}

// ---------- the critters ----------
// Each critter: id, name, body colour (col), tile colour (bg), and draw() returning SVG markup.
export const CHARS = [
  {
    id: 'pickle', name: 'Sir Pickle', col: '#86c044', bg: '#ffe066',
    horns: [[72, 40, 0], [128, 40, 1]],
    draw() {
      return `
      <g transform="rotate(-8 100 110)">
        <path d="M100 26 C140 26 150 70 148 112 C146 160 130 186 100 186 C70 186 54 160 52 112 C50 70 60 26 100 26 Z" fill="#86c044" ${S}/>
        <path d="M70 60 C66 90 66 130 74 164" fill="none" stroke="#5f9a2a" stroke-width="7" stroke-linecap="round" opacity=".6"/>
        <circle cx="128" cy="70" r="5" fill="#5f9a2a"/><circle cx="66" cy="132" r="5" fill="#5f9a2a"/>
        <circle cx="134" cy="150" r="6" fill="#5f9a2a"/><circle cx="112" cy="44" r="4" fill="#5f9a2a"/>
        ${eye(82, 86, 13, { look: [1, 2], side: 'l' })}
        ${eye(120, 86, 15, { look: [-1, 2], side: 'r' })}
        ${EVIL ? '' : `<circle cx="120" cy="86" r="21" fill="none" stroke="#e8b923" stroke-width="5"/><path d="M140 92 q10 30 -4 60" fill="none" stroke="#e8b923" stroke-width="3" stroke-dasharray="4 4"/>`}
        <path d="M100 112 c-10 -10 -30 -8 -36 6 c10 -4 18 0 22 4 c4 -2 10 -6 14 -10 c4 4 10 8 14 10 c4 -4 12 -8 22 -4 c-6 -14 -26 -16 -36 -6 Z" fill="${INK}"/>
        ${mouth(100, 130, 'smile', 22)}
      </g>`;
    },
  },
  {
    id: 'toast', name: 'Grumpy Toast', col: '#f2c46b', bg: '#4ecdc4',
    horns: [[62, 44, 0], [138, 44, 1]],
    draw() {
      return `
        <path d="M44 84 C24 70 30 30 66 30 C76 22 124 22 134 30 C170 30 176 70 156 84 L156 176 Q156 184 148 184 L52 184 Q44 184 44 176 Z" fill="#c97a3a" ${S}/>
        <path d="M58 90 C44 78 46 46 72 44 C84 36 116 36 128 44 C154 46 156 78 142 90 L142 170 L58 170 Z" fill="#f7d58e"/>
        <g transform="rotate(-10 112 40)"><rect x="92" y="22" width="44" height="30" rx="6" fill="#fff3a3" ${S4}/><rect x="98" y="26" width="16" height="6" rx="3" fill="#fff" opacity=".8"/></g>
        ${eye(78, 108, 13, { lid: 'angry', side: 'l', look: [0, 3] })}
        ${eye(122, 108, 13, { lid: 'angry', side: 'r', look: [0, 3] })}
        ${blush(68, 132)}${blush(132, 132)}
        ${mouth(100, 146, 'frown', 24)}
      `;
    },
  },
  {
    id: 'banana', name: 'Banana Bob', col: '#ffd93b', bg: '#7b5cff',
    horns: [[66, 64, 0], [118, 46, 1]],
    draw() {
      return `
        <path d="M44 44 C30 110 70 176 152 166 C168 164 170 150 156 146 C104 144 80 110 76 48 C76 34 48 30 44 44 Z" fill="#ffd93b" ${S}/>
        <path d="M60 60 C62 110 90 144 140 154" fill="none" stroke="#e6b422" stroke-width="7" stroke-linecap="round" opacity=".7"/>
        <path d="M46 42 L50 24 L66 28 L64 44" fill="#7a5328" ${S4}/>
        <path d="M154 146 L172 150 L168 164 L152 164" fill="#7a5328" ${S4}/>
        ${EVIL ? `${eye(70, 92, 12, { side: 'l' })}${eye(104, 100, 12, { side: 'r' })}` : `
        <path d="M52 86 L122 96" ${S}/>
        <rect x="52" y="84" width="34" height="22" rx="9" fill="${INK}" transform="rotate(8 69 95)"/>
        <rect x="90" y="90" width="34" height="22" rx="9" fill="${INK}" transform="rotate(8 107 101)"/>
        <path d="M60 90 l10 0" stroke="#fff" stroke-width="4" stroke-linecap="round" transform="rotate(8 69 95)"/>
        <path d="M98 96 l10 0" stroke="#fff" stroke-width="4" stroke-linecap="round" transform="rotate(8 107 101)"/>`}
        ${mouth(98, 128, 'grin', 32)}
      `;
    },
  },
  {
    id: 'cactus', name: 'Prickly Pete', col: '#4caf6e', bg: '#ff8fab',
    horns: [[80, 44, 0], [120, 44, 1]],
    draw() {
      return `
        <path d="M58 120 L58 98 Q58 84 46 84 Q34 84 34 98 L34 116 Q34 134 58 134" fill="#4caf6e" ${S}/>
        <path d="M142 108 L142 86 Q142 72 154 72 Q166 72 166 86 L166 106 Q166 124 142 124" fill="#4caf6e" ${S}/>
        <path d="M62 150 L62 70 Q62 36 100 36 Q138 36 138 70 L138 150 Z" fill="#4caf6e" ${S}/>
        <path d="M84 50 L84 146 M116 50 L116 146" stroke="#3a8f57" stroke-width="5" stroke-linecap="round"/>
        <g stroke="${INK}" stroke-width="3" stroke-linecap="round"><path d="M70 70 l-7 -4 M134 66 l7 -4 M70 140 l-7 3 M132 134 l7 3 M40 96 l-7 -2 M160 84 l7 -2"/></g>
        ${EVIL ? '' : `<g transform="translate(100 32)"><circle cx="-11" cy="-4" r="9" fill="#ff5c8a" ${S4}/><circle cx="11" cy="-4" r="9" fill="#ff5c8a" ${S4}/><circle cx="0" cy="-14" r="9" fill="#ff5c8a" ${S4}/><circle cx="0" cy="4" r="9" fill="#ff5c8a" ${S4}/><circle cx="0" cy="-5" r="6" fill="#ffd93b" ${S4}/></g>`}
        ${eye(84, 88, 11, { closed: true })}${eye(116, 88, 11, { closed: true })}
        ${EVIL ? '' : `<text x="134" y="58" font-family="Fredoka, sans-serif" font-weight="700" font-size="18" fill="${INK}">z</text><text x="146" y="44" font-family="Fredoka, sans-serif" font-weight="700" font-size="13" fill="${INK}">z</text>`}
        ${blush(76, 104)}${blush(124, 104)}
        ${mouth(100, 110, 'wavy', 20)}
        <path d="M54 146 L146 146 L136 190 L64 190 Z" fill="#e07a4f" ${S}/>
        <rect x="48" y="140" width="104" height="18" rx="6" fill="#f0915f" ${S}/>
      `;
    },
  },
  {
    id: 'blob', name: 'Blobbo', col: '#a467f0', bg: '#c6f432',
    horns: [[70, 54, 0], [130, 54, 1]],
    draw() {
      return `
        <path d="M100 34 C150 34 172 84 166 130 C164 150 172 160 166 172 C160 182 150 176 148 166 C144 182 128 186 120 176 C112 188 92 188 84 176 C76 186 58 182 56 168 C50 178 36 176 36 162 C36 150 36 140 34 128 C28 82 50 34 100 34 Z" fill="#a467f0" ${S}/>
        <ellipse cx="72" cy="70" rx="14" ry="8" fill="#fff" opacity=".35" transform="rotate(-30 72 70)"/>
        ${eye(100, 94, 30, { look: [3, 4], pupil: 13, side: 'l' })}
        ${mouth(100, 142, 'tongue', 34)}
      `;
    },
  },
  {
    id: 'egg', name: 'Eggbert', col: '#fff3dc', bg: '#ff6b6b',
    horns: [[74, 50, 0], [126, 50, 1]],
    draw() {
      return `
        <path d="M100 22 C144 22 164 98 162 130 C160 166 134 188 100 188 C66 188 40 166 38 130 C36 98 56 22 100 22 Z" fill="#fff3dc" ${S}/>
        <path d="M70 56 L82 68 L92 54 L104 70 L114 56 L124 66" fill="none" ${S4}/>
        <ellipse cx="128" cy="150" rx="22" ry="14" fill="#f2dcb3" opacity=".7"/>
        ${eye(80, 104, 13, { lid: 'worried', side: 'l', look: [-2, 2] })}${eye(120, 104, 13, { lid: 'worried', side: 'r', look: [-2, 2] })}
        ${EVIL ? '' : `<path d="M146 78 q8 14 0 20 q-8 -6 0 -20 Z" fill="#7ad3ff" ${S4}/>`}
        ${blush(70, 128)}${blush(130, 128)}
        ${mouth(100, 140, 'o', 24)}
      `;
    },
  },
  {
    id: 'broccoli', name: 'Broccolord', col: '#2f9e4f', bg: '#ffb347',
    horns: [[64, 50, 0], [136, 50, 1]],
    draw() {
      return `
        <path d="M78 120 L72 184 L128 184 L122 120 Z" fill="#a8d672" ${S}/>
        <path d="M92 130 L90 176" stroke="#8cbf55" stroke-width="5" stroke-linecap="round"/>
        <circle cx="56" cy="96" r="26" fill="#2f9e4f" ${S}/><circle cx="144" cy="96" r="26" fill="#2f9e4f" ${S}/>
        <circle cx="76" cy="64" r="30" fill="#2f9e4f" ${S}/><circle cx="124" cy="64" r="30" fill="#2f9e4f" ${S}/>
        <circle cx="100" cy="96" r="44" fill="#2f9e4f" ${S}/>
        <circle cx="70" cy="56" r="5" fill="#46b866"/><circle cx="134" cy="60" r="6" fill="#46b866"/><circle cx="48" cy="92" r="5" fill="#46b866"/><circle cx="150" cy="100" r="5" fill="#46b866"/>
        ${EVIL ? '' : `<path d="M74 42 L80 16 L92 32 L100 10 L108 32 L120 16 L126 42 Z" fill="#ffcf3a" ${S}/><circle cx="100" cy="30" r="4" fill="#ff4d6d"/>`}
        ${eye(84, 94, 12, { lid: 'sleepy', skin: '#2f9e4f', side: 'l' })}${eye(116, 94, 12, { lid: 'sleepy', skin: '#2f9e4f', side: 'r' })}
        ${mouth(100, 118, 'smirk', 24)}
      `;
    },
  },
  {
    id: 'potato', name: 'Spudini', col: '#d4a06a', bg: '#38bdf8',
    horns: [[70, 70, 0], [130, 70, 1]],
    draw() {
      return `
        <path d="M100 74 C146 70 168 100 164 138 C160 174 132 190 98 188 C60 186 36 166 38 132 C40 96 60 76 100 74 Z" fill="#d4a06a" ${S}/>
        <circle cx="62" cy="150" r="4" fill="#a8743f"/><circle cx="146" cy="128" r="5" fill="#a8743f"/><circle cx="132" cy="168" r="4" fill="#a8743f"/>
        ${EVIL ? '' : `<path d="M48 84 C70 70 130 66 156 80 L104 4 Z" fill="#6c4ad6" ${S}/>
        <ellipse cx="102" cy="82" rx="62" ry="12" fill="#6c4ad6" ${S}/>
        <path d="M96 38 l3 7 7 1 -5 5 1 7 -6 -3 -6 3 1 -7 -5 -5 7 -1 Z" fill="#ffd93b"/>
        <circle cx="118" cy="58" r="3" fill="#ffd93b"/><circle cx="82" cy="62" r="2.5" fill="#ffd93b"/>`}
        <path d="M64 106 q14 -10 26 0 M110 106 q14 -10 26 0" fill="none" stroke="${INK}" stroke-width="8" stroke-linecap="round"/>
        ${eye(78, 122, 11, { side: 'l' })}${eye(122, 122, 11, { side: 'r' })}
        ${blush(64, 144)}${blush(136, 144)}
        ${mouth(100, 152, 'cat', 22)}
      `;
    },
  },
  {
    id: 'sock', name: 'Sockzilla', col: '#ff5d5d', bg: '#2ee6c5',
    horns: [[70, 32, 0], [118, 32, 1]],
    draw() {
      return `
        <path d="M56 22 L132 22 L132 112 C132 112 168 120 170 152 C172 182 140 190 110 184 L72 176 C52 172 50 150 56 132 Z" fill="#ff5d5d" ${S}/>
        <rect x="52" y="16" width="84" height="22" rx="8" fill="#fff" ${S}/>
        <path d="M58 58 L130 58 M58 80 L130 80" stroke="#fff" stroke-width="10"/>
        <path d="M60 134 C80 146 120 150 152 136" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>
        ${EVIL ? `${eye(80, 104, 11, { side: 'l' })}${eye(112, 102, 13, { side: 'r' })}` : `
        <circle cx="80" cy="104" r="11" fill="#ffd93b" ${S4}/><circle cx="76" cy="101" r="2.4" fill="${INK}"/><circle cx="84" cy="101" r="2.4" fill="${INK}"/><circle cx="76" cy="108" r="2.4" fill="${INK}"/><circle cx="84" cy="108" r="2.4" fill="${INK}"/>
        <circle cx="114" cy="100" r="14" fill="#4f7cff" ${S4}/><circle cx="110" cy="96" r="2.8" fill="${INK}"/><circle cx="118" cy="96" r="2.8" fill="${INK}"/><circle cx="110" cy="104" r="2.8" fill="${INK}"/><circle cx="118" cy="104" r="2.8" fill="${INK}"/>`}
        <path d="M76 136 L82 148 L90 139 L98 150 L106 140 L114 151 L122 140 L132 148 L140 136" fill="#fff" ${S4}/>
      `;
    },
  },
  {
    id: 'avocado', name: 'Avo Cado', col: '#9ccc4a', bg: '#ff9f1c',
    horns: [[78, 36, 0], [122, 36, 1]],
    draw() {
      return `
        <path d="M100 18 C132 18 142 58 156 98 C172 146 142 188 100 188 C58 188 28 146 44 98 C58 58 68 18 100 18 Z" fill="#3e7d2c" ${S}/>
        <path d="M100 32 C124 32 132 66 144 102 C156 142 132 174 100 174 C68 174 44 142 56 102 C68 66 76 32 100 32 Z" fill="#c8e68a"/>
        <circle cx="100" cy="138" r="24" fill="#9a6232" ${S}/>
        <ellipse cx="92" cy="130" rx="7" ry="5" fill="#c08a55"/>
        ${eye(84, 84, 11, { lid: 'sleepy', skin: '#c8e68a', side: 'l' })}${eye(116, 84, 11, { lid: 'sleepy', skin: '#c8e68a', side: 'r' })}
        ${blush(72, 102, 7)}${blush(128, 102, 7)}
        ${mouth(100, 102, 'smirk', 20)}
      `;
    },
  },
  {
    id: 'dino', name: 'Tiny Rex', col: '#4cc9f0', bg: '#ffd166',
    horns: [[72, 46, 0], [128, 46, 1]],
    draw() {
      return `
        <path d="M60 52 L66 30 L80 46 L92 22 L104 42 L118 22 L126 44 L140 32 L142 56 Z" fill="#ff9f43" ${S}/>
        <path d="M100 40 C150 40 170 76 168 112 C166 150 140 166 100 166 C60 166 34 150 32 112 C30 76 50 40 100 40 Z" fill="#4cc9f0" ${S}/>
        <path d="M70 162 L64 190 L136 190 L130 162 Z" fill="#4cc9f0" ${S}/>
        <path d="M60 166 q-14 4 -12 -10 M140 166 q14 4 12 -10" fill="none" ${S}/>
        <circle cx="146" cy="78" r="5" fill="#35a8cc"/><circle cx="54" cy="84" r="4" fill="#35a8cc"/>
        ${eye(76, 86, 14, { look: [2, 2], side: 'l' })}${eye(124, 86, 14, { look: [-2, 2], side: 'r' })}
        <path d="M54 120 Q100 156 146 120 Q100 136 54 120 Z" fill="#7a2140" ${S}/>
        ${EVIL ? '' : `<path d="M66 124 l6 10 6 -8 M128 126 l6 8 6 -10 M92 131 l8 10 8 -10" fill="#fff" ${S4}/>`}
        ${EVIL ? mouth(100, 124, 'grin', 50) : ''}
      `;
    },
  },
  {
    id: 'jelly', name: 'Jiggles', col: '#c3a6ff', bg: '#1e3a8a',
    horns: [[66, 46, 0], [134, 46, 1]],
    draw() {
      return `
        <g fill="none" stroke-linecap="round">
          <path d="M60 120 q-10 20 4 36 q12 14 -2 30" stroke="${INK}" stroke-width="14"/><path d="M60 120 q-10 20 4 36 q12 14 -2 30" stroke="#ff9ed8" stroke-width="7"/>
          <path d="M86 124 q10 20 -2 36 q-10 14 4 30" stroke="${INK}" stroke-width="14"/><path d="M86 124 q10 20 -2 36 q-10 14 4 30" stroke="#ff9ed8" stroke-width="7"/>
          <path d="M114 124 q-10 20 2 36 q10 14 -4 30" stroke="${INK}" stroke-width="14"/><path d="M114 124 q-10 20 2 36 q10 14 -4 30" stroke="#ff9ed8" stroke-width="7"/>
          <path d="M140 120 q10 20 -4 36 q-12 14 2 30" stroke="${INK}" stroke-width="14"/><path d="M140 120 q10 20 -4 36 q-12 14 2 30" stroke="#ff9ed8" stroke-width="7"/>
        </g>
        <path d="M30 122 C30 60 62 30 100 30 C138 30 170 60 170 122 Q160 112 150 124 Q138 112 126 124 Q113 112 100 124 Q87 112 74 124 Q62 112 50 124 Q40 112 30 122 Z" fill="#c3a6ff" ${S}/>
        <ellipse cx="70" cy="58" rx="16" ry="9" fill="#fff" opacity=".45" transform="rotate(-30 70 58)"/>
        <circle cx="132" cy="56" r="5" fill="#fff" opacity=".5"/>
        ${eye(80, 88, 12, { look: [0, -3], side: 'l' })}${eye(120, 88, 12, { look: [0, -3], side: 'r' })}
        ${blush(64, 104)}${blush(136, 104)}
        ${mouth(100, 104, 'smile', 18)}
      `;
    },
  },
  {
    id: 'sushi', name: 'Sushi Sam', col: '#ff8c61', bg: '#2b2d42',
    horns: [[68, 48, 0], [132, 48, 1]],
    draw() {
      return `
        <path d="M34 104 Q34 84 54 84 L146 84 Q166 84 166 104 L166 164 Q166 182 146 182 L54 182 Q34 182 34 164 Z" fill="#fffaf0" ${S}/>
        <g fill="#efe6d4"><ellipse cx="56" cy="168" rx="7" ry="4"/><ellipse cx="146" cy="104" rx="6" ry="4"/><ellipse cx="148" cy="166" rx="7" ry="4"/></g>
        <path d="M24 92 C24 52 60 42 100 44 C140 42 176 52 176 92 C176 104 160 108 100 106 C40 108 24 104 24 92 Z" fill="#ff8c61" ${S}/>
        <path d="M50 58 C58 76 60 90 56 102 M84 50 C92 70 92 88 88 104 M118 50 C126 70 126 88 122 104 M150 58 C156 76 156 90 152 100" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".75"/>
        <rect x="88" y="40" width="24" height="146" rx="3" fill="#1f3b2c" ${S4}/>
        ${eye(64, 132, 11, { side: 'l' })}${eye(136, 132, 11, { side: 'r' })}
        ${blush(56, 154, 7)}${blush(144, 154, 7)}
        <path d="M60 158 q-4 0 0 0" />
        ${EVIL ? mouth(100, 156, 'grin', 30) : `<path d="M66 154 q34 26 68 0" fill="none" ${S}/>`}
      `;
    },
  },
  {
    id: 'donut', name: 'Donna Nut', col: '#ff8fc8', bg: '#3ddc97',
    horns: [[62, 46, 0], [138, 46, 1]],
    draw() {
      const sp = [[64, 62, '#ffd93b', 20], [86, 46, '#4f7cff', -30], [118, 44, '#fff', 50], [140, 64, '#3ddc84', 10], [52, 92, '#4f7cff', 70], [150, 96, '#ffd93b', -60], [100, 38, '#ff4d6d', 90]];
      return `
        <circle cx="100" cy="108" r="78" fill="#d9965b" ${S}/>
        <path d="M30 104 C28 60 64 32 100 32 C136 32 172 60 170 104 C170 118 160 116 158 128 C156 144 140 140 138 128 C132 136 122 132 120 124 C104 130 96 130 80 124 C78 136 64 140 60 128 C58 116 44 140 40 124 C38 116 30 118 30 104 Z" fill="#ff8fc8" ${S}/>
        ${sp.map(([x, y, c, r]) => `<rect x="${x - 8}" y="${y - 3}" width="16" height="6" rx="3" fill="${c}" transform="rotate(${r} ${x} ${y})"/>`).join('')}
        <circle cx="100" cy="108" r="18" fill="#000" fill-opacity=".001" ${S}/>
        <circle cx="100" cy="108" r="15" fill="rgba(0,0,0,.18)"/>
        ${eye(66, 90, 12, { side: 'l' })}${eye(134, 90, 12, { side: 'r' })}
        ${blush(60, 150)}${blush(140, 150)}
        ${mouth(100, 148, 'grin', 30)}
      `;
    },
  },
  {
    id: 'ghost', name: 'Boo-Hoo', col: '#f1f3ff', bg: '#8b5cf6',
    horns: [[70, 46, 0], [130, 46, 1]],
    draw() {
      return `
        <path d="M42 176 L42 96 C42 54 70 30 100 30 C130 30 158 54 158 96 L158 176 Q146 162 134 178 Q122 162 110 178 Q100 164 90 178 Q78 162 66 178 Q54 162 42 176 Z" fill="#f1f3ff" ${S}/>
        <path d="M54 92 C54 64 72 46 92 42" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" opacity=".8"/>
        ${EVIL ? '' : `<path d="M70 100 L66 168 L80 168 L78 100 Z" fill="#7ad3ff" opacity=".9"/><path d="M122 100 L120 168 L134 168 L130 100 Z" fill="#7ad3ff" opacity=".9"/>`}
        ${eye(76, 92, 13, { lid: 'worried', side: 'l', look: [0, -2] })}${eye(126, 92, 13, { lid: 'worried', side: 'r', look: [0, -2] })}
        ${EVIL ? mouth(100, 122, 'grin', 30) : `<path d="M84 132 Q100 112 116 132 Q100 126 84 132 Z" fill="#7a2140" ${S}/>`}
      `;
    },
  },
  {
    id: 'octo', name: 'Party Octo', col: '#ff7b54', bg: '#22d3ee',
    horns: [[64, 62, 0], [136, 62, 1]],
    draw() {
      const leg = (d) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="22" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#ff7b54" stroke-width="12" stroke-linecap="round"/>`;
      return `
        ${leg('M66 140 Q40 160 50 182 Q60 190 64 178')}
        ${leg('M88 148 Q80 176 90 186')}
        ${leg('M112 148 Q120 176 110 186')}
        ${leg('M134 140 Q160 160 150 182 Q140 190 136 178')}
        <path d="M100 58 C142 58 164 88 162 118 C160 144 136 156 100 156 C64 156 40 144 38 118 C36 88 58 58 100 58 Z" fill="#ff7b54" ${S}/>
        <circle cx="62" cy="128" r="5" fill="#ffb199"/><circle cx="140" cy="132" r="4" fill="#ffb199"/>
        ${EVIL ? '' : `<path d="M74 66 L102 6 L128 66 Z" fill="#ffd93b" ${S}/><path d="M84 46 L120 46 M92 28 L112 28" stroke="#ff4d6d" stroke-width="6"/><circle cx="102" cy="8" r="9" fill="#4f7cff" ${S4}/>`}
        ${eye(80, 104, 12, { look: [2, 0], side: 'l' })}${eye(120, 104, 12, { look: [2, 0], side: 'r' })}
        ${blush(68, 124)}${blush(132, 124)}
        ${mouth(100, 126, 'o', 22)}
      `;
    },
  },
  {
    id: 'frog', name: 'Froggo', col: '#46d17a', bg: '#ff5d8f',
    horns: [[58, 30, 0], [142, 30, 1]],
    draw() {
      return `
        <path d="M100 66 C150 66 176 98 172 132 C168 170 136 184 100 184 C64 184 32 170 28 132 C24 98 50 66 100 66 Z" fill="#46d17a" ${S}/>
        <circle cx="64" cy="66" r="28" fill="#46d17a" ${S}/><circle cx="136" cy="66" r="28" fill="#46d17a" ${S}/>
        <path d="M44 150 C70 172 130 172 156 150" fill="#bff5c9" opacity=".7"/>
        ${eye(64, 64, 18, { look: [3, 2], side: 'l' })}${eye(136, 64, 18, { look: [-3, 2], side: 'r' })}
        <circle cx="86" cy="104" r="3" fill="${INK}"/><circle cx="114" cy="104" r="3" fill="${INK}"/>
        ${blush(52, 118)}${blush(148, 118)}
        ${EVIL ? mouth(100, 126, 'grin', 70) : `<path d="M40 118 Q100 156 160 118" fill="none" ${S}/>
        <path d="M110 134 C116 160 150 168 162 186 C170 196 186 188 180 176 C172 160 140 156 126 134 Z" fill="#ff6f91" ${S4}/>`}
      `;
    },
  },
  {
    id: 'shroom', name: 'Shroomie', col: '#ef476f', bg: '#a3e635',
    horns: [[64, 30, 0], [136, 30, 1]],
    draw() {
      return `
        <path d="M66 104 C60 140 62 168 72 184 L128 184 C138 168 140 140 134 104 Z" fill="#fff0d6" ${S}/>
        <path d="M18 104 C18 52 56 22 100 22 C144 22 182 52 182 104 C182 116 170 118 100 118 C30 118 18 116 18 104 Z" fill="#ef476f" ${S}/>
        <circle cx="64" cy="66" r="13" fill="#fff" ${S4}/><circle cx="112" cy="46" r="10" fill="#fff" ${S4}/><circle cx="146" cy="82" r="14" fill="#fff" ${S4}/><circle cx="96" cy="88" r="8" fill="#fff" ${S4}/><circle cx="34" cy="100" r="6" fill="#fff" ${S4}/>
        ${eye(86, 140, 10, { side: 'l' })}${eye(114, 140, 10, { side: 'r' })}
        ${blush(76, 160, 6)}${blush(124, 160, 6)}
        ${mouth(100, 160, 'smile', 16)}
        <ellipse cx="80" cy="188" rx="14" ry="7" fill="#9a6232" ${S4}/><ellipse cx="120" cy="188" rx="14" ry="7" fill="#9a6232" ${S4}/>
      `;
    },
  },
  {
    id: 'robot', name: 'Robo-Rick', col: '#a9b6c8', bg: '#ff6b35',
    horns: [[52, 54, 0], [148, 54, 1]],
    draw() {
      const ledEye = (x) => (EVIL
        ? `<path d="M${x - 12} ${100} L${x + 12} ${108} L${x - 12} ${112} Z" fill="#ff2a3d"/>`
        : `<rect x="${x - 12}" y="96" width="24" height="16" rx="8" fill="#5ef2c8"/><rect x="${x - 7}" y="99" width="8" height="5" rx="2" fill="#fff" opacity=".8"/>`);
      return `
        <path d="M100 48 L100 22" ${S}/><circle cx="100" cy="18" r="10" fill="${EVIL ? '#ff2a3d' : '#ffd93b'}" ${S}/>
        <rect x="22" y="88" width="18" height="40" rx="7" fill="#7e8da3" ${S}/><rect x="160" y="88" width="18" height="40" rx="7" fill="#7e8da3" ${S}/>
        <rect x="36" y="46" width="128" height="124" rx="26" fill="#a9b6c8" ${S}/>
        <rect x="50" y="76" width="100" height="74" rx="16" fill="#1f2a44" ${S4}/>
        ${ledEye(78)}${ledEye(122)}
        ${EVIL ? `<path d="M74 132 L84 124 L94 132 L104 124 L114 132 L124 124" fill="none" stroke="#ff2a3d" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>` : `<path d="M78 128 Q100 144 122 128" fill="none" stroke="#5ef2c8" stroke-width="6" stroke-linecap="round"/>`}
        <circle cx="50" cy="60" r="4" fill="#7e8da3"/><circle cx="150" cy="60" r="4" fill="#7e8da3"/><circle cx="50" cy="158" r="4" fill="#7e8da3"/><circle cx="150" cy="158" r="4" fill="#7e8da3"/>
        <rect x="80" y="170" width="40" height="18" rx="5" fill="#7e8da3" ${S}/>
      `;
    },
  },
  {
    id: 'penguin', name: 'Pengu', col: '#2b3a67', bg: '#e0f2fe',
    horns: [[70, 40, 0], [130, 40, 1]],
    draw() {
      return `
        <path d="M40 120 Q24 140 34 160 Q44 150 50 140 Z" fill="#2b3a67" ${S}/>
        <path d="M160 120 Q176 140 166 160 Q156 150 150 140 Z" fill="#2b3a67" ${S}/>
        <path d="M100 24 C144 24 162 70 160 118 C158 164 134 182 100 182 C66 182 42 164 40 118 C38 70 56 24 100 24 Z" fill="#2b3a67" ${S}/>
        <path d="M100 58 C128 58 142 84 140 122 C138 156 124 170 100 170 C76 170 62 156 60 122 C58 84 72 58 100 58 Z" fill="#fff"/>
        <path d="M70 72 C66 58 86 48 100 62 C114 48 134 58 130 72 Z" fill="#fff"/>
        ${eye(82, 84, 11, { side: 'l' })}${eye(118, 84, 11, { side: 'r' })}
        <path d="M86 102 L114 102 L100 120 Z" fill="#ff9f1c" ${S4}/>
        ${EVIL ? mouth(100, 122, 'grin', 24) : ''}
        ${blush(72, 106, 7)}${blush(128, 106, 7)}
        ${EVIL ? '' : `<path d="M100 140 L80 130 L80 152 Z M100 140 L120 130 L120 152 Z" fill="#ff4d6d" ${S4}/><circle cx="100" cy="140" r="6" fill="#ff4d6d" ${S4}/>`}
        <ellipse cx="78" cy="184" rx="16" ry="7" fill="#ff9f1c" ${S4}/><ellipse cx="122" cy="184" rx="16" ry="7" fill="#ff9f1c" ${S4}/>
      `;
    },
  },
];

export const CHAR_BY_ID = Object.fromEntries(CHARS.map((c) => [c.id, c]));

const cache = new Map();
// Full SVG element for a critter. evil=true draws the evil twin.
export function charSVG(id, evil = false, cls = '') {
  const key = `${id}|${evil}|${cls}`;
  if (cache.has(key)) return cache.get(key);
  const c = CHAR_BY_ID[id];
  if (!c) return '';
  EVIL = evil;
  const body = c.draw();
  const h = horns(c.horns);
  EVIL = false;
  const svg = `<svg class="critter ${cls}" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-label="${c.name}${evil ? ' (evil twin)' : ''}">${evil ? h : ''}${body}</svg>`;
  cache.set(key, svg);
  return svg;
}
