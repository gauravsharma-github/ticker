// Generated sample media for the demo journal: SVG "photos" and a short synthesized
// guitar voice note (WAV). Real media will come from uploads once the backend exists.

const svg = (body) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" width="600" height="600">${body}</svg>`,
);

export const PHOTOS = {
  sunset: svg(`
    <defs>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7d7aa3"/><stop offset=".45" stop-color="#e79f86"/><stop offset=".62" stop-color="#f6c391"/></linearGradient>
      <linearGradient id="wat" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9a98c"/><stop offset=".5" stop-color="#7f7f9e"/><stop offset="1" stop-color="#3e5a6b"/></linearGradient>
      <radialGradient id="sun" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff8e0"/><stop offset=".35" stop-color="#ffe2a8"/><stop offset="1" stop-color="#ffe2a8" stop-opacity="0"/></radialGradient>
    </defs>
    <rect width="600" height="600" fill="url(#sky)"/>
    <circle cx="300" cy="190" r="90" fill="url(#sun)"/><circle cx="300" cy="190" r="16" fill="#fffaf0"/>
    <path d="M0 330 Q40 300 70 318 Q90 290 120 310 Q150 280 185 312 Q215 296 240 315 Q270 300 300 320 Q330 290 365 312 Q400 296 430 316 Q470 285 505 314 Q545 296 600 318 V360 H0Z" fill="#1d2a24"/>
    <rect y="350" width="600" height="250" fill="url(#wat)"/>
    <path d="M0 352 C120 372 220 346 330 372 C430 394 520 360 600 380 V600 H0Z" fill="#2f5a3b" opacity=".9"/>
    <path d="M70 420 C180 400 300 430 420 410 C480 400 540 420 600 412 V470 C500 480 380 455 260 478 C170 494 90 470 0 486 V440Z" fill="#c99a8a" opacity=".85"/>
    <rect x="292" y="420" width="16" height="44" rx="6" fill="#fff3d6" opacity=".9"/>
    <path d="M0 520 C150 500 260 540 400 520 C480 508 540 530 600 520 V600 H0Z" fill="#284c33"/>`),
  mountain: svg(`
    <defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#86b7e0"/><stop offset="1" stop-color="#dfeaf2"/></linearGradient></defs>
    <rect width="600" height="600" fill="url(#s)"/>
    <circle cx="470" cy="120" r="38" fill="#fff6d8"/>
    <path d="M0 360 L120 210 L200 290 L300 150 L410 300 L480 230 L600 340 V600 H0Z" fill="#7d8ea3"/>
    <path d="M300 150 L340 205 L318 200 L300 220 L282 198 L262 205Z" fill="#fff"/>
    <path d="M0 420 L90 330 L180 400 L290 300 L400 410 L500 340 L600 400 V600 H0Z" fill="#4f6b5a"/>
    <path d="M0 500 C120 450 240 520 360 470 C460 430 540 480 600 460 V600 H0Z" fill="#2e4a38"/>
    <path d="M60 600 L84 520 L108 600Z M140 600 L160 540 L180 600Z M480 600 L506 512 L532 600Z" fill="#1d3326"/>`),
  meadow: svg(`
    <defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a7d3f0"/><stop offset="1" stop-color="#f3f7e9"/></linearGradient></defs>
    <rect width="600" height="600" fill="url(#s)"/>
    <ellipse cx="160" cy="120" rx="80" ry="22" fill="#fff" opacity=".8"/><ellipse cx="420" cy="90" rx="60" ry="16" fill="#fff" opacity=".7"/>
    <path d="M0 300 C150 260 300 320 450 280 C520 262 570 270 600 278 V600 H0Z" fill="#8fbf5a"/>
    <path d="M0 380 C160 340 320 400 600 350 V600 H0Z" fill="#5f9e3f"/>
    ${Array.from({ length: 70 }, (_, i) => {
      const x = (i * 97) % 600; const y = 390 + ((i * 53) % 200); const c = ['#f06292', '#ffd54f', '#fff', '#e57373'][i % 4];
      return `<circle cx="${x}" cy="${y}" r="${5 + (i % 4)}" fill="${c}"/>`;
    }).join('')}`),
  night: svg(`
    <defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b1026"/><stop offset=".7" stop-color="#2b2f5c"/><stop offset="1" stop-color="#e48a6a"/></linearGradient></defs>
    <rect width="600" height="600" fill="url(#s)"/>
    ${Array.from({ length: 60 }, (_, i) => `<circle cx="${(i * 131) % 600}" cy="${(i * 71) % 330}" r="${i % 5 === 0 ? 2.2 : 1.2}" fill="#fff" opacity="${0.4 + (i % 3) * 0.2}"/>`).join('')}
    <circle cx="430" cy="130" r="34" fill="#f5f0dc"/><circle cx="446" cy="120" r="30" fill="#141a3a"/>
    <path d="M0 470 L80 420 L140 450 L230 380 L330 450 L420 400 L520 460 L600 430 V600 H0Z" fill="#111426"/>`),
  coffee: svg(`
    <rect width="600" height="600" fill="#c8a27c"/>
    <rect y="380" width="600" height="220" fill="#8a5a3b"/>
    <ellipse cx="300" cy="360" rx="190" ry="60" fill="#f2efe9"/>
    <path d="M160 250 H440 L420 380 Q300 420 180 380Z" fill="#fbfaf7"/>
    <ellipse cx="300" cy="250" rx="140" ry="34" fill="#6b3f22"/>
    <path d="M270 246 q30 -20 60 0 q-30 16 -60 0Z" fill="#e9d2b4"/>
    <path d="M440 280 q60 0 50 50 q-8 40 -62 40" fill="none" stroke="#fbfaf7" stroke-width="18"/>`),
};

// ---- Synthesized voice note (Karplus–Strong plucked chord), returned as a WAV data URL ----
export function guitarVoiceNote(seconds = 3.2, rate = 8000) {
  const n = Math.floor(seconds * rate);
  const out = new Float32Array(n);
  const notes = [82.41, 123.47, 164.81, 207.65, 246.94, 329.63]; // E major
  notes.forEach((f, i) => {
    const offset = Math.floor(i * 0.045 * rate);
    const len = Math.max(2, Math.round(rate / f));
    const buf = Array.from({ length: len }, () => Math.random() * 2 - 1);
    let p = 0;
    for (let t = offset; t < n; t++) {
      const v = buf[p];
      const nx = (p + 1) % len;
      buf[p] = 0.996 * 0.5 * (v + buf[nx]);
      out[t] += v * 0.22;
      p = nx;
    }
  });
  const bytes = new Uint8Array(44 + n);
  const dv = new DataView(bytes.buffer);
  const w = (o, s) => [...s].forEach((c, i) => dv.setUint8(o + i, c.charCodeAt(0)));
  w(0, 'RIFF'); dv.setUint32(4, 36 + n, true); w(8, 'WAVE'); w(12, 'fmt ');
  dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 1, true);
  dv.setUint32(24, rate, true); dv.setUint32(28, rate, true); dv.setUint16(32, 1, true); dv.setUint16(34, 8, true);
  w(36, 'data'); dv.setUint32(40, n, true);
  for (let i = 0; i < n; i++) bytes[44 + i] = Math.max(0, Math.min(255, Math.round(128 + out[i] * 127)));
  let bin = '';
  for (let i = 0; i < bytes.length; i += 8192) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 8192));
  return { src: `data:audio/wav;base64,${btoa(bin)}`, duration: seconds };
}
