// shared.js — nav behavior used across all pages
document.addEventListener('DOMContentLoaded', () => {
  const toggle = document.querySelector('.nav-toggle');
  const links = document.querySelector('.nav-links');
  if (toggle && links) {
    toggle.addEventListener('click', () => links.classList.toggle('open'));
    links.querySelectorAll('a').forEach(a => a.addEventListener('click', () => links.classList.remove('open')));
  }

  // mark current page in nav
  const path = location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.nav-links a').forEach(a => {
    const href = a.getAttribute('href');
    if (href === path) a.setAttribute('aria-current', 'page');
  });
});

// ---- shared utilities used by scanner.js / logs.js ----
const GhostLog = {
  KEY: 'spirit_detected_logs_v1',
  all() {
    try { return JSON.parse(localStorage.getItem(this.KEY)) || []; }
    catch { return []; }
  },
  save(entry) {
    const list = this.all();
    list.unshift(entry);
    localStorage.setItem(this.KEY, JSON.stringify(list));
  },
  remove(id) {
    const list = this.all().filter(e => e.id !== id);
    localStorage.setItem(this.KEY, JSON.stringify(list));
  },
  clear() {
    localStorage.removeItem(this.KEY);
  }
};

function pad(n) { return n.toString().padStart(2, '0'); }
function timeNow() {
  const d = new Date();
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

// ---- analog gauge component, shared by index + scanner pages ----
const SVG_NS = 'http://www.w3.org/2000/svg';
const Gauge = {
  init(svg) {
    const ticksGroup = svg.querySelector('.gauge-ticks');
    const needleGroup = svg.querySelector('.gauge-needle');
    const cx = 150, cy = 150, rOuter = 130, rInner = 113, rLabel = 96;
    const minDeg = -85, maxDeg = 85;
    const steps = 10;

    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const deg = minDeg + (maxDeg - minDeg) * t;
      const rad = deg * Math.PI / 180;
      const major = i % 2 === 0;
      const x1 = cx + rOuter * Math.sin(rad), y1 = cy - rOuter * Math.cos(rad);
      const x2 = cx + rInner * Math.sin(rad), y2 = cy - rInner * Math.cos(rad);

      const line = document.createElementNS(SVG_NS, 'line');
      line.setAttribute('x1', x1); line.setAttribute('y1', y1);
      line.setAttribute('x2', x2); line.setAttribute('y2', y2);
      line.setAttribute('class', major ? 'gtick gtick-major' : 'gtick');
      ticksGroup.appendChild(line);

      if (major) {
        const lx = cx + rLabel * Math.sin(rad), ly = cy - rLabel * Math.cos(rad);
        const text = document.createElementNS(SVG_NS, 'text');
        text.setAttribute('x', lx); text.setAttribute('y', ly);
        text.setAttribute('class', 'gtick-label');
        text.setAttribute('text-anchor', 'middle');
        text.setAttribute('dominant-baseline', 'middle');
        text.textContent = Math.round(t * 100);
        ticksGroup.appendChild(text);
      }
    }

    function setValue(v) {
      const clamped = Math.max(0, Math.min(100, v));
      const deg = minDeg + (maxDeg - minDeg) * (clamped / 100);
      needleGroup.style.transform = `rotate(${deg}deg)`;
    }
    setValue(6);
    return { setValue };
  }
};
