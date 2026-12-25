// junta as fotos do jogo com a frase de cada uma: 8 imagens de 1080 x 1920 para celular. Uma cobra só passa por trás de todas, da última para a primeira
const { chromium } = require('/opt/npm-tools/node_modules/playwright'), fs = require('fs'), D = '/home/claude/site/out/site/', FOTO = process.env.FOTO || '/tmp/cap2/';
const u = (f, t) => `data:${t};base64,` + fs.readFileSync(f).toString('base64'), SAI = process.argv[2] || '/home/claude/play/loja/celular/';
const L = [ // foto, cenário do fundo, frase em duas linhas
  ['liv_16_2', 'jardim', 'Vire para', 'todo lado'], ['fug_12_2', 'noite', 'Fuja até o', 'relógio zerar'], ['onl_11_0', 'doce', 'Online com', 'os amigos'], ['bau_41_1', 'praia', 'Chegue antes', 'ao baú'],
  ['zo3_24_0', 'mar', 'A última', 'viva vence'], ['due_12_2', 'jardim', 'Duas pessoas,', 'um celular'], ['vis_criar', 'gelo', 'Monte a', 'sua cobra'], ['cl2_14_2', 'lcd', 'O clássico', 'está aqui']];
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' }), p = await b.newPage(); p.on('pageerror', e => console.log('erro', e.message));
  await p.route(/fonts\./, r => r.abort()); await p.goto('file:///home/claude/cobra/dist/test.html'); await p.waitForTimeout(500);
  const { cobra, cen } = await p.evaluate(ids => {
    const T = __T, W = 8640, H = 1920, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'), cell = 76;
    const P = [[52, 470], [58, 620], [66, 760], [170, 880], [420, 900], [760, 760]]; // cabeça na margem da primeira imagem, subindo
    const Y = [620, 1180, 760, 1420, 900, 1240, 700]; for (let k = 1; k <= 7; k++) { const y = Y[k - 1], s = k % 2 ? 70 : -70; P.push([k * 1080 - 150, y - s], [k * 1080, y], [k * 1080 + 150, y + s]); if (k < 7) P.push([k * 1080 + 540, (y + Y[k]) / 2]); }
    P.push([8100, 900], [8400, 1120], [8560, 1160], [8590, 1010], [8588, 860]);
    const o = [], n = P.length; for (let i = 0; i < n - 1; i++) { const a = P[Math.max(0, i - 1)], q = P[i], r = P[i + 1], d = P[Math.min(n - 1, i + 2)]; for (let k = 0; k < 200; k++) { const t = k / 200, t2 = t * t, t3 = t2 * t; o.push([0, 1].map(j => 0.5 * (2 * q[j] + (r[j] - a[j]) * t + (2 * a[j] - 5 * q[j] + 4 * r[j] - d[j]) * t2 + (3 * q[j] - a[j] - 3 * r[j] + d[j]) * t3))); } }
    const passo = cell * 0.2, R = [o[0]]; let v = o[0], falta = passo; for (let i = 1; i < o.length; i++) { let d = Math.hypot(o[i][0] - v[0], o[i][1] - v[1]); while (d >= falta) { const f = falta / d; v = [v[0] + (o[i][0] - v[0]) * f, v[1] + (o[i][1] - v[1]) * f]; R.push(v); d = Math.hypot(o[i][0] - v[0], o[i][1] - v[1]); falta = passo; } falta -= d; v = o[i]; }
    const s = T.fSnake(0, true, '', 'coral'); s.pts = []; for (const [x, y] of R) s.pts.push(x / cell, y / cell); s.len = R.length * 0.2; s.x = s.pts[0]; s.y = s.pts[1]; s.ang = Math.atan2(R[0][1] - R[4][1], R[0][0] - R[4][0]); T.fSync(s);
    const g = T.fakeGame(Math.ceil(W / cell), Math.ceil(H / cell)); T.drawSnakeAt(c, g, s, T.skinById('coral'), T.buildFreePath(s), { bx: 0, by: 0, cell }, 0, 0, 0, {}, false);
    return { cobra: cv.toDataURL(), cen: ids.map(i => { const t = T.themeById(i); return [t.a, t.b, t.house[0], t.house[1]]; }) };
  }, L.map(l => l[1]));
  const q = await (await b.newContext({ viewport: { width: 8640, height: 1920 }, deviceScaleFactor: 1 })).newPage();
  const xadrez = ([a, b]) => `conic-gradient(${b} 25%,${a} 0 50%,${b} 0 75%,${a} 0) 0 0/180px 180px`;
  await q.setContent(`<style>@font-face{font-family:F;src:url(${u(D + 'fredoka.woff2', 'font/woff2')});font-weight:300 700;font-stretch:75% 125%}
  *{margin:0;box-sizing:border-box}body{width:8640px;height:1920px;overflow:hidden;position:relative;font-family:F}
  .f{position:absolute;top:0;width:1080px;height:1920px}.c{position:absolute;inset:0;width:8640px;height:1920px}
  .t{position:absolute;top:0;width:1080px;height:360px;display:flex;align-items:center;justify-content:center;text-align:center;font-weight:700;font-size:122px;line-height:.98;letter-spacing:-.5px;word-spacing:.1em}
  .t span{grid-area:1/1;display:block}.t div{display:grid}.o{-webkit-text-stroke:34px var(--e);color:var(--e);stroke-linejoin:round;text-shadow:0 12px 0 var(--e)}.w{color:#fff}
  .m{position:absolute;top:362px;width:856px;height:1512px;border-radius:52px;border:12px solid var(--e);overflow:hidden;background:var(--e);box-shadow:0 26px 0 -8px color-mix(in srgb,var(--e) 34%,transparent)}
  .m img{display:block;width:832px;height:1488px;object-fit:cover;object-position:50% 0;border-radius:40px}</style>
  ${L.map((l, i) => `<div class="f" style="left:${i * 1080}px;background:linear-gradient(rgba(255,255,255,.14),rgba(255,255,255,0) 30%),${xadrez(cen[i])}"></div>`).join('')}
  <img class="c" src="${cobra}">
  ${L.map((l, i) => `<div class="t" style="left:${i * 1080}px;--e:${cen[i][2]}"><div><span class="o">${l[2]}<br>${l[3]}</span><span class="w">${l[2]}<br>${l[3]}</span></div></div><div class="m" style="left:${i * 1080 + 112}px;--e:${cen[i][2]}"><img src="${u(FOTO + l[0] + '.png', 'image/png')}"></div>`).join('')}`);
  await q.evaluate(() => document.fonts.ready); await q.waitForTimeout(900); fs.mkdirSync(SAI, { recursive: true });
  const N = ['1-livre', '2-fugitivo', '3-online', '4-tesouro', '5-zona', '6-duelo', '7-minha-cobra', '8-classico'];
  for (let i = 0; i < 8; i++) await q.screenshot({ path: `${SAI}${N[i]}.png`, clip: { x: i * 1080, y: 0, width: 1080, height: 1920 } });
  await q.screenshot({ path: '/tmp/cap2/tudo.jpg', type: 'jpeg', quality: 80 }); await b.close();
})();
