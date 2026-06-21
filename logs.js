// logs.js — case archive page

function fmtDate(iso) {
  try { return new Date(iso).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }); }
  catch { return iso; }
}

function render() {
  const grid = document.getElementById('logGrid');
  const empty = document.getElementById('emptyState');
  const entries = GhostLog.all();

  grid.innerHTML = '';
  if (entries.length === 0) {
    empty.hidden = false;
    grid.hidden = true;
    return;
  }
  empty.hidden = true;
  grid.hidden = false;

  entries.forEach((e, i) => {
    const card = document.createElement('div');
    card.className = 'case-card';
    card.style.setProperty('--tilt', (i % 2 === 0 ? '-0.6deg' : '0.5deg'));
    card.innerHTML = `
      <div class="cc-head">
        <span>CASE #${e.id}</span>
        <span>${fmtDate(e.date)}</span>
      </div>
      <h3>${e.name}</h3>
      <p class="cc-meta">${e.type}</p>
      <p class="cc-meta">${e.location ? 'Logged at: ' + e.location : 'Location: not specified'}</p>
      <span class="cc-level">${e.level} mG PEAK</span>
      <div style="margin-top:18px;">
        <button class="btn" data-id="${e.id}" style="border-color:rgba(28,26,20,0.3); color:var(--ink-dim); padding:8px 14px; font-size:11px;">Delete Entry</button>
      </div>
    `;
    card.querySelector('button').addEventListener('click', () => {
      GhostLog.remove(e.id);
      render();
    });
    grid.appendChild(card);
  });
}

document.getElementById('clearBtn')?.addEventListener('click', () => {
  if (GhostLog.all().length === 0) return;
  if (confirm('Clear all case logs? This cannot be undone.')) {
    GhostLog.clear();
    render();
  }
});

render();
