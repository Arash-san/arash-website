// Small visual effects: confetti rain and tap bursts.

const COLORS = ['#ff3d7f', '#ffd23f', '#3ddc97', '#4fc3ff', '#c56bff', '#ff9f1c'];

export function confetti(parent, n = 120) {
  const c = document.createElement('canvas');
  c.className = 'confetti';
  const dpr = Math.min(2, devicePixelRatio || 1);
  c.width = innerWidth * dpr;
  c.height = innerHeight * dpr;
  parent.appendChild(c);
  const g = c.getContext('2d');
  g.scale(dpr, dpr);
  const parts = Array.from({ length: n }, () => ({
    x: Math.random() * innerWidth,
    y: -20 - Math.random() * innerHeight * 0.6,
    vx: (Math.random() - 0.5) * 3,
    vy: 2 + Math.random() * 4,
    r: Math.random() * Math.PI,
    vr: (Math.random() - 0.5) * 0.3,
    w: 8 + Math.random() * 8,
    h: 5 + Math.random() * 6,
    col: COLORS[Math.floor(Math.random() * COLORS.length)],
  }));
  const t0 = performance.now();
  const step = (t) => {
    g.clearRect(0, 0, innerWidth, innerHeight);
    let alive = 0;
    for (const p of parts) {
      p.x += p.vx + Math.sin((t + p.w * 99) / 400) * 0.8;
      p.y += p.vy;
      p.r += p.vr;
      if (p.y < innerHeight + 30) alive++;
      g.save();
      g.translate(p.x, p.y);
      g.rotate(p.r);
      g.fillStyle = p.col;
      g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(t / 200 + p.w)));
      g.restore();
    }
    if (alive && t - t0 < 9000) requestAnimationFrame(step);
    else c.remove();
  };
  requestAnimationFrame(step);
}

// a ring of dots flying out of (x, y) inside el
export function burst(el, x, y, color = '#fff', n = 12) {
  for (let i = 0; i < n; i++) {
    const d = document.createElement('i');
    d.className = 'spark';
    const a = (i / n) * Math.PI * 2 + Math.random() * 0.4;
    const dist = 50 + Math.random() * 60;
    d.style.left = `${x}px`;
    d.style.top = `${y}px`;
    d.style.background = i % 3 === 0 ? '#fff' : color;
    el.appendChild(d);
    d.animate([
      { transform: 'translate(-50%,-50%) scale(1)', opacity: 1 },
      { transform: `translate(calc(-50% + ${Math.cos(a) * dist}px), calc(-50% + ${Math.sin(a) * dist}px)) scale(0.2)`, opacity: 0 },
    ], { duration: 450 + Math.random() * 200, easing: 'cubic-bezier(.1,.8,.3,1)' }).onfinish = () => d.remove();
  }
}
