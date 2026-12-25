// joga sozinho cada modo e fotografa: node cenas.js <modo> <tema> <skin> <semente> <largura> <altura> <dpr> <saida> <aquece> <fotos> [passo]
const { chromium } = require('/opt/npm-tools/node_modules/playwright'), fs = require('fs');
const [MODO, TEMA, SKIN, SEED, W, H, DPR, SAI, AQ, N, PASSO] = process.argv.slice(2).map((v, i) => i > 2 && i !== 7 ? +v : v);
const fonte = fs.readFileSync('/home/claude/site/out/site/fredoka.woff2');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const c = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: DPR, isMobile: true, hasTouch: true, locale: 'pt-BR' }), p = await c.newPage(); p.on('pageerror', e => console.log('erro', e.message));
  await c.route(/fonts\.googleapis\.com/, r => r.fulfill({ contentType: 'text/css', body: "@font-face{font-family:Fredoka;src:url(https://fonts.gstatic.com/f.woff2) format('woff2');font-weight:300 700;font-stretch:75% 125%;font-display:block}" }));
  await c.route(/fonts\.gstatic\.com/, r => r.fulfill({ contentType: 'font/woff2', headers: { 'access-control-allow-origin': '*' }, body: fonte }));
  await p.addInitScript(seed => {
    let a = seed >>> 0; Math.random = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    let now = 1000, id = 1; const q = new Map(); performance.now = () => now;
    window.requestAnimationFrame = f => { q.set(id, f); return id++; }; window.cancelAnimationFrame = i => q.delete(i);
    window.__step = ms => { now += ms; const l = [...q.values()]; q.clear(); for (const f of l) f(now); };
    const f = () => { }; window.SnakeApp = { pronto: f, tela: f, jogando: f, loja: f, margens: () => '0,0,0,0', versao: () => '1.0.0' };
  }, SEED);
  await p.goto('file:///home/claude/cobra/dist/test.html'); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(500);
  await p.addStyleTag({ content: '#toasts{display:none!important}' });
  const info = await p.evaluate(([MODO, TEMA, SKIN, AQ, ZACC]) => {
    const T = __T, S = T.S(); S.theme = TEMA; if (!S.owned.includes(SKIN)) S.owned.push(SKIN); S.skin = SKIN; S.set.sfx = S.set.music = false; S.coins = 640; S.stats.fug = 2; S.best[MODO] = 4210; S.speed = 1; S.tut = true;
    for (let i = 0; i < 4; i++) __step(33);
    T.startGame(MODO); const g = T.G(); g.state = 'play'; if (g.intro !== undefined) g.intro = 1; document.querySelector('#hint').classList.remove('on'); const s = g.snakes[0];
    if (g.duel) { g.snakes[0].len = 12; g.snakes[1].len = 11; } if (g.free && !g.duel) { s.len = Math.max(s.len, MODO === 'royale' ? 14 : 17); g.maxLen = s.len; } if (MODO === 'livre') { g.score = 1260; g.kills = 2; }
    const A = v => Math.abs(((v + Math.PI * 3) % (Math.PI * 2)) - Math.PI), dedo = {}, alvo = [null, null], tT = [0, 0];
    const toque = (id, t, x, y) => document.querySelector(id).dispatchEvent(new PointerEvent(t, { pointerId: id === '#stick' ? 7 : 8, pointerType: 'touch', isPrimary: id === '#stick', clientX: x, clientY: y, bubbles: true, cancelable: true }));
    const arrasta = (id, ang) => { const r = document.querySelector(id).getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, q = T.stickGeom().r; if (!dedo[id]) { toque(id, 'pointerdown', cx, cy); dedo[id] = [cx, cy]; } toque(id, 'pointermove', dedo[id][0] + Math.cos(ang) * q * 0.62, dedo[id][1] + Math.sin(ang) * q * 0.62); };
    const pensa = (g, s, k) => {
      const mx = innerWidth / 2 / T.L.cell, my = innerHeight / 2 / T.L.cell, bx = g.fit ? 1.5 : Math.min(mx, 6), by = g.fit ? 1.5 : Math.min(my, 6);
      if (g.time > tT[k]) { tT[k] = g.time + 90; let bd = 1e9; alvo[k] = null;
        for (const f of g.foods) { const dx = f.x - s.x, dy = f.y - s.y, d = Math.hypot(dx, dy); if (d > 18 || f.x < bx || f.x > g.cols - bx || f.y < by || f.y > g.rows - by || (k && f === alvo[0])) continue; const turn = A(Math.atan2(dy, dx) - s.ang); if (d < 3.2 && turn > 0.9) continue; if (d < 6 && turn > 2) continue; const c = d * (1.7 - Math.cos(Math.atan2(dy, dx) - s.ang) * 0.7) - (f.rest ? 14 : 0) - (f.t === 'gem' ? 4 : 0) - (f.t === 'chest' ? 40 : 0); if (c < bd) { bd = c; alvo[k] = f; } } }
      const tg = alvo[k]; let want = tg ? Math.atan2(tg.y - s.y, tg.x - s.x) : s.ang; if (g.royale && g.z) { const zx = (g.z[0] + g.z[2]) / 2, zy = (g.z[1] + g.z[3]) / 2; if (Math.hypot(zx - s.x, zy - s.y) > 9) want = Math.atan2(zy - s.y, zx - s.x); }
      let best = s.ang, bs = -1e9;
      for (const off of [0, -0.25, 0.25, -0.5, 0.5, -0.9, 0.9, -1.4, 1.4, -2, 2, 2.8]) { const a = s.ang + off, ex = s.x + Math.cos(a) * 4, ey = s.y + Math.sin(a) * 4, out = Math.max(0, bx - ex, ex - g.cols + bx) + Math.max(0, by - ey, ey - g.rows + by), sc = -T.fDanger(g, s, a) * 22 - A(a - want) - Math.abs(off) * 0.08 - Math.min(3, out) * 0.6; if (sc > bs) { bs = sc; best = a; } }
      return best;
    };
    window.__pilot = () => {
      const g = T.G(), s = g.snakes[0]; if (!s.alive || g.state !== 'play') return g.state;
      if (!g.free) { const d = T.aiDir(g, s); if (d >= 0) T.inputDir(d, 0); return 'play'; }
      const a = pensa(g, s, 0); if (T.stickOn()) arrasta('#stick', a); else s.tgt = a;
      if (g.duel) { const b = pensa(g, g.snakes[1], 1); arrasta('#stick2', b); g.snakes[1].tgt = b; }
      return 'play';
    };
    window.__perto = () => { const g = T.G(), s = g.snakes[0]; if (!g.free) return 0; const mx = innerWidth / 2 / T.L.cell, my = innerHeight / 2 / T.L.cell; let n = 0; for (const o of g.snakes) if (o !== s && o.alive) { let v = false; for (let i = 0; i < o.pts.length; i += 6) if (Math.abs(o.pts[i] - s.x) < mx * 0.9 && Math.abs(o.pts[i + 1] - s.y) < my * 0.8) { v = true; break; } if (v) n++; } return n; };
    let r = 'play'; for (let i = 0; i < AQ && r === 'play'; i++) { r = __pilot(); __step(33.333); if (g.royale && ZACC) g.zt0 = (g.zt0 || 0) - ZACC; } // ZACC: adianta o relógio da zona, para a borda aparecer na foto
    if (MODO === 'tesouro' && r === 'play') { // o baú aparece perto, para a foto mostrar do que o modo trata
      const f = g.foods.find(f => f.t === 'chest'); if (f) for (const [d, da] of [[6, -0.5], [6, 0.5], [5, -0.9], [5, 0.9], [6, 0]]) { const x = s.x + Math.cos(s.ang + da) * d, y = s.y + Math.sin(s.ang + da) * d; if (x < 3 || y < 3 || x > g.cols - 3 || y > g.rows - 3 || Math.abs(x - s.x) > 4.2 || g.rocks.some(k => Math.hypot(k[0] - x, k[1] - y) < k[2] + 1.5) || g.lakes.some(k => Math.hypot(k[0] - x, k[1] - y) < k[2] + 0.5)) continue; f.x = x; f.y = y; break; }
    }
    return { r, len: Math.round(s.len || 0), perto: __perto(), t: Math.round(g.time / 1000) };
  }, [MODO, TEMA, SKIN, AQ, +process.env.ZACC || 0]);
  console.log(MODO, SEED, JSON.stringify(info)); await p.waitForTimeout(900); // o menu termina de sumir
  for (let i = 0; i < N; i++) {
    const r = await p.evaluate(k => { let r = 'play'; for (let i = 0; i < k && r === 'play'; i++) { r = __pilot(); __step(33.333); } const g = __T.G(); return [r, __perto(), g ? Math.round(g.snakes[0].len || 0) : 0, g ? Math.round(g.score) : 0]; }, PASSO || 20);
    if (r[0] !== 'play') { console.log('  parou:', r[0]); break; }
    await p.screenshot({ path: `${SAI}_${SEED}_${i}.png` }); console.log('  foto', i, JSON.stringify(r));
  }
  await b.close();
})();
