const any = a => a[Math.floor(Math.random() * a.length)];
const day = (off = 0) => new Date(Date.now() - off * 864e5).toDateString();
let stats = { streak: 0, best: 0, last: '', bonus: 0, sessions: 0, coffee: '' };
try { stats = { ...stats, ...JSON.parse(localStorage.getItem('stats')) }; } catch {}
const store = () => { try { localStorage.setItem('stats', JSON.stringify(stats)); } catch {} };
const bondLevel = () => Math.min(10, 1 + Math.floor(stats.sessions / 2) + stats.bonus);
function badge() { $('badge').textContent = `💜 Bond ${bondLevel()}  🔥 ${stats.streak} day${stats.streak === 1 ? '' : 's'}`; }
if (stats.last !== day()) {
  stats.streak = stats.last === day(1) ? stats.streak + 1 : 1;
  stats.best = Math.max(stats.best, stats.streak); stats.last = day(); store();
}
badge();
$('coffee').onclick = () => {
  if (stats.coffee === day()) return say('One coffee a day. I need to sleep sometime.');
  stats.coffee = day(); stats.streak = Math.max(stats.streak, stats.best); stats.bonus++; store(); badge();
  setMood('blush'); say(any(COFFEE));
};

// Study receipt
let roast = any(ROASTS), blockedCount = 0, minutesDone = 0;
window.addEventListener('message', e => {
  if (e.source === window && e.data?.fromBlocker && e.data.event === 'closed') { blockedCount++; roast = any(ROASTS); }
});
function finishSession(min) { minutesDone += min; stats.sessions++; store(); badge(); receipt(); }
function receipt() {
  const c = document.createElement('canvas'); c.width = 600; c.height = 860;
  const g = c.getContext('2d');
  g.fillStyle = '#f6f3ea'; g.fillRect(0, 0, 600, 860);
  g.fillStyle = '#111'; g.fillRect(170, 50, 260, 150);
  g.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--c');
  g.fillRect(210, 90, 60, 70); g.fillRect(330, 90, 60, 70);
  g.fillStyle = '#111'; g.textAlign = 'center';
  let y = 255;
  const line = (t, size = 24) => { g.font = `${size}px monospace`; g.fillText(t, 300, y); y += size + 18; };
  line('STUDY RECEIPT', 40); line($('name').value.slice(0, 20)); line(new Date().toLocaleDateString()); line('--------------------------------');
  line(`Focus minutes survived: ${minutesDone}`); line(`Tabs blocked: ${blockedCount}`); line(`Bond level: ${bondLevel()}/10`); line(`Streak: ${stats.streak}`); line('--------------------------------');
  let row = '';
  for (const w of roast.split(' ')) { if ((row + w).length > 34) { line(row, 22); row = ''; } row += w + ' '; }
  line(row, 22); y = 820; line(location.host || 'DeskBot', 22);
  const a = document.createElement('a'); a.href = c.toDataURL(); a.download = 'study-receipt.png'; a.click();
}
$('receipt').onclick = receipt;

// Late night
function night() { document.body.classList.toggle('late', new Date().getHours() < 4); }
night(); setInterval(night, 60000);
setInterval(() => { if (listening && !speaking && !end && new Date().getHours() < 4) say(any(LATE)); }, 600000);
document.addEventListener('click', () => { if (new Date().getHours() < 4) setTimeout(() => say(any(LATE)), 500); }, { once: true });

// Ambient sound made with Web Audio
let audio, timerId;
$('sound').onchange = () => {
  clearTimeout(timerId); audio?.close(); audio = null;
  const kind = $('sound').value; if (kind === 'off') return;
  audio = new AudioContext();
  const out = (node, vol) => { const v = audio.createGain(); v.gain.value = vol; node.connect(v).connect(audio.destination); };
  const filter = (type, f) => { const n = audio.createBiquadFilter(); n.type = type; n.frequency.value = f; return n; };
  const noise = (f, vol, secs) => {
    const buf = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate);
    buf.getChannelData(0).forEach((_, i, d) => d[i] = Math.random() * 2 - 1);
    const src = audio.createBufferSource(); src.buffer = buf; src.loop = true;
    const low = filter('lowpass', f); src.connect(low); out(low, vol); src.start(); if (secs) src.stop(audio.currentTime + secs);
  };
  if (kind === 'hum') {
    for (const f of [55, 82.5, 110.4]) { const o = audio.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; const low = filter('lowpass', 240); o.connect(low); out(low, .06); o.start(); }
    return noise(3000, .01);
  }
  noise(1800, .12);
  const boom = () => { noise(110, .9, 1.8); timerId = setTimeout(boom, 8000 + Math.random() * 12000); };
  if (kind === 'thunder') boom();
};

// Floating buddy
$('pop').onclick = async () => {
  if (!window.documentPictureInPicture) return say('The floating buddy needs Chrome or Edge on a computer.');
  const w = await documentPictureInPicture.requestWindow({ width: 320, height: 260 });
  document.querySelectorAll('style').forEach(st => w.document.head.append(st.cloneNode(true)));
  for (const id of ['face', 'mouth', 'timer']) w.document.body.append($(id).cloneNode(true));
  const sync = setInterval(() => {
    w.document.body.className = document.body.className;
    w.document.documentElement.style.cssText = document.documentElement.style.cssText;
    w.document.getElementById('face').className = $('face').className;
    w.document.getElementById('timer').textContent = $('timer').textContent;
  }, 100);
  w.document.onpointermove = e => { w.document.getElementById('face').style.translate = `${(e.clientX / w.innerWidth - .5) * 24}px ${(e.clientY / w.innerHeight - .5) * 16}px`; };
  w.addEventListener('pagehide', () => clearInterval(sync));
};
