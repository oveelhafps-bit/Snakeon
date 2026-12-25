// partida online com quatro aparelhos (rede imitada), fotografada no celular de quem criou a sala: node online4.js <semente> <saida> <largura> <altura> <dpr> <tema> <fotos>
const { chromium } = require('/opt/npm-tools/node_modules/playwright'), fs = require('fs');
const src = fs.readFileSync('/home/claude/cobra/test/net.js', 'utf8'), MOCK = eval('(' + src.slice(src.indexOf('() => {'), src.indexOf('\n};') + 2) + ')');
const [SEED, SAI, W, H, DPR, TEMA, N] = process.argv.slice(2).map((v, i) => [1, 5].includes(i) ? v : +v), fonte = fs.readFileSync('/home/claude/site/out/site/fredoka.woff2');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] });
  const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: DPR, hasTouch: true, isMobile: true, locale: 'pt-BR' });
  await ctx.route(/fonts\.googleapis\.com/, r => r.fulfill({ contentType: 'text/css', body: "@font-face{font-family:Fredoka;src:url(https://fonts.gstatic.com/f.woff2) format('woff2');font-weight:300 700;font-stretch:75% 125%;font-display:block}" }));
  await ctx.route(/fonts\.gstatic\.com/, r => r.fulfill({ contentType: 'font/woff2', headers: { 'access-control-allow-origin': '*' }, body: fonte }));
  await ctx.addInitScript(MOCK);
  await ctx.addInitScript(() => { window.requestAnimationFrame = f => setTimeout(() => f(performance.now()), 16); window.cancelAnimationFrame = i => clearTimeout(i); });
  const mk = async (nome, skin, w, h) => { const p = await ctx.newPage(); p.on('pageerror', e => console.log('erro', nome, e.message)); await p.setViewportSize({ width: w, height: h }); await p.goto('file:///home/claude/cobra/dist/test.html'); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(400); await p.addStyleTag({ content: '#toasts,#hint{display:none!important}' });
    await p.evaluate(([nome, skin, TEMA]) => { const S = __T.S(); S.nick = nome; if (!S.owned.includes(skin)) S.owned.push(skin); S.skin = skin; S.speed = 1; S.theme = TEMA; S.tut = true; S.set.sfx = S.set.music = false; __T.startGame('online'); }, [nome, skin, TEMA]); await p.waitForTimeout(250); return p; };
  const HO = await mk('Bia', 'coral', W, H); await HO.evaluate(() => document.querySelector('#nethost').click()); await HO.waitForTimeout(700); const code = await HO.evaluate(() => __T.NET.code), C = [];
  for (const [n, s] of [['Léo', 'oceano'], ['Duda', 'algodao'], ['Rafa', 'fogo']]) { const p = await mk(n, s, 300, 420); await p.fill('#netcode', code); await p.evaluate(() => document.querySelector('#netjoin').click()); await p.waitForTimeout(900); console.log(n, code, await p.evaluate(() => [__T.NET.role, document.querySelector('#netmsg').textContent, __T.G() && __T.G().state, document.querySelector('#netcode').value])); C.push(p); }
  console.log(await HO.evaluate(() => [__T.G().state, __T.G().snakes.length, __T.G().snakes.filter(s => s.net).map(s => s.name)]));
  await HO.evaluate(() => { // coloca os quatro perto um do outro e deixa a partida correr
    const g = __T.G(); if (g.state !== 'play') g.state = 'play';
    const put = (s, x, y, ang, len, curva) => { s.x = x; s.y = y; s.ang = ang; s.tgt = ang; s.len = len; s.pts = []; let an = ang, px = x, py = y; for (let i = 0; i < len / 0.2 + 6; i++) { s.pts.push(px, py); an += curva * Math.cos(i / 16) * 0.05; px -= Math.cos(an) * 0.2; py -= Math.sin(an) * 0.2; } s.ghost = 0; };
    const cx = g.cols / 2, cy = g.rows / 2, h = g.snakes.filter(s => s.net); g.rocks = g.rocks.filter(r => Math.hypot(r[0] - cx, r[1] - cy) > 12); g.lakes = g.lakes.filter(r => Math.hypot(r[0] - cx, r[1] - cy) > 13);
    put(g.snakes[0], cx, cy + 1, -1.2, 19, 1); const L = [[-3.6, -5.6, 0.5, 17, -1], [4.6, -1.6, 2.6, 15, 1], [-3.2, 7.4, -0.4, 21, 1]]; h.forEach((s, i) => put(s, cx + L[i][0], cy + L[i][1], L[i][2], L[i][3], L[i][4]));
    g.score = 2380; g.kills = 1; let k = 0; for (const o of g.snakes) if (o.bot && !o.net) { put(o, k % 2 ? 5 : g.cols - 5, 8 + k * 9, 0, 12, 1); k++; }
  });
  const pensa = `(() => { const T = __T, g = T.G(), s = g && g.snakes[0]; if (!s || !s.alive) return 0; const A = v => Math.abs(((v + Math.PI * 3) % (Math.PI * 2)) - Math.PI), cx = g.cols / 2, cy = g.rows / 2; let bd = 1e9, t = null; for (const f of g.foods) { const d = Math.hypot(f.x - s.x, f.y - s.y); if (d > 9 || Math.hypot(f.x - cx, f.y - cy) > 9) continue; const u = A(Math.atan2(f.y - s.y, f.x - s.x) - s.ang); if (d < 3 && u > 0.9) continue; const c = d + u * 2; if (c < bd) { bd = c; t = f; } } const want = Math.hypot(cx - s.x, cy - s.y) > 7 ? Math.atan2(cy - s.y, cx - s.x) : t ? Math.atan2(t.y - s.y, t.x - s.x) : s.ang + 0.5; let best = s.ang, bs = -1e9; for (const o of [0, -0.3, 0.3, -0.6, 0.6, -1, 1, -1.6, 1.6, 2.4]) { const a = s.ang + o, v = -T.fDanger(g, s, a) * 22 - A(a - want) - Math.abs(o) * 0.08; if (v > bs) { bs = v; best = a; } } s.tgt = best; const el = document.querySelector('#stick'), r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, q = T.stickGeom().r, ev = (t, X, Y) => el.dispatchEvent(new PointerEvent(t, { pointerId: 7, pointerType: 'touch', isPrimary: true, clientX: X, clientY: Y, bubbles: true, cancelable: true })); if (!window.__d) { window.__d = [x, y]; ev('pointerdown', x, y); } ev('pointermove', __d[0] + Math.cos(best) * q * 0.62, __d[1] + Math.sin(best) * q * 0.62); return 1; })()`;
  const T0 = Date.now(); let n = 0;
  while (Date.now() - T0 < 700 + N * 900) {
    await Promise.all([HO, ...C].map(p => p.evaluate(pensa).catch(() => 0)));
    if (Date.now() - T0 > 500 + n * 900 && n < N) { if (n % 2 === 0) await C[n % 3].evaluate(i => { const b = document.querySelectorAll('#react button')[i]; b && b.click(); }, [2, 0, 3][n / 2 % 3]); await HO.waitForTimeout(120); await HO.screenshot({ path: `${SAI}_${SEED}_${n}.png` }); n++; }
    await HO.waitForTimeout(40);
  }
  console.log(SEED, n, 'fotos', await HO.evaluate(() => __T.G().snakes.slice(0, 5).map(s => s.name + ':' + s.alive + ':' + Math.round(s.len)))); await b.close();
})();
