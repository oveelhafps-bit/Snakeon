(() => {
'use strict';
/* desenho da cobra: o mesmo do jogo */
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]]; // cima, direita, baixo, esquerda
function hexRgb(h) { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
function mixRgb(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
const rgbStr = (c, a) => a === undefined ? `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})` : `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const PATH = { x: new Float32Array(512), y: new Float32Array(512), a: new Float32Array(512), n: 0 };
const TMP = [0, 0];
function pathPoint(P, arc, out) {
  const n = P.n, A = P.a;
  if (arc <= A[0]) { out[0] = P.x[0]; out[1] = P.y[0]; return out; }
  if (arc >= A[n - 1]) { out[0] = P.x[n - 1]; out[1] = P.y[n - 1]; return out; }
  let lo = 0, hi = n - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (A[m] <= arc) lo = m; else hi = m; }
  const seg = A[hi] - A[lo], k = seg > 0 ? (arc - A[lo]) / seg : 0;
  out[0] = P.x[lo] + (P.x[hi] - P.x[lo]) * k; out[1] = P.y[lo] + (P.y[hi] - P.y[lo]) * k;
  return out;
}
function skinColor(sk, t, arc, T) {
  if (sk.rainbow) return `hsl(${(((arc * 26 - T * 0.12) % 360) + 360) % 360} 88% 62%)`;
  const cs = sk.rgb;
  if (cs.length === 1) return sk.body[0];
  const p = clamp(t, 0, 1) * (cs.length - 1), i = Math.min(cs.length - 2, Math.floor(p));
  return rgbStr(mixRgb(cs[i], cs[i + 1], p - i));
}
function subPath(c, P, a0, a1, X, Y) {
  pathPoint(P, a0, TMP); c.moveTo(X(TMP[0]), Y(TMP[1]));
  for (let i = 0; i < P.n; i++) if (P.a[i] > a0 && P.a[i] < a1) c.lineTo(X(P.x[i]), Y(P.y[i]));
  pathPoint(P, a1, TMP); c.lineTo(X(TMP[0]), Y(TMP[1]));
}
function drawSnakeAt(c, g, s, sk, P, lay, ox, oy, T, opt, main) {
  const n = P.n, cell = lay.cell, w = cell * 0.74, ow = cell * 0.13, A = P.a, total = A[n - 1];
  const X = v => lay.bx + (v + ox + 0.5) * cell, Y = v => lay.by + (v + oy + 0.5) * cell;
  const ga = c.globalAlpha, dead = !!opt.dead, from = opt.from || 0;
  const len = opt.len || Math.max(s.body.length - 1, 1), full = opt.full || total; // len: medida das cores; full: corpo inteiro, quando só um pedaço está sendo desenhado
  if (main && !from) { s.hx = X(P.x[0]); s.hy = Y(P.y[0]); }
  if (sk.square) {
    const sz = cell * 0.86;
    for (let k = s.body.length - 1; k >= 0; k--) {
      if (k < from) break;
      if (k > total + 1) continue;
      pathPoint(P, Math.min(k, total), TMP);
      const x = X(TMP[0]), y = Y(TMP[1]);
      c.fillStyle = 'rgba(0,0,0,.16)'; c.fillRect(x - sz / 2 + cell * 0.05, y - sz / 2 + cell * 0.1, sz, sz);
      c.fillStyle = k === 0 ? '#1d3010' : (k % 2 ? '#30491a' : '#3b5c21'); c.fillRect(x - sz / 2, y - sz / 2, sz, sz);
      c.fillStyle = 'rgba(255,255,255,.1)'; c.fillRect(x - sz / 2, y - sz / 2, sz, sz * 0.22);
      if (opt.white) { c.globalAlpha = ga * opt.white; c.fillStyle = '#fff'; c.fillRect(x - sz / 2, y - sz / 2, sz, sz); c.globalAlpha = ga; }
    }
    if (!from) {
      const hx = X(P.x[0]), hy = Y(P.y[0]), d = DIRS[s.dir], px = -d[1], py = d[0], e = cell * 0.16 * (1 + 0.4 * (s.scare || 0));
      for (const side of [-1, 1]) { const ex = hx + d[0] * cell * 0.15 + px * side * cell * 0.2, ey = hy + d[1] * cell * 0.15 + py * side * cell * 0.2; c.fillStyle = dead ? '#c33' : '#e8ffd0'; c.fillRect(ex - e / 2, ey - e / 2, e, e); }
    }
    return;
  }
  // o rabo afina nas últimas casas
  const tl = opt.cut ? 1e-6 : Math.min(1.5, Math.max(0.35, (total - from) * 0.4)), t0 = total - tl; // cut: o corpo continua do outro lado da borda, então não afina
  const tf = a => a <= t0 ? 1 : 1 - 0.55 * Math.min(1, (a - t0) / tl);
  const PC = 8;
  const corner = i => { if (i <= 0 || i >= n - 1) return false; const ax = P.x[i] - P.x[i - 1], ay = P.y[i] - P.y[i - 1], bx = P.x[i + 1] - P.x[i], by = P.y[i + 1] - P.y[i]; return Math.abs(ax * by - ay * bx) > 1e-4; };
  // rabo: um contorno só, afinando liso (em pedaços retos ele serrilhava nas curvas)
  const tubo = (meia, a0, a1, N) => {
    const E = 0.16, back = [];
    c.beginPath();
    for (let i = 0; i <= N; i++) {
      const a = a0 + (a1 - a0) * i / N;
      pathPoint(P, Math.max(from, a - E), TMP); const ax = TMP[0], ay = TMP[1];
      pathPoint(P, Math.min(total, a + E), TMP);
      let nx = TMP[0] - ax, ny = TMP[1] - ay; const m = Math.hypot(nx, ny) || 1; nx /= m; ny /= m;
      pathPoint(P, a, TMP);
      const x = X(TMP[0]), y = Y(TMP[1]), h = meia(a);
      if (i) c.lineTo(x - ny * h, y + nx * h); else c.moveTo(x - ny * h, y + nx * h);
      back.push(x + ny * h, y - nx * h);
    }
    for (let i = back.length - 2; i >= 0; i -= 2) c.lineTo(back[i], back[i + 1]);
    c.closePath(); c.fill();
  };
  const tail = (width, a0, a1, N) => tubo(a => width / 2 * tf(a), a0, a1, N);
  // corpo com pontas retas e rabo afinando; nas passadas opacas, curvas e ponta do rabo ganham um círculo
  const body = (width, color, dx, dy, translucent) => {
    c.strokeStyle = color; c.lineCap = 'butt';
    if (dx || dy) { c.save(); c.translate(dx, dy); }
    if (t0 > from + 0.001) { c.lineWidth = width; c.beginPath(); subPath(c, P, from, t0, X, Y); c.stroke(); }
    c.fillStyle = color;
    if (total - Math.max(from, t0) > 0.001) tail(width, Math.max(from, t0 - (translucent ? 0 : 0.03)), total, 12);
    if (!translucent) {
      for (let i = 1; i < n; i++) {
        if (A[i] <= t0 || !(i === n - 1 || corner(i))) continue;
        c.beginPath(); c.arc(X(P.x[i]), Y(P.y[i]), width / 2 * tf(A[i]), 0, 6.283); c.fill();
      }
    }
    if (dx || dy) c.restore();
    c.lineCap = 'round';
  };
  const lumpCol = a => sk.body.length === 1 && !sk.rainbow ? sk.body[0] : skinColor(sk, a / len, a, T);
  // comida descendo: o corpo estufa de leve, sem degrau (cobra gorda mede o corpo em casas maiores)
  const lk = opt.k || 1, gole = []; let gt = null;
  if (s.lumps) for (const lp of s.lumps) { const a = lp.a / lk; if (a < from + 0.1 || a > total - 0.1) continue; gole.push([a, 0.23 * (lp.k || 1) * Math.min(1, a / 1.2)]); }
  const lf = a => { let v = 0; for (const [p, f] of gole) { const d = (a - p) / 0.62; if (d > -2.3 && d < 2.3) v += f * Math.exp(-d * d); } return 1 + Math.min(0.3, v); };
  if (gole.length) { gole.sort((p, q) => p[0] - q[0]); gt = []; for (const [p] of gole) { const a0 = Math.max(from + 0.02, p - 1.35), a1 = Math.min(total, p + 1.35), u = gt[gt.length - 1]; if (u && a0 < u[1]) u[1] = a1; else gt.push([a0, a1]); } }
  c.lineJoin = 'round'; c.lineCap = 'round';
  c.globalAlpha = ga * 0.17; body(w + ow, '#000', cell * 0.05, cell * 0.14, true); c.globalAlpha = ga;
  if (sk.glow) { c.globalAlpha = ga * (0.22 + 0.08 * Math.sin(T / 300)); body(w * 1.75, sk.glow, 0, 0, true); c.globalAlpha = ga; }
  body(w + ow, sk.out);
  if (gt) { c.fillStyle = sk.out; for (const [a0, a1] of gt) tubo(a => (w * lf(a) + ow) / 2 * tf(a), a0, a1, Math.ceil((a1 - a0) * 6)); }
  if (sk.body.length === 1 && !sk.rainbow) body(w, sk.body[0]);
  else {
    body(w * 0.98, skinColor(sk, 0.5, total * 0.5, T));
    c.lineWidth = w; c.lineCap = 'butt';
    for (let i = n - 2; i >= 0; i--) {
      const a0 = A[i], a1 = Math.min(A[i + 1], t0);
      if (a1 - a0 < 0.001) continue;
      const k1 = A[i + 1] - A[i] > 0 ? (a1 - A[i]) / (A[i + 1] - A[i]) : 0;
      const x0 = X(P.x[i]), y0 = Y(P.y[i]), x1 = X(P.x[i] + (P.x[i + 1] - P.x[i]) * k1), y1 = Y(P.y[i] + (P.y[i + 1] - P.y[i]) * k1);
      const gr = c.createLinearGradient(x0, y0, x1, y1);
      gr.addColorStop(0, skinColor(sk, a0 / len, a0, T)); gr.addColorStop(1, skinColor(sk, a1 / len, a1, T));
      c.strokeStyle = gr; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
    }
    for (let i = 0; i < PC; i++) {
      const a0 = Math.max(from, t0 + tl * i / PC), a1 = t0 + tl * (i + 1) / PC, mid = (a0 + a1) / 2;
      if (a1 - a0 < 0.001) continue;
      c.fillStyle = skinColor(sk, mid / len, mid, T); tail(w, Math.max(from, a0 - 0.03), a1, 2);
    }
    c.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      if (!(i === 0 || i === n - 1 || corner(i))) continue;
      c.fillStyle = skinColor(sk, A[i] / len, A[i], T); c.beginPath(); c.arc(X(P.x[i]), Y(P.y[i]), w / 2 * tf(A[i]), 0, 6.283); c.fill();
    }
  }
  if (gt) for (const [a0, a1] of gt) {
    const uma = sk.body.length === 1 && !sk.rainbow, passo = uma ? a1 - a0 : 0.3; // cobra de várias cores: pedacinhos, cada um com a sua cor
    for (let a = a0; a < a1 - 0.01; a += passo) { const e = Math.min(a1, a + passo); c.fillStyle = lumpCol((a + e) / 2); tubo(q => w * lf(q) / 2 * tf(q), a, Math.min(a1, e + (uma ? 0 : 0.03)), uma ? Math.ceil((a1 - a0) * 6) : 3); }
  }
  if (sk.stripes) {
    const st = sk.stripes; c.lineCap = 'butt';
    for (let base = Math.floor(0.5 / st.p) * st.p; base < total; base += st.p) {
      for (const [b0, b1, col] of st.b) {
        const a0 = Math.max(0.55, from, base + b0), a1 = Math.min(total, base + b1);
        if (a1 <= a0) continue;
        c.lineWidth = w * 0.97 * tf((a0 + a1) / 2) * (gt ? lf((a0 + a1) / 2) : 1); c.strokeStyle = col; c.beginPath(); subPath(c, P, a0, a1, X, Y); c.stroke();
      }
    }
    c.lineCap = 'round';
  }
  if (sk.stars) {
    for (let k = 1; k < s.body.length; k++) {
      const a = k + 0.3;
      if (a > total) break;
      if (a < from) continue;
      pathPoint(P, a, TMP);
      const h = (k * 7919) % 13 / 13 - 0.5, h2 = (k * 104729) % 11 / 11 - 0.5, f = tf(a);
      c.globalAlpha = ga * (0.35 + 0.65 * Math.abs(Math.sin(T / 420 + k * 1.7)));
      c.fillStyle = '#fff'; c.beginPath(); c.arc(X(TMP[0]) + h * w * 0.5 * f, Y(TMP[1]) + h2 * w * 0.5 * f, cell * (0.04 + (k % 3) * 0.015) * f, 0, 6.283); c.fill();
    }
    c.globalAlpha = ga;
  }
  body(w * 0.5, 'rgba(0,0,0,.13)', w * 0.11, w * 0.15, true);
  body(w * 0.26, 'rgba(255,255,255,.3)', -w * 0.13, -w * 0.17, true);
  if (sk.shine) {
    const ctr = ((T * 0.012) % (full + 6)) - 3;
    if (ctr + 0.6 > from && ctr - 0.6 < total) { c.strokeStyle = 'rgba(255,255,240,.6)'; c.lineWidth = w * 0.5 * tf(ctr); c.beginPath(); subPath(c, P, Math.max(from, ctr - 0.6), Math.min(total, ctr + 0.6), X, Y); c.stroke(); }
  }
  if (opt.white) { c.globalAlpha = ga * opt.white; body(w + ow, '#fff', 0, 0, true); c.globalAlpha = ga; }
  if (!from) drawHead(c, s, sk, X(P.x[0]), Y(P.y[0]), cell, T, dead);
}
function drawHead(c, s, sk, hx, hy, cell, T, dead) {
  const r = cell * 0.46 * (1 + 0.2 * (s.pulse || 0)), sc = dead ? 0 : (s.scare || 0);
  const hc = sk.head || (sk.rainbow ? skinColor(sk, 0, 0, T) : sk.body[0]);
  c.save(); c.translate(hx, hy); c.rotate(s.ang || 0);
  if (!dead && s.tongue > 0) {
    const k = Math.sin((s.tongue / 280) * Math.PI);
    c.strokeStyle = '#e8304a'; c.lineWidth = Math.max(1.5, cell * 0.07); c.lineCap = 'round';
    c.beginPath(); c.moveTo(r * 0.8, 0); c.lineTo(r * (0.9 + 0.8 * k), 0); c.lineTo(r * (1.12 + 0.9 * k), -r * 0.2 * k);
    c.moveTo(r * (0.9 + 0.8 * k), 0); c.lineTo(r * (1.12 + 0.9 * k), r * 0.2 * k); c.stroke();
  }
  c.fillStyle = 'rgba(0,0,0,.17)'; c.beginPath(); c.ellipse(r * 0.08 + cell * 0.05, cell * 0.14, r * 1.08 + cell * 0.065, r * 0.98 + cell * 0.065, 0, 0, 6.283); c.fill();
  c.fillStyle = sk.out; c.beginPath(); c.ellipse(r * 0.08, 0, r * 1.08 + cell * 0.065, r * 0.98 + cell * 0.065, 0, 0, 6.283); c.fill();
  c.fillStyle = hc; c.beginPath(); c.ellipse(r * 0.08, 0, r * 1.08, r * 0.98, 0, 0, 6.283); c.fill();
  c.fillStyle = 'rgba(255,255,255,.28)'; c.beginPath(); c.ellipse(-r * 0.1, -r * 0.46, r * 0.55, r * 0.24, 0, 0, 6.283); c.fill();
  c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.arc(r * 0.88, -r * 0.2, r * 0.06, 0, 6.283); c.arc(r * 0.88, r * 0.2, r * 0.06, 0, 6.283); c.fill();
  const blink = s.blinkOn > 0 && sc < 0.5, lx = s.lookX || 0, ly = s.lookY || 0;
  for (const side of [-1, 1]) {
    const ex = r * 0.28, ey = side * r * 0.47, er = r * 0.36 * (1 + 0.18 * sc);
    c.fillStyle = '#fff'; c.beginPath(); c.arc(ex, ey, er, 0, 6.283); c.fill();
    c.strokeStyle = sk.out; c.lineWidth = Math.max(1, cell * 0.04); c.stroke();
    if (dead) {
      c.strokeStyle = '#222'; c.lineWidth = er * 0.3; c.lineCap = 'round';
      c.beginPath(); c.moveTo(ex - er * 0.5, ey - er * 0.5); c.lineTo(ex + er * 0.5, ey + er * 0.5); c.moveTo(ex + er * 0.5, ey - er * 0.5); c.lineTo(ex - er * 0.5, ey + er * 0.5); c.stroke();
    } else if (blink) {
      c.fillStyle = hc; c.beginPath(); c.arc(ex, ey, er * 1.06, 0, 6.283); c.fill();
      c.strokeStyle = '#1a1a1a'; c.lineWidth = er * 0.26; c.lineCap = 'round'; c.beginPath(); c.moveTo(ex - er * 0.65, ey); c.lineTo(ex + er * 0.65, ey); c.stroke();
    } else {
      const px = ex + (sc > 0.5 ? 0.6 : lx) * er * 0.38, py = ey + (sc > 0.5 ? 0 : ly) * er * 0.38, pr = er * (0.56 - 0.24 * sc);
      c.fillStyle = '#1b1b1b'; c.beginPath(); c.arc(px, py, pr, 0, 6.283); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(px - pr * 0.32, py - pr * 0.36, pr * 0.32, 0, 6.283); c.fill();
    }
  }
  if (sc > 0.45) {
    c.globalAlpha *= Math.min(1, (sc - 0.45) * 2);
    const dx = -r * 0.25, dy = -r * 1.12;
    c.fillStyle = '#8fd3ff'; c.beginPath(); c.moveTo(dx, dy - r * 0.32); c.quadraticCurveTo(dx + r * 0.22, dy, dx, dy + r * 0.12); c.quadraticCurveTo(dx - r * 0.22, dy, dx, dy - r * 0.32); c.fill();
  }
  c.restore();
}
function buildFreePath(s) {
  const P = PATH, pts = s.pts, need = pts.length / 2 + 3;
  if (P.x.length < need) { P.x = new Float32Array(need * 2); P.y = new Float32Array(need * 2); P.a = new Float32Array(need * 2); }
  let n = 0, acc = 0, px = s.x, py = s.y, cut = false, kept = true;
  P.x[0] = s.x - 0.5; P.y[0] = s.y - 0.5; P.a[0] = 0; n = 1;
  for (let i = 0, j = 0; i < pts.length; i += 2, j++) {
    const x = pts[i], y = pts[i + 1], d = Math.hypot(x - px, y - py);
    if (acc + d >= s.len) { const k = d > 0 ? (s.len - acc) / d : 0; P.x[n] = px + (x - px) * k - 0.5; P.y[n] = py + (y - py) * k - 0.5; P.a[n] = s.len; n++; cut = true; break; }
    acc += d; px = x; py = y; kept = true;
    if (kept) { P.x[n] = x - 0.5; P.y[n] = y - 0.5; P.a[n] = acc; n++; }
  }
  if (!cut && !kept) { P.x[n] = px - 0.5; P.y[n] = py - 0.5; P.a[n] = acc; n++; }
  if (s.ox || s.oy) for (let i = 0; i < n; i++) { P.x[i] += s.ox; P.y[i] += s.oy; } // online: correção de posição entrando aos poucos
  P.n = n;
  return P;
}
const SKINS = [
  { id: 'jardim', name: 'Jardim', body: ['#86e86e', '#38a94c'], out: '#1c6a2c' },
  { id: 'oceano', name: 'Oceano', body: ['#6fdcff', '#1f6fd1'], out: '#123f80' },
  { id: 'fogo', name: 'Fogo', body: ['#ffe36b', '#ff8a1f', '#e0373a'], out: '#7f1a1a', ember: true },
  { id: 'coral', name: 'Coral', body: ['#ef3b36'], out: '#4f0d0b', stripes: { p: 2, b: [[0.75, 0.95, '#1a1414'], [0.95, 1.45, '#ffd23f'], [1.45, 1.65, '#1a1414']] } },
  { id: 'abelha', name: 'Abelha', body: ['#ffd93b', '#f5b400'], out: '#3a2a00', stripes: { p: 1.2, b: [[0.5, 0.85, '#1f1a10']] } },
  { id: 'tigre', name: 'Tigre', body: ['#ffb14a', '#f27a1a'], out: '#5e2c00', stripes: { p: 1.3, b: [[0.55, 0.85, '#2b1600']] } },
  { id: 'zebra', name: 'Zebra', body: ['#ffffff', '#e9e9ef'], out: '#1b1b22', stripes: { p: 1.1, b: [[0.45, 0.8, '#1b1b22']] } },
  { id: 'algodao', name: 'Algodão-doce', body: ['#ffb6e3', '#c7b3ff', '#9fd0ff'], out: '#7a4f9e' },
  { id: 'melancia', name: 'Melancia', body: ['#3fbf5a', '#1f8a3c'], out: '#0f4d22', head: '#ff5068', stripes: { p: 1.5, b: [[0.5, 0.75, '#0f5f2a']] } },
  { id: 'brasil', name: 'Brasil', body: ['#22b04f', '#138a3b'], out: '#0a4f22', head: '#ffdf1b', stripes: { p: 1.8, b: [[0.6, 1.3, '#ffdf1b'], [0.82, 1.08, '#2457d6']] } },
  { id: 'chiclete', name: 'Chiclete', body: ['#ff8fd0', '#ff5fb0'], out: '#a0206a', shine: true },
  { id: 'camuflada', name: 'Camuflada', body: ['#7a8f4a', '#4f6330'], out: '#2a3618', stripes: { p: 2.6, b: [[0.3, 0.9, '#3b4a22'], [1.4, 1.8, '#a3b070']] } },
  { id: 'neon', name: 'Neon', body: ['#4ff7ff', '#2bd3ff'], out: '#ff2bd6', glow: '#3cf5ff' },
  { id: 'lava', name: 'Lava', body: ['#3a1a12', '#1a0c08'], out: '#ff6a1f', glow: '#ff5a1f', ember: true, stripes: { p: 1.9, b: [[0.7, 1.0, '#ff8a1f'], [1.0, 1.15, '#ffd34d']] } },
  { id: 'gelo', name: 'Gelo', body: ['#f2fbff', '#aee4ff', '#6cc6f5'], out: '#2a78b8', shine: true, glow: '#cdefff' },
  { id: 'neonrosa', name: 'Neon rosa', body: ['#ff7af0', '#ff3bd0'], out: '#3cf5ff', glow: '#ff5ae6' },
  { id: 'arco', name: 'Arco-íris', body: ['#ff5d5d'], out: '#3b2a58', rainbow: true },
  { id: 'meianoite', name: 'Meia-noite', body: ['#1d2a5c', '#0b1130'], out: '#05081a', stars: true, glow: '#5f7dff' },
  { id: 'retro', name: 'Retrô 8-bit', body: ['#30491a'], out: '#16240a', square: true },
  { id: 'cobre', name: 'Cobre', body: ['#ffc7a1', '#d9783f', '#8a3f1a'], out: '#4a1f0a', shine: true },
  { id: 'ouro', name: 'Ouro', body: ['#fff0a6', '#f2c232', '#b8860b'], out: '#664600', shine: true },
  { id: 'esmeralda', name: 'Esmeralda', body: ['#b6ffd9', '#2fd28a', '#0a7a4d'], out: '#044a2e', shine: true, glow: '#5fffb8' },
  { id: 'sombra', name: 'Sombra', body: ['#3b3b4a', '#15151d'], out: '#000000', head: '#8f5bff', glow: '#8f5bff' },
  { id: 'galaxia', name: 'Galáxia', body: ['#7a4be0', '#2a1466'], out: '#0f0730', stars: true, glow: '#8f6bff' },
  { id: 'veterana', name: 'Veterana', body: ['#d9d2c2', '#8f8672'], out: '#3d382c', head: '#f2c232', stripes: { p: 2.4, b: [[1.0, 1.35, '#f2c232']] } },
  { id: 'gulosa', name: 'Gulosa', body: ['#ff6b6b', '#c81e3a'], out: '#5a0a1a', head: '#7ed957', shine: true },
  { id: 'gigante', name: 'Gigante', body: ['#b9a2ff', '#5a3fd1', '#241066'], out: '#12083a', glow: '#9b7bff' },
  { id: 'cacadora', name: 'Caçadora', body: ['#2b2b2b', '#111111'], out: '#e0373a', head: '#e0373a', stripes: { p: 1.6, b: [[0.6, 0.85, '#e0373a']] } },
  { id: 'pirata', name: 'Pirata', body: ['#f5e6c8', '#c9a15a'], out: '#3a2410', head: '#2b2b33', stripes: { p: 1.4, b: [[0.5, 0.8, '#b3122b']] } },
  { id: 'eletrica', name: 'Elétrica', body: ['#fff75e', '#ffc300'], out: '#1f3cff', glow: '#fff75e', stripes: { p: 2.0, b: [[0.9, 1.1, '#1f3cff']] } },
  { id: 'amiga', name: 'Amiga', body: ['#7ef0d0', '#35b7c9', '#3a6fe0'], out: '#173a7a', shine: true },
  { id: 'lenda', name: 'Lenda', body: ['#ffffff', '#ffe36b', '#ff8a1f', '#e0373a', '#7a4be0'], out: '#1a0f3a', shine: true, stars: true, glow: '#ffd34d' },
  { id: 'chefao', name: 'Chefão', body: ['#3a1620', '#12080c'], out: '#ffc93c', head: '#b3122b', glow: '#ff3b4f', stripes: { p: 2.2, b: [[0.8, 1.3, '#ffc93c']] } },
  { id: 'campea', name: 'Campeã', body: ['#ffffff', '#cfe9ff', '#7fc4ff'], out: '#1c5fa8', shine: true, glow: '#bfe6ff' }
];
for (const s of SKINS) s.rgb = s.body.map(hexRgb);

/* ---------- página: medidas do mapa ---------- */
const $ = (s, e) => (e || document).querySelector(s), $$ = (s, e) => [...(e || document).querySelectorAll(s)];
const CALMO = matchMedia('(prefers-reduced-motion: reduce)').matches, RATO = matchMedia('(hover: hover) and (pointer: fine)').matches;
const mapa = $('#mapa'), casa = $('#casa'), pomar = $('#frutas'), cv = $('#cobra'), c = cv.getContext('2d'), tam = $('#tam');
const VOLTA = 6.2, GIRO = 5.2, SOBRA = 320; // casas por segundo, radianos por segundo, folga do desenho acima e abaixo da tela
let tocada = false; for (const n of ['wheel', 'touchstart', 'pointerdown', 'keydown']) addEventListener(n, () => { tocada = true; }, { once: true, passive: true });
let Q = 64, CEL = 45, VW = 0, VH = 0, DPR = 1, anc = 0, caixa = null, jogando = false;
let semente = 7; const sorte = () => { semente = semente * 16807 % 2147483647; return semente / 2147483647; };
const rolou = () => window.scrollY;

function medir() {
  VW = mapa.clientWidth; VH = innerHeight; Q = casa.getBoundingClientRect().width; CEL = Q * (VW < 768 ? 0.78 : 0.7);
  // cada trecho do mapa fecha num número inteiro de casas, para os degraus encaixarem no chão de cima
  for (const t of $$('.trecho')) t.style.minHeight = (Math.ceil($('.miolo', t).getBoundingClientRect().height / Q - 0.02) * Q).toFixed(2) + 'px';
  DPR = Math.min(2, devicePixelRatio || 1); const h = VH + 2 * SOBRA; if (VW * h * DPR * DPR > 9e6) DPR = Math.max(1, Math.sqrt(9e6 / (VW * h)));
  cv.width = Math.round(VW * DPR); cv.height = Math.round(h * DPR); cv.style.width = VW + 'px'; cv.style.height = h + 'px'; caixa = null; ancora(true);
}
function ancora(ja) { // o desenho anda junto com a página; só muda de lugar quando a tela chega perto da borda dele
  const y = Math.max(0, rolou() - SOBRA);
  if (!ja && Math.abs(y - anc) < SOBRA * 0.75) return;
  anc = y; cv.style.top = anc + 'px'; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); caixa = null; if (C.pts.length) desenhar(performance.now());
}

/* ---------- frutas nas casas livres ---------- */
const FRUTAS = []; let LIVRES = [];
function ocupado() {
  const y = rolou(); return $$('h1,h2,h3,p,ul,ol,.bt,.janela,.legenda,.ficha,.foto,.peles,details,.adeus img', mapa).concat($$('.barra > *')).filter(e => !e.parentElement.closest('details:not([open])')).map(e => { const r = e.getBoundingClientRect(), f = Q * 0.12, top = e.closest('.barra') ? r.top : r.top + y; return r.width ? [r.left - f, top - f, r.right + f, top + r.height + f] : null; }).filter(Boolean);
}
function livres(t, cheio) {
  const r = t.getBoundingClientRect(), y0 = r.top + rolou(), L = Math.round(r.height / Q), K = Math.ceil(VW / Q / 2), out = [];
  for (let j = 0; j < L; j++) for (let k = -K; k < K; k++) {
    const x = VW / 2 + (k + 0.5) * Q, y = y0 + (j + 0.5) * Q, h = Q * 0.5;
    if (x < Q * 0.4 || x > VW - Q * 0.4 || cheio.some(b => x + h > b[0] && x - h < b[2] && y + h > b[1] && y - h < b[3])) continue;
    out.push([x, y]);
  }
  return out;
}
function semear() {
  pomar.textContent = ''; FRUTAS.length = 0; LIVRES = []; semente = 7; const cheio = ocupado();
  for (const t of $$('.trecho')) {
    const v = livres(t, cheio), h = t.getBoundingClientRect().height; LIVRES.push(...v); const quer = Math.round(h / VH * (VW < 768 ? 4 : 7));
    for (let i = v.length - 1; i > 0; i--) { const j = Math.floor(sorte() * (i + 1)); [v[i], v[j]] = [v[j], v[i]]; }
    let n = 0; for (const [x, y] of v) { if (n >= quer) break; if (FRUTAS.some(f => Math.hypot(f.x - x, f.y - y) < Q * 2.4)) continue; planta(x, y, t); n++; }
    // enfeites do chão, como no jogo: matinho e flores no jardim, conchas na areia e no mar, vaga-lumes à noite
    const tipos = t.matches('.jardim') ? [0, 0, 1, 2] : t.matches('.noite') ? [5] : [3, 4]; let e = Math.round(h * VW / Q / Q * 0.045);
    for (const [x, y] of v) { if (e <= 0) break; if (FRUTAS.some(f => f.x === x && f.y === y)) continue; const b = document.createElement('b'); b.style.cssText = `left:${(x + (sorte() - 0.5) * Q * 0.5).toFixed(1)}px;top:${(y + (sorte() - 0.5) * Q * 0.5).toFixed(1)}px;--e:${tipos[Math.floor(sorte() * tipos.length)]}`; pomar.append(b); e--; }
  }
}
function planta(x, y, t) {
  const el = document.createElement('i'), v = Math.floor(sorte() * 5); el.style.cssText = `left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;--v:${v}`; pomar.append(el);
  FRUTAS.push({ x, y, t, el });
}
function come(f) {
  FRUTAS.splice(FRUTAS.indexOf(f), 1); f.el.classList.add('foi'); setTimeout(() => f.el.remove(), 260);
  C.L = Math.min(40, C.L + 1); C.n++; C.lumps.push({ a: 0.5 }); C.pulse = 1; tam.textContent = 'Tam. ' + C.n; tam.classList.remove('pula'); void tam.offsetWidth; tam.classList.add('pula');
  setTimeout(() => { // outra nasce mais tarde, longe da cobra
    if (jogando) return; const v = livres(f.t, ocupado()).filter(p => !FRUTAS.some(o => Math.hypot(o.x - p[0], o.y - p[1]) < Q * 2.4) && Math.hypot(p[0] - C.x, p[1] - C.y) > Q * 4); if (v.length) { const p = v[Math.floor(Math.random() * v.length)]; planta(p[0], p[1], f.t); }
  }, 14000);
}

/* ---------- a cobra ---------- */
const C = { x: 0, y: 0, ang: 0, v: 0, L: 8, n: 8, pts: [], alvo: null, fila: 0, parada: false, turbo: 0, lumps: [], pulse: 0, pisca: 0, lingua: 0, lx: 0, ly: 0, luz: 0, dorme: false, sk: SKINS.find(s => s.id === 'fogo') };
let rato = null, rodando = false, ult = 0, relogio = 0;
const DES = { body: { length: 8 }, dir: 1, lumps: [], pts: [], ang: 0 };
function trilha(x, y, ang, onda) { // corpo inteiro para trás da cabeça, com uma ondinha
  C.x = x; C.y = y; C.ang = ang; C.pts = []; const p = CEL * 0.2, N = Math.ceil(C.L / 0.2) + 4; let px = x, py = y;
  for (let i = 0; i < N; i++) { C.pts.push(px, py); const a = ang + (onda || 0) * Math.sin(i / 9); px -= Math.cos(a) * p; py -= Math.sin(a) * p; }
}
function volta(d) { return ((d + Math.PI * 3) % (Math.PI * 2)) - Math.PI; }
function naTela(folga) { const y = rolou(); return C.y > y - folga && C.y < y + VH + folga && C.x > -folga && C.x < VW + folga; }
function escolhe() { // próxima fruta que está à vista, de preferência à frente
  const y = rolou(); let b = null, bc = 1e9;
  for (const f of FRUTAS) { if (f.y < y + 90 || f.y > y + VH - 30) continue; const dx = f.x - C.x, dy = f.y - C.y, d = Math.hypot(dx, dy), k = d * (1.7 - 0.7 * Math.cos(Math.atan2(dy, dx) - C.ang)); if (k < bc) { bc = k; b = f; } }
  return b;
}
function passeia() { // sem fruta à vista: vai até uma casa livre da tela, longe das bordas
  const y = rolou(), l = LIVRES.filter(p => p[1] > y + 100 && p[1] < y + VH - 50 && p[0] > Q * 1.2 && p[0] < VW - Q * 1.2); if (!l.length) return null; const p = l[Math.floor(Math.random() * l.length)]; return { x: p[0], y: p[1] };
}
function mira() { return C.alvo || (RATO && rato ? { x: rato.x, y: rato.y + rolou() } : null); }
function reaparece(al) { const e = al.x < VW / 2, y = rolou(); trilha(e ? -CEL * 1.5 : VW + CEL * 1.5, Math.max(y + 100, Math.min(y + VH - 60, al.y + CEL * 1.5)), e ? 0 : Math.PI, 0.5); C.parada = false; }
function larga() { // terminou este alvo: segue para a próxima fruta ou para; perto da borda, volta para dentro da tela
  C.alvo = --C.fila > 0 ? escolhe() : null; const e = C.x < VW / 2;
  if (!C.alvo && (e ? C.x < Q * 1.7 : C.x > VW - Q * 1.7) && Math.cos(C.ang) * (e ? 1 : -1) < 0.3) C.alvo = { x: e ? Q * 2.4 : VW - Q * 2.4, y: C.y + CEL * (Math.sin(C.ang) < 0 ? -1.6 : 1.6) };
}
function passo(dt) {
  const al = mira(); let quer = 0;
  if (al) {
    const dx = al.x - C.x, dy = al.y - C.y, d = Math.hypot(dx, dy), da = volta(Math.atan2(dy, dx) - C.ang), solto = !C.alvo;
    if (solto && C.parada && d > CEL * 2.7) C.parada = false;
    if (solto && !C.parada && d < CEL * 1.35) C.parada = true;
    if (!(solto && C.parada)) {
      C.ang += clamp(da, -GIRO * dt, GIRO * dt);
      const perto = d / (CEL * 2.4), reto = Math.cos(da);
      quer = CEL * VOLTA * (C.turbo > 0 ? 1.75 : 1 + 0.8 * clamp((d / CEL - 7) / 8, 0, 1)) * (reto > 0.6 ? 1 : clamp(perto, 0.35, 1));
      if (!solto && !al.t && d < CEL * 0.6) larga(); // chegou no ponto tocado
    }
  }
  C.v += (quer - C.v) * Math.min(1, dt * (quer > C.v ? 7 : 4.5)); if (!quer && C.v < 3) C.v = 0;
  let d = C.v * dt; const p = CEL * 0.2;
  while (d > 0.01) { const a = Math.min(d, p); C.x += Math.cos(C.ang) * a; C.y += Math.sin(C.ang) * a; d -= a; if (Math.hypot(C.x - C.pts[0], C.y - C.pts[1]) >= p) C.pts.unshift(C.x, C.y); }
  const m = (Math.ceil(C.L / 0.2) + 6) * 2; if (C.pts.length > m) C.pts.length = m;
  for (const f of FRUTAS) if (Math.abs(f.x - C.x) < Q && Math.hypot(f.x - C.x, f.y - C.y) < CEL * 0.85) { come(f); if (C.alvo) larga(); break; }
  C.turbo -= dt; C.pisca -= dt; C.lingua -= dt; C.luz = Math.max(0, C.luz - dt * 2.4); C.pulse = Math.max(0, C.pulse - dt * 5);
  if (C.lumps.length) { for (const l of C.lumps) l.a += dt * 11; C.lumps = C.lumps.filter(l => l.a < C.L); }
  let lx = 0, ly = 0; const olha = al || escolhe(); if (olha) { const a = Math.atan2(olha.y - C.y, olha.x - C.x) - C.ang; lx = Math.cos(a); ly = Math.sin(a); }
  const k = Math.min(1, dt * 9), qx = C.lx, qy = C.ly; C.lx += (lx - C.lx) * k; C.ly += (ly - C.ly) * k;
  C.mexe = Math.abs(qx - C.lx) + Math.abs(qy - C.ly) > 0.002;
}
function desenhar(T) {
  const cell = CEL * (1 + Math.min(0.55, Math.max(0, C.L - 8) / 58)), n = C.pts.length, P = DES.pts; P.length = n;
  c.setTransform(DPR, 0, 0, DPR, 0, 0); if (caixa) c.clearRect(caixa[0], caixa[1], caixa[2], caixa[3]);
  let x0 = C.x, x1 = C.x, y0 = C.y, y1 = C.y;
  for (let i = 0; i < n; i += 2) { const x = C.pts[i], y = C.pts[i + 1]; if (x < x0) x0 = x; else if (x > x1) x1 = x; if (y < y0) y0 = y; else if (y > y1) y1 = y; P[i] = x / cell; P[i + 1] = (y - anc) / cell; }
  const m = cell * 1.5; caixa = [x0 - m, y0 - anc - m, x1 - x0 + 2 * m, y1 - y0 + 2 * m];
  if (caixa[1] > VH + 2 * SOBRA || caixa[1] + caixa[3] < 0) return;
  Object.assign(DES, { x: C.x / cell, y: (C.y - anc) / cell, ang: C.ang, len: C.L * CEL / cell, lumps: C.lumps, pulse: C.pulse, tongue: C.lingua > 0 ? C.lingua * 1000 : 0, blinkOn: C.dorme || C.pisca > 0 ? 1 : 0, lookX: C.lx, lookY: C.ly, dir: ((Math.round(C.ang / 1.5708) + 1) % 4 + 4) % 4 });
  DES.body.length = Math.max(3, Math.round(DES.len));
  drawSnakeAt(c, null, DES, C.sk, buildFreePath(DES), { bx: 0, by: 0, cell }, 0, 0, T, C.luz > 0 ? { white: C.luz } : {}, false);
}
function quadro(t) {
  if (!rodando) return; const dt = Math.min(0.05, Math.max(0, (t - ult) / 1000)); ult = t; passo(dt); desenhar(t);
  if (C.v === 0 && !(C.alvo) && !C.mexe && C.pisca <= 0 && C.lingua <= 0 && C.luz <= 0 && !C.lumps.length) { rodando = false; descansa(); return; }
  requestAnimationFrame(quadro);
}
function acorda() { if (jogando || CALMO || !C.pts.length) return; C.dorme = false; clearTimeout(relogio); if (!rodando) { rodando = true; ult = performance.now(); requestAnimationFrame(quadro); } }
let sono = 0;
function descansa() { // parada: pisca e mostra a língua umas vezes, depois dorme e para de gastar bateria
  clearTimeout(relogio); if (++sono > 4) { C.dorme = true; desenhar(performance.now()); return; }
  relogio = setTimeout(() => { if (document.hidden || !naTela(0)) return; if (Math.random() < 0.55) C.pisca = 0.13; else C.lingua = 0.28; rodando = true; ult = performance.now(); requestAnimationFrame(quadro); }, 1600 + Math.random() * 2200);
}
function mexeu() { sono = 0; acorda(); }

function entra() {
  const cel = VW < 768, l = $('h1').getBoundingClientRect(), b = $('.botoes').getBoundingClientRect(), y = rolou();
  if (cel && y < 60) planta(l.left + l.width * 0.2, l.top + y + l.height * 0.8, $('#topo')); // no celular, uma fruta no vão do letreiro
  if (CALMO) { if (cel) trilha(CEL * 2.1, l.top + y + l.height * 0.8, 0, 0.3); else trilha(VW - CEL * 5.4, b.top + y + CEL * 0.4, Math.PI, 0.35); C.lx = 1; desenhar(0); return; }
  const f = cel && y < 60 ? FRUTAS[FRUTAS.length - 1] : FRUTAS.filter(f => f.y < y + VH - 40 && f.y > y + 90).sort((a, b) => b.x - a.x)[0] || passeia(); if (!f) return;
  if (cel) trilha(-CEL * 1.5, f.y, 0, 0.3); else trilha(VW + CEL * 1.5, f.y + CEL * 2.2, Math.PI, 0.5);
  C.fila = cel ? 1 : 2; C.alvo = f; mexeu();
}
if (RATO) {
  addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; rato = { x: e.clientX, y: e.clientY }; if (C.alvo) { C.alvo = null; C.fila = 0; } mexeu(); }, { passive: true });
  document.documentElement.addEventListener('mouseleave', () => { rato = null; });
}
mapa.addEventListener('pointerdown', e => { if (RATO && e.pointerType === 'mouse' && !e.target.closest('a,button,summary,iframe')) { C.turbo = 0.7; mexeu(); } });
let toque = null;
mapa.addEventListener('pointerdown', e => { toque = e.pointerType === 'mouse' ? null : { x: e.clientX, y: e.clientY }; }, { passive: true });
mapa.addEventListener('pointerup', e => { // no celular, a cobra vai até onde a pessoa tocou
  if (!toque || Math.hypot(e.clientX - toque.x, e.clientY - toque.y) > 12 || e.target.closest('a,button,summary,iframe')) return;
  const p = { x: e.clientX, y: e.clientY + rolou() }, f = FRUTAS.find(f => Math.hypot(f.x - p.x, f.y - p.y) < Q * 1.1); if (!naTela(VH * 0.4)) reaparece(p); C.alvo = f || p; C.fila = 1; mexeu();
}, { passive: true });
let fim = 0;
addEventListener('scroll', () => {
  if (jogando) return; ancora(); clearTimeout(fim);
  fim = setTimeout(() => {
    if (CALMO || jogando) return;
    if (RATO && rato) { if (!naTela(VH * 0.45)) reaparece(mira()); mexeu(); return; }
    const fora = !naTela(0), f = escolhe() || (fora ? passeia() : null); if (!f) return; if (!naTela(VH * 0.3)) reaparece(f); C.alvo = f; C.fila = fora ? 2 : 1; mexeu();
  }, 170);
}, { passive: true });

/* ---------- janela do jogo: vídeo de uma partida e o jogo de verdade ---------- */
const janela = $('#janela'), tela = $('#tela'), pausa = $('#b-pausa'), GRANDE = matchMedia('(min-width: 900px)');
let video = null, pausado = false, visivel = false;
function toca() {
  if (jogando || pausado || !visivel) { if (video) video.pause(); return; }
  if (!video) {
    const cel = matchMedia('(max-width: 767px)').matches ? 'jogo-celular' : 'jogo'; video = document.createElement('video');
    Object.assign(video, { muted: true, loop: true, playsInline: true, preload: 'auto', tabIndex: -1 }); video.setAttribute('playsinline', ''); video.setAttribute('muted', ''); video.setAttribute('aria-hidden', 'true');
    for (const [e, t] of [['webm', 'video/webm; codecs="av01.0.05M.08"'], ['mp4', 'video/mp4']]) { const s = document.createElement('source'); s.src = 'site/' + cel + '.' + e; s.type = t; video.append(s); }
    // troca seca, sem transição: o vídeo começa no mesmo quadro da foto
    const mostra = () => { video.classList.add('on'); pausa.hidden = false; }; if (video.requestVideoFrameCallback) video.requestVideoFrameCallback(mostra); else video.addEventListener('playing', mostra);
    tela.insertBefore(video, $('#b-aqui'));
  }
  const p = video.play(); if (p) p.catch(() => { });
}
if (!CALMO && !(navigator.connection && navigator.connection.saveData) && 'IntersectionObserver' in window) new IntersectionObserver(l => { visivel = l[l.length - 1].isIntersecting; toca(); }, { threshold: 0.15 }).observe(tela);
pausa.onclick = () => { pausado = !pausado; pausa.textContent = pausado ? 'Continuar o vídeo' : 'Pausar o vídeo'; toca(); };
$('#b-aqui').addEventListener('click', e => {
  if (!RATO || !GRANDE.matches || e.ctrlKey || e.metaKey || e.shiftKey) return; // no celular o link abre o jogo em tela cheia
  e.preventDefault(); jogando = true; rodando = false; clearTimeout(relogio); toca(); janela.classList.add('jogando'); document.body.classList.add('jogando');
  const f = document.createElement('iframe'); f.src = 'jogar/?modo=livre'; f.title = 'Snake.ON'; f.allow = 'fullscreen; autoplay; clipboard-write; web-share; screen-wake-lock; gamepad'; f.addEventListener('load', () => f.focus()); tela.append(f); f.focus();
  janela.scrollIntoView({ block: 'start', behavior: CALMO ? 'auto' : 'smooth' });
});
$('#b-fecha').onclick = () => { const f = $('iframe', tela); if (f) f.remove(); jogando = false; janela.classList.remove('jogando'); document.body.classList.remove('jogando'); toca(); ancora(true); mexeu(); $('#b-aqui').focus({ preventScroll: true }); };

/* ---------- modos ---------- */
const nomes = $$('#nomes a'), ficha = $('#ficha');
function modo(a) {
  for (const n of nomes) n.setAttribute('aria-pressed', n === a); const id = a.dataset.m;
  $('#f-img').src = 'site/modo-' + id + '.webp'; $('#f-txt').textContent = a.dataset.d; const b = $('#f-bt'); b.href = a.getAttribute('href'); b.lastChild.textContent = id === 'online' ? 'Criar uma sala' : 'Jogar ' + a.textContent;
  const r = $('#f-img').getBoundingClientRect(); if (r.top < innerHeight && r.bottom > innerHeight) ficha.scrollIntoView({ block: 'nearest', behavior: CALMO ? 'auto' : 'smooth' }); // em tela baixa, mostra a figura
}
for (const a of nomes) {
  a.setAttribute('role', 'button'); a.setAttribute('aria-pressed', 'false');
  a.addEventListener('click', e => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); modo(a); });
  a.addEventListener('keydown', e => { if (e.key === ' ') { e.preventDefault(); modo(a); } });
  a.addEventListener('pointerenter', () => { new Image().src = 'site/modo-' + a.dataset.m + '.webp'; }, { once: true });
}
modo(nomes[0]);

/* ---------- skins ---------- */
const peles = $('#peles');
function retrato(el, sk, i, T) {
  const w = el.clientWidth, h = el.clientHeight, d = Math.min(2, devicePixelRatio || 1); if (!w) return;
  if (el.width !== Math.round(w * d)) { el.width = Math.round(w * d); el.height = Math.round(h * d); }
  const x = el.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, w, h);
  const N = 40, v = i * 7 % 4, ph = i * 1.9 + T / 380, amp = [1.05, 0.85, 1.2, 0.95][v], cyc = [1.25, 1, 1.45, 1.1][v], tilt = [-0.1, 0.14, 0, -0.16][v], vira = i % 3 === 1, p = []; let a0 = 0, px = 0, py = 0;
  for (let j = 0; j < N; j++) { let a = tilt + amp * Math.sin(ph - j / N * cyc * 6.283); if (vira) a = Math.PI - a; if (!j) a0 = a; p.push(px, py); px -= Math.cos(a) * 0.2; py -= Math.sin(a) * 0.2; }
  let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (let j = 0; j < p.length; j += 2) { x0 = Math.min(x0, p[j]); x1 = Math.max(x1, p[j]); y0 = Math.min(y0, p[j + 1]); y1 = Math.max(y1, p[j + 1]); }
  const cell = Math.min(w / 7.5, h / 3.5), ox = w / 2 / cell - (x0 + x1) / 2, oy = h / 2 / cell - (y0 + y1) / 2; for (let j = 0; j < p.length; j += 2) { p[j] += ox; p[j + 1] += oy; }
  const s = { x: p[0], y: p[1], pts: p, len: N * 0.2, ang: a0, body: { length: Math.round(N * 0.2) }, dir: vira ? 3 : 1, lumps: [], lookX: 0.8, lookY: 0 };
  drawSnakeAt(x, null, s, sk, buildFreePath(s), { bx: 0, by: 0, cell }, 0, 0, T || 900 + i * 260, {}, false);
}
SKINS.forEach((sk, i) => {
  const b = document.createElement('button'), el = document.createElement('canvas'), s = document.createElement('span'); b.className = 'pele'; b.type = 'button'; s.textContent = sk.name; b.append(el, s); b.setAttribute('aria-pressed', sk === C.sk); peles.append(b); sk.el = el; sk.b = b;
  let ate = 0, on = false, t0 = 0; const roda = t => { if (t > ate) { on = false; return; } if (!t0) t0 = t; retrato(el, sk, i, t - t0 + 1); requestAnimationFrame(roda); }, nada = ms => { if (CALMO) return; ate = Math.max(ate, performance.now() + ms); if (!on) { on = true; requestAnimationFrame(roda); } };
  if (RATO) { b.addEventListener('pointerenter', () => nada(6e4)); b.addEventListener('pointerleave', () => { ate = 0; }); }
  b.onclick = () => { for (const o of SKINS) o.b.setAttribute('aria-pressed', o === sk); C.sk = sk; C.luz = 1; nada(1300); if (CALMO) { C.luz = 0; desenhar(0); } else { if (!naTela(0) && !RATO) { const r = b.getBoundingClientRect(), al = { x: r.left + r.width / 2, y: r.top + r.height + Q * 0.4 + rolou() }; reaparece(al); C.alvo = al; } mexeu(); } };
});
$('#b-todas').onclick = e => { peles.classList.add('todas'); e.currentTarget.remove(); pinta(); medir(); semear(); };
function pinta() { SKINS.forEach((sk, i) => retrato(sk.el, sk, i, 0)); }

/* ---------- baixar: o aparelho da pessoa vem primeiro ---------- */
const ua = navigator.userAgent, SO = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) ? 'ios' : /Android/.test(ua) ? 'android' : /Windows/.test(ua) ? 'win' : 'outros';
{
  const l = $('#aparelhos'), d = $(`[data-so="${SO}"]`, l); if (d !== l.firstElementChild) { l.prepend(d); for (const o of l.children) o.open = o === d; }
  if (SO === 'ios' || SO === 'android') { const b = $('#b-baixar'); b.lastChild.textContent = SO === 'ios' && !/iPhone|iPod/.test(ua) ? 'Instalar no iPad' : SO === 'android' && !/Mobile/.test(ua) ? 'Instalar no tablet' : 'Instalar no celular'; }
  if (SO === 'outros') $('#b-baixar').lastChild.textContent = 'Instalar no computador';
  $('#b-win').addEventListener('click', () => { if (SO === 'win') setTimeout(() => $('#passos-win').scrollIntoView({ block: 'center', behavior: CALMO ? 'auto' : 'smooth' }), 400); });
}
let convite = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); convite = e; for (const b of $$('.b-instala')) b.hidden = false; });
addEventListener('appinstalled', () => { for (const b of $$('.b-instala')) b.hidden = true; });
for (const b of $$('.b-instala')) b.onclick = async () => { if (!convite) return; convite.prompt(); await convite.userChoice.catch(() => { }); convite = null; for (const o of $$('.b-instala')) o.hidden = true; };

/* ---------- começo ---------- */
function comeca() {
  let alvo = null; try { alvo = location.hash.length > 1 && document.getElementById(location.hash.slice(1)); } catch (e) { }
  medir(); if (alvo && !tocada) alvo.scrollIntoView({ behavior: 'instant' }); // chegou por um link para uma parte da página: acerta a posição depois das medidas
  ancora(true); semear(); pinta(); entra(); let larg = VW, alt = document.documentElement.scrollHeight, t = 0;
  const refaz = () => { clearTimeout(t); t = setTimeout(() => { const l = mapa.clientWidth, a = document.documentElement.scrollHeight; if (Math.abs(l - larg) < 2 && Math.abs(a - alt) < 2) return; larg = l; medir(); semear(); pinta(); alt = document.documentElement.scrollHeight; if (!naTela(VH)) { const f = escolhe(); if (f) reaparece(f); } mexeu(); if (CALMO) desenhar(0); }, 160); };
  addEventListener('resize', refaz); for (const d of $$('details')) d.addEventListener('toggle', refaz);
}
const letras = document.fonts && document.fonts.ready ? Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1800))]) : Promise.resolve();
letras.then(() => requestAnimationFrame(comeca));
if ('serviceWorker' in navigator) addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => { }); });
})();
