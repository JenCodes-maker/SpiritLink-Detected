// scanner.js — the live detector page

const ENTITY_TYPES = [
  'Residual Haunting', 'Class II Apparition', 'Poltergeist Activity',
  'Shadow Entity', 'Class I Apparition', 'Intelligent Haunting', 'Energy Anomaly'
];
const ENTITY_A = ['Hollow', 'Weeping', 'Quiet', 'Pale', 'Drifting', 'Forgotten', 'Restless', 'Low', 'Faded', 'Long'];
const ENTITY_B = ['Whisper', 'Widow', 'Visitor', 'Echo', 'Tenant', 'Watcher', 'Stranger', 'Footstep', 'Light', 'Hour'];

function generateEntity() {
  const type = ENTITY_TYPES[Math.floor(Math.random() * ENTITY_TYPES.length)];
  const name = `The ${ENTITY_A[Math.floor(Math.random() * ENTITY_A.length)]} ${ENTITY_B[Math.floor(Math.random() * ENTITY_B.length)]}`;
  return { type, name };
}

// ---------- sound engine (synthesized, no audio files) ----------
const SoundEngine = {
  ctx: null, noiseSource: null, noiseGain: null,
  enabled: false, scanning: false,
  ensureContext() {
    if (this.ctx) return;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    this.ctx = new Ctx();
    const duration = 2, rate = this.ctx.sampleRate;
    const buffer = this.ctx.createBuffer(1, duration * rate, rate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    this.noiseSource = this.ctx.createBufferSource();
    this.noiseSource.buffer = buffer;
    this.noiseSource.loop = true;
    this.noiseGain = this.ctx.createGain();
    this.noiseGain.gain.value = 0;
    this.noiseSource.connect(this.noiseGain).connect(this.ctx.destination);
    this.noiseSource.start();
  },
  applyNoiseLevel() {
    if (!this.ctx) return;
    const target = (this.enabled && this.scanning) ? 0.022 : 0;
    this.noiseGain.gain.linearRampToValueAtTime(target, this.ctx.currentTime + 0.3);
  },
  setEnabled(on) { this.enabled = on; this.applyNoiseLevel(); },
  setScanning(on) { this.scanning = on; this.applyNoiseLevel(); },
  beep(freq, duration = 0.09, gainVal = 0.05) {
    if (!this.ctx || !this.enabled) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    g.gain.value = 0;
    osc.connect(g).connect(this.ctx.destination);
    const t = this.ctx.currentTime;
    g.gain.linearRampToValueAtTime(gainVal, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.start(t);
    osc.stop(t + duration + 0.02);
  },
  alertTone() {
    if (!this.ctx || !this.enabled) return;
    [0, 130, 260].forEach((delay, i) => {
      setTimeout(() => this.beep(680 - i * 60, 0.16, 0.07), delay);
    });
  }
};

// ---------- page wiring ----------
document.addEventListener('DOMContentLoaded', () => {
  const svg = document.querySelector('#liveGauge svg');
  const gauge = Gauge.init(svg);
  const readingEl = document.getElementById('liveReading');
  const terminal = document.getElementById('terminal');
  const scanBtn = document.getElementById('scanBtn');
  const soundBtn = document.getElementById('soundBtn');
  const statusBadge = document.getElementById('statusBadge');
  const statusText = document.getElementById('statusText');
  const locationInput = document.getElementById('locationInput');
  const contactSection = document.getElementById('contactSection');

  let scanning = false;
  let value = 4;
  let tickHandle = null;
  let beepHandle = null;
  let suppressed = false; // true while a contact card is awaiting a decision

  function setStatus(mode) {
    statusBadge.className = 'status-badge ' + mode;
    statusText.textContent = mode === 'idle' ? 'IDLE' : mode === 'scanning' ? 'SCANNING' : 'CONTACT';
  }

  function log(text, cls = '') {
    const line = document.createElement('div');
    line.className = 'terminal-line ' + cls;
    line.innerHTML = `<span class="t-time">${timeNow()}</span>${text}`;
    terminal.appendChild(line);
    while (terminal.children.length > 80) terminal.removeChild(terminal.firstChild);
    terminal.scrollTop = terminal.scrollHeight;
  }

  function flavorLine(v) {
    if (v < 12) return ['Field stable.', 'No anomalies.', 'Reading nominal.', 'Baseline noise only.'][Math.floor(Math.random() * 4)];
    if (v < 30) return ['Minor fluctuation.', 'Field drifting.', 'Low-grade interference.'][Math.floor(Math.random() * 3)];
    return ['Reading climbing.', 'Field unstable.', 'Watch the needle.'][Math.floor(Math.random() * 3)];
  }

  function tick() {
    if (suppressed) return;
    const drift = (Math.random() - 0.5) * 16;
    value = Math.max(2, Math.min(28, value + drift));

    // small, rare chance of a contact spike — slightly likelier the longer a scan runs
    const contactChance = 0.045;
    if (Math.random() < contactChance) {
      triggerContact();
      return;
    }

    gauge.setValue(value);
    readingEl.textContent = Math.round(value).toString().padStart(2, '0');
    log(`${Math.round(value)} mG — ${flavorLine(value)}`);
    SoundEngine.beep(220 + value * 5, 0.06, 0.025);
  }

  function triggerContact() {
    suppressed = true;
    value = 72 + Math.random() * 28;
    gauge.setValue(value);
    readingEl.textContent = Math.round(value).toString();
    setStatus('contact');
    document.body.classList.add('flicker');
    setTimeout(() => document.body.classList.remove('flicker'), 1400);
    SoundEngine.alertTone();
    log(`${Math.round(value)} mG — SPIKE DETECTED`, 'alert');
    log('Signal holding. Possible contact.', 'hit');

    const entity = generateEntity();
    const id = Math.floor(1000 + Math.random() * 9000);
    document.getElementById('ccId').textContent = id;
    document.getElementById('ccDate').textContent = new Date().toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
    document.getElementById('ccName').textContent = entity.name;
    document.getElementById('ccType').textContent = entity.type;
    document.getElementById('ccLocation').textContent = locationInput.value.trim()
      ? `Logged at: ${locationInput.value.trim()}` : 'Location: not specified';
    document.getElementById('ccLevel').textContent = `${Math.round(value)} mG PEAK`;
    contactSection.hidden = false;
    contactSection.scrollIntoView({ behavior: 'smooth', block: 'center' });

    window._pendingCase = { id, name: entity.name, type: entity.type, level: Math.round(value), location: locationInput.value.trim(), date: new Date().toISOString() };
  }

  function resumeAfterContact() {
    suppressed = false;
    contactSection.hidden = true;
    if (scanning) setStatus('scanning');
    value = 6;
  }

  document.getElementById('saveCaseBtn').addEventListener('click', () => {
    if (window._pendingCase) {
      GhostLog.save(window._pendingCase);
      log(`Case #${window._pendingCase.id} filed to case log.`, 'hit');
    }
    resumeAfterContact();
  });
  document.getElementById('dismissCaseBtn').addEventListener('click', () => {
    log('Contact dismissed. Not logged.');
    resumeAfterContact();
  });

  scanBtn.addEventListener('click', () => {
    SoundEngine.ensureContext();
    scanning = !scanning;
    if (scanning) {
      scanBtn.textContent = 'Stop Scan';
      setStatus('scanning');
      log('— Scan started —', 'hit');
      SoundEngine.setScanning(true);
      tickHandle = setInterval(tick, 900);
    } else {
      scanBtn.textContent = 'Start Scan';
      setStatus('idle');
      log('— Scan stopped —');
      SoundEngine.setScanning(false);
      clearInterval(tickHandle);
      gauge.setValue(2);
      readingEl.textContent = '00';
    }
  });

  soundBtn.addEventListener('click', () => {
    SoundEngine.ensureContext();
    const next = !SoundEngine.enabled;
    SoundEngine.setEnabled(next);
    soundBtn.textContent = `Sound: ${next ? 'On' : 'Off'}`;
    soundBtn.setAttribute('aria-pressed', String(next));
  });

  log('Instrument ready. Press start to begin scanning.');
});
