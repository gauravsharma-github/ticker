// Celebration effects: confetti bursts and a short achievement chime (WebAudio, no files).

let canvas = null;
let ctx = null;
let parts = [];
let raf = 0;

function ensureCanvas() {
  if (canvas) return;
  canvas = document.getElementById('confetti');
  ctx = canvas.getContext('2d');
  const fit = () => {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = innerWidth * dpr;
    canvas.height = innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  fit();
  addEventListener('resize', fit);
}

function tick() {
  ctx.clearRect(0, 0, innerWidth, innerHeight);
  parts = parts.filter((p) => p.life > 0 && p.y < innerHeight + 40);
  for (const p of parts) {
    p.vy += 0.32;
    p.vx *= 0.985;
    p.x += p.vx;
    p.y += p.vy;
    p.rot += p.vr;
    p.life -= 1;
    ctx.save();
    ctx.globalAlpha = Math.min(1, p.life / 30);
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.fillStyle = p.color;
    if (p.round) { ctx.beginPath(); ctx.arc(0, 0, p.w / 2, 0, Math.PI * 2); ctx.fill(); } else ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
    ctx.restore();
  }
  raf = parts.length ? requestAnimationFrame(tick) : 0;
  if (!parts.length) ctx.clearRect(0, 0, innerWidth, innerHeight);
}

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Burst of confetti from a point (defaults to screen center). */
export function confetti(x = innerWidth / 2, y = innerHeight / 2, colors = ['#FFDB0D', '#FA4D56', '#00A878', '#4AB3D4', '#B45CF0', '#FFFFFF'], count = 70) {
  if (reduced()) return;
  ensureCanvas();
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 4 + Math.random() * 8;
    parts.push({
      x, y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - 6,
      w: 6 + Math.random() * 6,
      h: 4 + Math.random() * 6,
      rot: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.4,
      color: colors[i % colors.length],
      round: Math.random() < 0.25,
      life: 70 + Math.random() * 40,
    });
  }
  if (!raf) raf = requestAnimationFrame(tick);
}

/** Confetti raining from the top edge (perfect day, achievements). */
export function confettiRain(colors) {
  if (reduced()) return;
  for (let i = 0; i < 5; i++) setTimeout(() => confetti(Math.random() * innerWidth, -10, colors, 26), i * 120);
}

let audio = null;
export function chime() {
  try {
    audio ||= new (window.AudioContext || window.webkitAudioContext)();
    const now = audio.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      const o = audio.createOscillator();
      const g = audio.createGain();
      o.type = 'triangle';
      o.frequency.value = f;
      g.gain.setValueAtTime(0, now + i * 0.09);
      g.gain.linearRampToValueAtTime(0.18, now + i * 0.09 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.09 + 0.6);
      o.connect(g).connect(audio.destination);
      o.start(now + i * 0.09);
      o.stop(now + i * 0.09 + 0.65);
    });
  } catch { /* audio not available */ }
}

export function vibrate(ms = 12) {
  try { navigator.vibrate && navigator.vibrate(ms); } catch { /* ignore */ }
}
