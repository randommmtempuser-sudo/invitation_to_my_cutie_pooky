
(() => {
'use strict';

const IMG = {
  uuuh:      'assets/img/uuuh.webp',
  bearHeart: 'assets/img/bear-heart.webp',
  dino:      'assets/img/dino-flower.webp',
  meHeart:   'assets/img/me-heart.webp',
  bearDance: 'assets/img/bear-dance.gif',
  cat1:      'assets/img/cat-1.gif',
  cat2:      'assets/img/cat-2.gif',
  cat3:      'assets/img/cat-3.gif',
  cat4:      'assets/img/cat-4.gif'
};

const FLOATERS = [
  { src: IMG.bearDance, framed: false, w: [110, 190], weight: 3 },
  { src: IMG.cat1,      framed: false, w: [96, 165],  weight: 3 },
  { src: IMG.cat2,      framed: false, w: [96, 165],  weight: 3 },
  { src: IMG.cat3,      framed: false, w: [96, 165],  weight: 3 },
  { src: IMG.cat4,      framed: false, w: [96, 165],  weight: 3 },
  { src: IMG.bearHeart, framed: false, w: [92, 150],  weight: 3 },
  { src: IMG.dino,      framed: false, w: [88, 145],  weight: 2 },
  { src: IMG.meHeart,   framed: true,  w: [96, 150],  weight: 2 },
  { src: IMG.uuuh,      framed: true,  w: [82, 130],  weight: 1 }
];
const BAG = FLOATERS.flatMap(f => Array(f.weight).fill(f));

const LINES = [
  'Ой я случайно съел кнопку:( Но ничего страшного есть еще одна, можете на нее нажать:)',
  'Ой… кажется, я съел и эту:( Ничего страшного, вот вам новая:)',
  'Я не специально! Она сама прыгнула мне в клюв:(',
  'Ладно, эта точно последняя. Больше не буду. Наверное:)',
  'Всё, кнопки закончились. Осталась только «Да:)» :)'
];
const POPS = [3, 4, 6, 8, 11];
const MAX_NO = LINES.length;

const FINALE = 'Ты мое счастье, я тибя ошин силна люлю:)))';

const $  = s => document.querySelector(s);
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const K  = RM ? .4 : 1;                      

const wait  = ms => new Promise(r => setTimeout(r, ms));
const raf   = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
const rand  = (a, b) => a + Math.random() * (b - a);
const irand = (a, b) => Math.floor(rand(a, b + 1));
const pick  = a => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

const GOLD  = ['#e9c583', '#fff3cf', '#ffdf9b', '#c9963f'];
const ROSE  = ['#ff5c8a', '#ffa8c2', '#ff2e63', '#ff85a8'];
const PARTY = [...GOLD, ...ROSE, '#fff8ea', '#b06ce0', '#6ce0d0', '#ffd166'];


const Snd = {
  ctx: null, bus: null, musicBus: null, muted: false, timer: null, bar: 0,

  init() {
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.bus = this.ctx.createGain();
    this.bus.gain.value = 0.34;
    this.bus.connect(this.ctx.destination);
    this.musicBus = this.ctx.createGain();
    this.musicBus.gain.value = 0;
    this.musicBus.connect(this.ctx.destination);
  },

  get t() { return this.ctx ? this.ctx.currentTime : 0; },

  tone({ f = 440, d = .4, type = 'sine', g = .3, at = .006, when = 0, to = null, dest = null }) {
    if (!this.ctx || this.muted) return;
    const t0 = this.t + when;
    const o = this.ctx.createOscillator();
    const a = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t0);
    if (to) o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t0 + d);
    a.gain.setValueAtTime(0.0001, t0);
    a.gain.exponentialRampToValueAtTime(Math.max(.0002, g), t0 + at);
    a.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
    o.connect(a).connect(dest || this.bus);
    o.start(t0); o.stop(t0 + d + .05);
  },

  noise({ d = .3, g = .3, f = 1200, q = 1, sweep = null, when = 0 }) {
    if (!this.ctx || this.muted) return;
    const t0 = this.t + when;
    const n = Math.floor(this.ctx.sampleRate * d);
    const buf = this.ctx.createBuffer(1, n, this.ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < n; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = this.ctx.createBufferSource(); s.buffer = buf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass'; bp.frequency.setValueAtTime(f, t0); bp.Q.value = q;
    if (sweep) bp.frequency.exponentialRampToValueAtTime(sweep, t0 + d);
    const a = this.ctx.createGain();
    a.gain.setValueAtTime(g, t0);
    a.gain.exponentialRampToValueAtTime(.0001, t0 + d);
    s.connect(bp).connect(a).connect(this.bus);
    s.start(t0);
  },

  tick()   { this.tone({ f: 900, d: .09, type: 'square', g: .07 });
             this.tone({ f: 300, d: .12, type: 'sine', g: .12 }); },
  whoosh() { this.noise({ d: .8, g: .18, f: 260, sweep: 2600, q: .7 }); },
  boom()   { this.tone({ f: 160, to: 42, d: .7, type: 'sine', g: .38 });
             this.noise({ d: .5, g: .16, f: 900, sweep: 180 }); },
  pop()    { this.tone({ f: rand(520, 900), to: rand(200, 320), d: .13, type: 'triangle', g: .16 }); },
  chomp()  { this.noise({ d: .16, g: .34, f: 1500, sweep: 220, q: 1.6 });
             this.tone({ f: 220, to: 70, d: .2, type: 'sawtooth', g: .13 }); },
  gulp()   { this.tone({ f: 330, to: 110, d: .3, type: 'sine', g: .22 });
             this.tone({ f: 120, to: 60, d: .35, type: 'sine', g: .18, when: .1 }); },

  chime() {
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) =>
      this.tone({ f, d: 1.6, type: 'sine', g: .2, when: i * .07 }));
    this.tone({ f: 130.8, d: 2.4, type: 'triangle', g: .12 });
  },

  sparkle() {
    for (let i = 0; i < 4; i++)
      this.tone({ f: rand(1400, 3200), d: .3, type: 'sine', g: .05, when: i * .05 });
  },

  firework() {
    this.noise({ d: .5, g: .12, f: 1800, sweep: 300, q: .8 });
    this.tone({ f: rand(90, 150), to: 40, d: .35, type: 'sine', g: .18 });
  },

  music(on) {
    if (!this.ctx) return;
    const now = this.t;
    this.musicBus.gain.cancelScheduledValues(now);
    this.musicBus.gain.setValueAtTime(this.musicBus.gain.value, now);
    this.musicBus.gain.linearRampToValueAtTime(on && !this.muted ? .19 : 0, now + (on ? 2.4 : 1.2));

    if (on && !this.timer) {
      const PROG = [
        [174.61, 261.63, 349.23, 440.00],   
        [130.81, 196.00, 329.63, 392.00], 
        [146.83, 220.00, 349.23, 440.00],   
        [116.54, 174.61, 293.66, 349.23]   
      ];
      const STEP = [0, 1, 2, 3, 2, 3, 1, 2];
      const play = () => {
        const ch = PROG[this.bar % 4];
        ch.slice(0, 3).forEach((f, i) =>
          this.tone({ f: f / 2, d: 2.6, type: 'triangle', g: .05 + i * .01, at: .5, dest: this.musicBus }));
        STEP.forEach((s, i) => {
          const f = ch[s] * 2;
          this.tone({ f, d: 1.5, type: 'sine', g: .13, at: .004, when: i * .3, dest: this.musicBus });
          this.tone({ f: f * 2.01, d: .5, type: 'sine', g: .035, at: .003, when: i * .3, dest: this.musicBus });
        });
        this.bar++;
      };
      play();
      this.timer = setInterval(play, 2400);
    }
    if (!on && this.timer) { clearInterval(this.timer); this.timer = null; }
  }
};


function fitCanvas(c) {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  c.width  = Math.floor(innerWidth  * dpr);
  c.height = Math.floor(innerHeight * dpr);
  c.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0);
}


const bg = $('#bgfx'), bgx = bg.getContext('2d');
let stars = [], motes = [];

function seedSky() {
  const n = Math.round(clamp(innerWidth * innerHeight / 9000, 60, 190));
  stars = Array.from({ length: n }, () => ({
    x: Math.random() * innerWidth, y: Math.random() * innerHeight,
    r: rand(.4, 1.5), p: Math.random() * Math.PI * 2, s: rand(.6, 2.2),
    c: Math.random() < .22 ? '#ffd9a8' : Math.random() < .3 ? '#ffc3d6' : '#fff8ea'
  }));
  motes = Array.from({ length: RM ? 6 : 16 }, () => ({
    x: Math.random() * innerWidth, y: Math.random() * innerHeight,
    r: rand(20, 70), a: rand(.02, .07),
    vx: rand(-.14, .14), vy: rand(-.22, -.05),
    c: pick(['233,197,131', '255,120,160', '190,140,255'])
  }));
}

let skyT = 0;
function sky(t) {
  requestAnimationFrame(sky);
  if (t - skyT < 33) return;                     
  skyT = t;
  const k = t / 1000;
  bgx.clearRect(0, 0, innerWidth, innerHeight);

  for (const m of motes) {
    m.x += m.vx; m.y += m.vy;
    if (m.y < -m.r) { m.y = innerHeight + m.r; m.x = Math.random() * innerWidth; }
    if (m.x < -m.r) m.x = innerWidth + m.r;
    if (m.x > innerWidth + m.r) m.x = -m.r;
    const g = bgx.createRadialGradient(m.x, m.y, 0, m.x, m.y, m.r);
    g.addColorStop(0, `rgba(${m.c},${m.a})`);
    g.addColorStop(1, `rgba(${m.c},0)`);
    bgx.fillStyle = g;
    bgx.beginPath(); bgx.arc(m.x, m.y, m.r, 0, 7); bgx.fill();
  }

  for (const s of stars) {
    const a = .3 + .7 * (.5 + .5 * Math.sin(k * s.s + s.p));
    bgx.globalAlpha = a;
    bgx.fillStyle = s.c;
    bgx.beginPath(); bgx.arc(s.x, s.y, s.r, 0, 7); bgx.fill();
    if (s.r > 1.15) {
      bgx.globalAlpha = a * .3;
      bgx.beginPath(); bgx.arc(s.x, s.y, s.r * 3.4, 0, 7); bgx.fill();
    }
  }
  bgx.globalAlpha = 1;
}


const fx = $('#fx'), fxx = fx.getContext('2d');
let parts = [], fxOn = false, fxLast = 0;

function fxStart() { if (!fxOn) { fxOn = true; fxLast = performance.now(); requestAnimationFrame(fxTick); } }

function fxTick(t) {
  const dt = clamp((t - fxLast) / 16.667, 0, 3);
  fxLast = t;
  fxx.clearRect(0, 0, innerWidth, innerHeight);

  const glow = [];
  fxx.globalCompositeOperation = 'source-over';

  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i];
    p.life -= dt;
    if (p.life <= 0 || p.y > innerHeight + 120) { parts.splice(i, 1); continue; }

    if (p.k === 'c') {                                 
      p.vy += .17 * dt; p.vx *= .992; p.vy *= .994;
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.rot += p.vr * dt; p.flip += p.vf * dt;
      const a = clamp(p.life / 46, 0, 1);
      fxx.save();
      fxx.globalAlpha = a;
      fxx.translate(p.x, p.y);
      fxx.rotate(p.rot);
      fxx.scale(1, Math.cos(p.flip));
      fxx.fillStyle = p.col;
      if (p.sh === 'r') fxx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      else if (p.sh === 'o') { fxx.beginPath(); fxx.ellipse(0, 0, p.w / 2, p.h / 2, 0, 0, 7); fxx.fill(); }
      else {                                           
        fxx.beginPath();
        fxx.moveTo(-p.w / 2, 0);
        fxx.quadraticCurveTo(0, -p.h, p.w / 2, 0);
        fxx.quadraticCurveTo(0, p.h * .4, -p.w / 2, 0);
        fxx.fill();
      }
      fxx.restore();
    } else {
      glow.push(p);
    }
  }

  fxx.globalCompositeOperation = 'lighter';
  for (const p of glow) {
    p.px = p.x; p.py = p.y;
    p.vy += (p.k === 'f' ? .075 : .012) * dt;
    p.vx *= .972; p.vy *= .972;
    p.x += p.vx * dt; p.y += p.vy * dt;
    const a = clamp(p.life / p.max, 0, 1);
    fxx.globalAlpha = a * a;
    if (p.k === 'f') {
      fxx.strokeStyle = p.col;
      fxx.lineWidth = p.w * a;
      fxx.lineCap = 'round';
      fxx.beginPath(); fxx.moveTo(p.px, p.py); fxx.lineTo(p.x, p.y); fxx.stroke();
    } else {
      fxx.fillStyle = p.col;
      fxx.beginPath(); fxx.arc(p.x, p.y, p.w * a, 0, 7); fxx.fill();
    }
  }
  fxx.globalCompositeOperation = 'source-over';
  fxx.globalAlpha = 1;

  if (parts.length) requestAnimationFrame(fxTick);
  else fxOn = false;
}

function confetti(x, y, n, spread = Math.PI * 2, dir = -Math.PI / 2, power = 12) {
  n = Math.round(n * K);
  for (let i = 0; i < n; i++) {
    const a = dir + rand(-spread / 2, spread / 2);
    const v = rand(power * .35, power);
    parts.push({
      k: 'c', x, y,
      vx: Math.cos(a) * v, vy: Math.sin(a) * v,
      w: rand(6, 13), h: rand(8, 17),
      rot: rand(0, 7), vr: rand(-.24, .24),
      flip: rand(0, 7), vf: rand(.08, .3),
      col: pick(PARTY), sh: pick(['r', 'r', 'o', 's']),
      life: rand(150, 290)
    });
  }
  fxStart();
}

function firework(x, y, hue) {
  const cols = hue || pick([GOLD, ROSE, PARTY]);
  const n = Math.round(rand(46, 78) * K);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rand(-.06, .06);
    const v = rand(2.6, 9.5);
    const life = rand(45, 90);
    parts.push({
      k: 'f', x, y, px: x, py: y,
      vx: Math.cos(a) * v, vy: Math.sin(a) * v,
      col: pick(cols), w: rand(1.6, 3.4), life, max: life
    });
  }
  for (let i = 0; i < 12 * K; i++) {
    const life = rand(60, 140);
    parts.push({
      k: 'g', x: x + rand(-14, 14), y: y + rand(-14, 14), px: x, py: y,
      vx: rand(-1.6, 1.6), vy: rand(-1.6, 1.2),
      col: '#fff6e0', w: rand(1.2, 2.6), life, max: life
    });
  }
  fxStart();
  Snd.firework();
}

function sparkles(x, y, n = 16) {
  for (let i = 0; i < n * K; i++) {
    const a = rand(0, 7), v = rand(1, 5), life = rand(40, 90);
    parts.push({
      k: 'g', x, y, px: x, py: y,
      vx: Math.cos(a) * v, vy: Math.sin(a) * v,
      col: pick(GOLD), w: rand(1, 2.8), life, max: life
    });
  }
  fxStart();
}


const heartsLayer = $('#hearts');
const HEART_SVG = c =>
  `<svg viewBox="0 0 24 24"><path fill="${c}" d="M12 21.6c-.4 0-.8-.15-1.1-.42C6.3 17.1 2 13.2 2 8.9 2 5.6 4.5 3.2 7.6 3.2c1.8 0 3.4.83 4.4 2.2 1-1.37 2.6-2.2 4.4-2.2C19.5 3.2 22 5.6 22 8.9c0 4.3-4.3 8.2-8.9 12.28-.3.27-.7.42-1.1.42Z"/></svg>`;
const EMO = ['💖', '💕', '❤️', '💘', '🌸', '✨', '💫', '🩷'];

function heart(x, y, opt = {}) {
  const w = document.createElement('div');
  w.className = 'hw';
  const dur = opt.t ?? rand(3, 5.4);
  const dx  = opt.dx ?? rand(-innerWidth * .28, innerWidth * .28);
  const dy  = opt.dy ?? -(innerHeight * rand(.75, 1.25));
  const sz  = opt.sz ?? rand(16, 44);

  w.style.cssText =
    `--x:${x}px;--y:${y}px;--dx:${dx}px;--dy:${dy}px;--t:${dur}s`;

  const inner = document.createElement('div');
  inner.className = 'hi';
  inner.style.cssText =
    `--amp:${rand(10, 42)}px;--rot:${rand(8, 30)}deg;--s:${rand(.9, 1.9)}s;--sz:${sz}px`;

  if (Math.random() < .38) {
    inner.classList.add('emo');
    inner.textContent = pick(EMO);
  } else {
    inner.innerHTML = HEART_SVG(pick([...ROSE, ...GOLD, '#ffffff']));
    inner.style.filter = `drop-shadow(0 3px 12px rgba(255,92,138,.45))`;
  }

  w.appendChild(inner);
  heartsLayer.appendChild(w);
  setTimeout(() => w.remove(), dur * 1000 + 120);
}

function heartBurst(x, y, n) {
  n = Math.round(n * K);
  for (let i = 0; i < n; i++)
    setTimeout(() => heart(x + rand(-40, 40), y + rand(-24, 24), {
      dx: rand(-innerWidth * .45, innerWidth * .45),
      dy: -(innerHeight * rand(.7, 1.35)),
      t: rand(2.4, 4.6)
    }), i * 12);
}

function heartRain(n) {
  n = Math.round(n * K);
  for (let i = 0; i < n; i++)
    setTimeout(() => heart(rand(0, innerWidth), innerHeight + 30, {}), i * rand(40, 120));
}


const gallery = $('#gallery');

/* a landing spot that tries to stay off the words in the middle */
function spot(w) {
  const maxX = Math.max(20, innerWidth - w - 16);
  const maxY = Math.max(60, innerHeight - w - 40);
  const words = document.body.classList.contains('done')
    ? finaleText.getBoundingClientRect() : null;
  let x = 0, y = 0;
  for (let i = 0; i < 5; i++) {
    x = rand(16, maxX); y = rand(40, maxY);
    if (!words) break;
    const cx = x + w / 2, cy = y + w / 2, pad = 30;
    if (cx < words.left - pad || cx > words.right + pad ||
        cy < words.top - pad  || cy > words.bottom + pad) break;
  }
  return { x, y };
}

function pic(src, opt = {}) {
  const el = document.createElement('div');
  el.className = 'pic' + (opt.cls ? ' ' + opt.cls : '');
  const w = opt.w ?? rand(100, 170);
  const at = spot(w);
  const x = opt.x ?? at.x;
  const y = opt.y ?? at.y;

  el.style.cssText =
    `left:${x}px;top:${y}px;--w:${w}px;` +
    `--r0:${rand(-30, 30)}deg;--r1:${rand(-13, 13)}deg;--r2:${rand(-26, 26)}deg;` +
    `--dx:${rand(-70, 70)}px;--dy:${rand(-130, -30)}px;` +
    `--life:${opt.life ?? rand(4.2, 7)}s`;

  const im = document.createElement('img');
  im.src = src; im.alt = '';
  el.appendChild(im);
  gallery.appendChild(el);
  const ttl = (opt.life ?? 7) * 1000 + 800;
  setTimeout(() => el.remove(), ttl);
  return el;
}

function popPictures(n, delay = 130) {
  for (let i = 0; i < n; i++) {
    setTimeout(() => {
      const f = pick(BAG);
      pic(f.src, { w: rand(f.w[0], f.w[1]), cls: f.framed ? 'framed' : '', life: rand(4.4, 7.4) });
      if (Math.random() < .5) Snd.pop();
      const el = gallery.lastChild;
      if (el) {
        const r = el.getBoundingClientRect();
        sparkles(r.left + r.width / 2, r.top + r.height / 2, 8);
      }
    }, i * delay);
  }
}

function popUuuh(n) {
  for (let i = 0; i < n; i++) {
    setTimeout(() => {
      const w = rand(86, 150);
      pic(IMG.uuuh, { w, cls: 'uuuh framed', life: 2.7 });
      Snd.pop();
    }, i * 165);
  }
}


const io = new IntersectionObserver((es) => {
  for (const e of es) if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
}, { threshold: .18, rootMargin: '0px 0px -8% 0px' });

document.querySelectorAll('.reveal').forEach(el => {
  if (el.dataset.d) el.style.setProperty('--d', el.dataset.d);
  io.observe(el);
});


if (matchMedia('(hover:hover) and (pointer:fine)').matches && !RM) {
  document.querySelectorAll('.ticket').forEach(card => {
    card.addEventListener('pointermove', e => {
      const r = card.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - .5;
      const py = (e.clientY - r.top) / r.height - .5;
      card.style.transform =
        `perspective(900px) rotateY(${px * 8}deg) rotateX(${-py * 9}deg) translateY(-5px) scale(1.015)`;
    });
    card.addEventListener('pointerleave', () => { card.style.transform = ''; });
  });
}


const gate    = $('#gate');
const gateBtn = $('#gate-btn');
const leader  = $('#leader');
const leadNum = $('#lead-num');
const flash   = $('#flash');
const soundBtn = $('#sound');

function blink(ms = 130, strong = true) {
  flash.classList.add('on');
  if (!strong) flash.style.opacity = '.4';
  setTimeout(() => { flash.classList.remove('on'); flash.style.opacity = ''; }, ms);
}

let started = false;
async function begin() {
  if (started) return;
  started = true;

  Snd.init();
  if (Snd.ctx && Snd.ctx.state === 'suspended') Snd.ctx.resume();
  Snd.whoosh();

  Object.values(IMG).forEach(src => { const i = new Image(); i.src = src; });

  gate.classList.add('off');
  await wait(420);

  leader.classList.remove('off');
  for (const n of [3, 2, 1]) {
    leadNum.textContent = n;
    Snd.tick();
    await wait(RM ? 380 : 900);
  }

  blink(180);
  Snd.boom();
  leader.classList.add('off');
  document.body.classList.add('open');
  soundBtn.classList.remove('off');

  await wait(600);
  document.querySelectorAll('#hero .reveal').forEach(el => el.classList.add('in'));
  setTimeout(() => { leader.hidden = true; gate.hidden = true; }, 1600);
}

gateBtn.addEventListener('click', begin);

soundBtn.addEventListener('click', () => {
  Snd.muted = !Snd.muted;
  soundBtn.classList.toggle('muted', Snd.muted);
  if (Snd.bus) Snd.bus.gain.value = Snd.muted ? 0 : .34;
  if (Snd.musicBus) Snd.musicBus.gain.value = Snd.muted ? 0 : (Snd.timer ? .19 : 0);
});


const choice  = $('#choice');
const yesBtn  = $('#btn-yes');
const peng    = $('#penguin');
const speech  = $('#speech');
const speechP = speech.querySelector('p');

let noBtn   = $('#btn-no');
let attempt = 0;
let busy    = false;
let settled = false;

function crumbs(x, y, n = 16) {
  for (let i = 0; i < n; i++) {
    const c = document.createElement('i');
    c.className = 'crumb';
    const a = rand(-Math.PI, 0);
    const d = rand(40, 150);
    c.style.cssText =
      `left:${x + rand(-14, 14)}px;top:${y + rand(-12, 12)}px;` +
      `--dx:${Math.cos(a) * d}px;--dy:${Math.sin(a) * d + rand(60, 140)}px;` +
      `--r:${rand(-540, 540)}deg;--t:${rand(.7, 1.2)}s;` +
      `background:${pick(['rgba(248,238,218,.5)', 'rgba(233,197,131,.6)', 'rgba(255,255,255,.35)'])};` +
      `width:${rand(3, 7)}px;height:${rand(3, 7)}px`;
    document.body.appendChild(c);
    setTimeout(() => c.remove(), 1300);
  }
}

async function say(text, anchor) {
  const r = anchor.getBoundingClientRect();
  speechP.textContent = text;
  speech.classList.add('off');
  await raf();

  const w = speech.offsetWidth, h = speech.offsetHeight;
  const cx = r.left + r.width / 2;
  const left = clamp(cx - w / 2, 12, Math.max(12, innerWidth - w - 12));
  let top = r.top - h - 16;
  if (top < 12) top = Math.min(r.bottom + 16, innerHeight - h - 12);

  speech.style.left = left + 'px';
  speech.style.top  = top + 'px';
  speech.style.setProperty('--tail', clamp(cx - left, 18, w - 18) + 'px');

  speechP.textContent = '';
  speech.classList.remove('off');
  await wait(220);

  for (let i = 0; i < text.length; i++) {
    speechP.textContent += text[i];
    await wait(RM ? 4 : 22);
  }
}

function makeNo() {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'btn btn-no';
  b.innerHTML = '<span>Нет:(</span>';
  b.style.opacity = '0';
  b.style.scale = String(Math.max(.62, 1 - attempt * .08));
  choice.appendChild(b);
  requestAnimationFrame(() => {
    b.style.transition = 'opacity .7s ease, scale .7s cubic-bezier(.19,1,.22,1)';
    b.style.opacity = '1';
  });
  b.addEventListener('click', onNo);
  return b;
}

async function onNo(e) {
  if (busy || settled) return;
  busy = true;
  const btn = e.currentTarget;
  btn.style.pointerEvents = 'none';

  const r  = btn.getBoundingClientRect();
  const pw = peng.offsetWidth, ph = peng.offsetHeight;
  const beakX = pw * (90 / 180), beakY = ph * (114 / 224);

  /* stand just off the button; the lunge is what closes the gap */
  /* come from the right when there is room — "Да:)" always sits on the left */
  let side = 'right';
  let left = r.right + 34 - (pw - beakX);
  if (left + pw > innerWidth - 6) { side = 'left'; left = r.left - 34 - beakX; }
  left = clamp(left, 4, innerWidth - pw - 4);
  const top = clamp(r.top + r.height / 2 - beakY, 4, innerHeight - ph - 4);

  peng.classList.remove('leave');
  peng.classList.toggle('mirror', side === 'right');
  peng.classList.add('off', 'walking');
  peng.style.left = left + 'px';
  peng.style.top  = top + 'px';
  btn.style.setProperty('--bx', side === 'left' ? '-8%' : '108%');

  await raf();
  peng.classList.remove('off');
  await wait(RM ? 400 : 1000);
  peng.classList.remove('walking');

  /* bite one: gape wide, hold so she sees it, lunge, snap shut on the button */
  peng.classList.add('open');
  await wait(360);
  peng.classList.add('lunge');
  Snd.chomp();
  await wait(190);
  btn.classList.add('bite-1', 'shook');
  crumbs(side === 'left' ? r.left + 14 : r.right - 14, r.top + r.height / 2, 14);
  peng.classList.remove('open');
  await wait(300);
  peng.classList.remove('lunge');
  btn.classList.remove('shook');
  peng.classList.add('chew');
  await wait(820);
  peng.classList.remove('chew');

  /* bite two: the rest of it */
  peng.classList.add('open');
  await wait(340);
  peng.classList.add('lunge');
  Snd.chomp();
  await wait(190);
  btn.classList.add('bite-2');
  crumbs(r.left + r.width / 2, r.top + r.height / 2, 18);
  peng.classList.remove('open');
  await wait(320);
  peng.classList.remove('lunge');
  peng.classList.add('chew');
  btn.classList.add('gone');
  await wait(860);
  peng.classList.remove('chew');

  peng.classList.add('gulp');
  Snd.gulp();
  await wait(560);
  peng.classList.remove('gulp');
  btn.remove();

  const line = LINES[Math.min(attempt, LINES.length - 1)];
  const talk = say(line, peng);
  popUuuh(POPS[Math.min(attempt, POPS.length - 1)]);
  await talk;

  attempt++;

  yesBtn.style.scale = String(Math.min(1.34, 1 + attempt * .07));

  /* leave it up long enough to actually read — roughly 13 characters a second */
  await wait(clamp(2200 + line.length * 78, 4000, 11000));
  speech.classList.add('off');
  await wait(300);

  if (attempt < MAX_NO) {
    noBtn = makeNo();
    await wait(500);
  }

  peng.classList.add('leave');
  setTimeout(() => {
    peng.classList.remove('leave');
    peng.classList.add('off');
  }, 1300);

  busy = false;
}

noBtn.addEventListener('click', onNo);


const finale     = $('#finale');
const finaleText = $('#finale-text');
const replayBtn  = $('#replay');
let ambience = [];

function writeFinale() {
  finaleText.innerHTML = '';
  let i = 0;
  const words = FINALE.split(' ');
  words.forEach((word, wi) => {
    const w = document.createElement('span');
    w.className = 'w';
    for (const ch of word) {
      const s = document.createElement('span');
      s.className = 'ch';
      s.style.setProperty('--i', i++);
      s.textContent = ch;
      w.appendChild(s);
    }
    finaleText.appendChild(w);
    if (wi < words.length - 1) {
      const gap = document.createElement('span');
      gap.className = 'ch sp';
      gap.style.setProperty('--i', i++);
      finaleText.appendChild(gap);
    }
  });
}

function stopAmbience() { ambience.forEach(clearInterval); ambience = []; }

function celebrate(origin) {
  const cx = origin ? origin.x : innerWidth / 2;
  const cy = origin ? origin.y : innerHeight * .6;

  Snd.chime();
  blink(160, false);
  document.body.classList.add('joy', 'shake');
  setTimeout(() => document.body.classList.remove('shake'), 600);

  heartBurst(cx, cy, 150);
  sparkles(cx, cy, 40);

  confetti(cx, cy, 130, Math.PI * 2, -Math.PI / 2, 15);
  setTimeout(() => {
    confetti(0, innerHeight, 110, Math.PI / 3, -Math.PI / 3.4, 22);
    confetti(innerWidth, innerHeight, 110, Math.PI / 3, -Math.PI + Math.PI / 3.4, 22);
    Snd.sparkle();
  }, 260);
  setTimeout(() => confetti(innerWidth / 2, -20, 120, Math.PI, Math.PI / 2, 6), 700);

  setTimeout(() => popPictures(20, 150), 850);
  setTimeout(() => popPictures(16, 240), 3600);

  finale.classList.remove('on');
  void finale.offsetWidth;
  finale.classList.remove('off');
  finale.classList.add('on');
  document.body.classList.add('done');
  writeFinale();
  setTimeout(() => Snd.music(true), 900);

  let shots = 0;
  ambience.push(setInterval(() => {
    firework(rand(innerWidth * .12, innerWidth * .88), rand(innerHeight * .1, innerHeight * .5));
    if (++shots > 9) { /* keep going, just calmer */ }
  }, 1100));
  ambience.push(setInterval(() => heartRain(irand(2, 5)), 700));
  ambience.push(setInterval(() => popPictures(1, 0), 1700));

  setTimeout(() => {
    stopAmbience();
    ambience.push(setInterval(() => heartRain(irand(1, 3)), 1400));
    ambience.push(setInterval(() => popPictures(1, 0), 3200));
    ambience.push(setInterval(() => firework(rand(innerWidth * .15, innerWidth * .85), rand(innerHeight * .12, innerHeight * .45)), 4200));
  }, 12000);
}

function onYes() {
  if (settled || busy) return;
  settled = true;
  speech.classList.add('off');
  peng.classList.add('leave');

  const r = yesBtn.getBoundingClientRect();
  celebrate({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
}

yesBtn.addEventListener('click', onYes);

replayBtn.addEventListener('click', () => {
  stopAmbience();
  Snd.music(false);
  celebrate(null);
});

function resize() { fitCanvas(bg); fitCanvas(fx); seedSky(); }
addEventListener('resize', resize, { passive: true });
resize();
requestAnimationFrame(sky);

requestAnimationFrame(() => document.body.classList.remove('preload'));

document.addEventListener('visibilitychange', () => {
  if (!Snd.ctx) return;
  if (document.hidden) Snd.ctx.suspend();
  else Snd.ctx.resume();
});

})();
