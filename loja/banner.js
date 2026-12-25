// imagem de destaque da loja (1024 x 500), desenhada com a cobra do próprio jogo
const { chromium } = require('/opt/npm-tools/node_modules/playwright'), fs = require('fs'), D = '/home/claude/site/out/site/';
const u = (f, t) => `data:${t};base64,` + fs.readFileSync(D + f).toString('base64'), SAI = process.argv[2] || '/home/claude/play/loja/imagem-de-destaque.png';
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' }), p = await (await b.newContext({ viewport: { width: 1024, height: 500 }, deviceScaleFactor: 1 })).newPage(); p.on('pageerror', e => console.log('erro', e.message));
  await p.route(/fonts\./, r => r.abort()); await p.goto('file:///home/claude/cobra/dist/test.html'); await p.waitForTimeout(600);
  const cobras = await p.evaluate(() => {
    const T = __T, K = 3, W = 1024, H = 500, cv = document.createElement('canvas'); cv.width = W * K; cv.height = H * K; const c = cv.getContext('2d'); c.scale(K, K);
    const curva = (P, passo) => { // Catmull-Rom pelos pontos, da cabeça para o rabo
      const o = [], n = P.length; for (let i = 0; i < n - 1; i++) { const a = P[Math.max(0, i - 1)], q = P[i], r = P[i + 1], d = P[Math.min(n - 1, i + 2)]; for (let k = 0; k < 90; k++) { const t = k / 90, t2 = t * t, t3 = t2 * t; o.push([0, 1].map(j => 0.5 * (2 * q[j] + (r[j] - a[j]) * t + (2 * a[j] - 5 * q[j] + 4 * r[j] - d[j]) * t2 + (3 * q[j] - a[j] - 3 * r[j] + d[j]) * t3))); } }
      const R = [o[0]]; let u = o[0], falta = passo; for (let i = 1; i < o.length; i++) { let d = Math.hypot(o[i][0] - u[0], o[i][1] - u[1]); while (d >= falta) { const f = falta / d; u = [u[0] + (o[i][0] - u[0]) * f, u[1] + (o[i][1] - u[1]) * f]; R.push(u); d = Math.hypot(o[i][0] - u[0], o[i][1] - u[1]); falta = passo; } falta -= d; u = o[i]; }
      return R;
    };
    const cobra = (skin, cell, P, olho) => { const R = curva(P, cell * 0.2), s = T.fSnake(0, true, '', skin); s.pts = []; for (const [x, y] of R) s.pts.push(x / cell, y / cell); s.len = R.length * 0.2; s.x = s.pts[0]; s.y = s.pts[1]; s.ang = Math.atan2(R[0][1] - R[4][1], R[0][0] - R[4][0]); s.lookX = olho; T.fSync(s); const g = T.fakeGame(Math.ceil(W / cell), Math.ceil(H / cell)); T.drawSnakeAt(c, g, s, T.skinById(skin), T.buildFreePath(s), { bx: 0, by: 0, cell }, 0, 0, 0, {}, false); };
    cobra('coral', 46, [[372, 92], [300, 74], [214, 96], [128, 148], [40, 134], [-70, 96]], 0.8);
    cobra('fogo', 58, [[640, 94], [720, 72], [826, 74], [922, 128], [950, 226], [900, 330], [792, 402], [650, 414], [500, 408], [350, 424], [206, 412], [96, 372], [-90, 392]], 0.8);
    const fruta = (v, x, y, t, r) => { c.save(); c.translate(x, y); c.rotate(r || 0); c.translate(-t / 2, -t / 2); T.drawFruit(c, t, v); c.restore(); };
    fruta(0, 508, 92, 84, 0); fruta(1, 70, 250, 58, -0.2); fruta(2, 846, 470, 56, 0.2); fruta(3, 990, 412, 54, 0); fruta(4, 236, 236 + 238, 50, 0.1);
    return cv.toDataURL();
  });
  const q = await (await b.newContext({ viewport: { width: 1024, height: 500 }, deviceScaleFactor: 2 })).newPage();
  await q.setContent(`<style>*{margin:0}body{width:1024px;height:500px;overflow:hidden;position:relative;background:url(${u('chao-jardim.webp', 'image/webp')}) 50% 50%/400px}
  .luz{position:absolute;inset:0;background:radial-gradient(70% 90% at 50% 48%,rgba(255,255,220,.42),rgba(255,255,220,0) 70%),linear-gradient(rgba(20,70,30,.16),rgba(20,70,30,0) 30%,rgba(20,70,30,0) 70%,rgba(20,70,30,.18))}
  img{position:absolute;display:block}.c{inset:0;width:1024px;height:500px}.m{left:172px;top:192px;width:680px}</style><div class="luz"></div><img class="c" src="${cobras}"><img class="m" src="${u('marca.svg', 'image/svg+xml')}">`);
  await q.waitForTimeout(500); await q.screenshot({ path: '/tmp/cn/banner2x.png' }); await b.close();
  require('child_process').execFileSync('python3', ['-c', `from PIL import Image
i=Image.open('/tmp/cn/banner2x.png').convert('RGB').resize((1024,500),Image.LANCZOS); i.save('${SAI}'); print('banner',i.size,i.mode)`], { stdio: 'inherit' });
})();
