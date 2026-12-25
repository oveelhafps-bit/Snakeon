// telas do menu para a loja: node visual.js <largura> <altura> <dpr> <saida>
const { chromium } = require('/opt/npm-tools/node_modules/playwright'), fs = require('fs');
const [W, H, DPR, SAI] = process.argv.slice(2).map((v, i) => i < 3 ? +v : v), fonte = fs.readFileSync('/home/claude/site/out/site/fredoka.woff2');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const c = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: DPR, isMobile: true, hasTouch: true, locale: 'pt-BR' }), p = await c.newPage(); p.on('pageerror', e => console.log('erro', e.message));
  await c.route(/fonts\.googleapis\.com/, r => r.fulfill({ contentType: 'text/css', body: "@font-face{font-family:Fredoka;src:url(https://fonts.gstatic.com/f.woff2) format('woff2');font-weight:300 700;font-stretch:75% 125%;font-display:block}" }));
  await c.route(/fonts\.gstatic\.com/, r => r.fulfill({ contentType: 'font/woff2', headers: { 'access-control-allow-origin': '*' }, body: fonte }));
  await p.addInitScript(() => { const f = () => { }; window.SnakeApp = { pronto: f, tela: f, jogando: f, loja: f, margens: () => '0,0,0,0', versao: () => '1.0.0' }; });
  await p.goto('file:///home/claude/cobra/dist/test.html'); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(600);
  await p.addStyleTag({ content: '#toasts{display:none!important}' });
  await p.evaluate(() => { const S = __T.S(); S.coins = 640; for (const s of ['coral', 'abelha', 'tigre', 'zebra', 'algodao', 'veterana', 'gulosa', 'pirata', 'eletrica', 'cacadora']) if (!S.owned.includes(s)) S.owned.push(s); S.skin = 'tigre'; S.set.sfx = S.set.music = false; S.tut = true; });
  await p.waitForTimeout(500); await p.screenshot({ path: SAI + '_menu.png' });
  const ids = await p.evaluate(() => [...document.querySelectorAll('.dock button, nav button, [data-go]')].map(b => b.id + '|' + (b.dataset.go || '') + '|' + b.textContent.trim())); console.log(ids.join(' ; '));
  const abre = async id => { await p.evaluate(id => { const b = [...document.querySelectorAll('button')].find(b => b.textContent.trim() === id && b.offsetParent); b && b.click(); }, id); await p.waitForTimeout(700); };
  await abre('Visual'); await p.screenshot({ path: SAI + '_visual.png' });
  await p.evaluate(() => { const e = document.querySelector('[data-skedit]'); if (e) e.click(); }); await p.waitForTimeout(400); await p.evaluate(() => { const q = (s, i) => document.querySelectorAll(s + ' button')[i].click(); q('#sk-a', 7); q('#sk-b', 11); q('#sk-o', 10); q('#sk-p', 1); if (document.activeElement) document.activeElement.blur(); }); await p.waitForTimeout(700); await p.screenshot({ path: SAI + '_criar.png' });
  const tabs = await p.evaluate(() => [...document.querySelectorAll('.screen.on button')].filter(b => b.offsetParent).slice(0, 40).map(b => (b.id || b.className) + ':' + b.textContent.trim().slice(0, 24))); console.log(tabs.join(' ; '));
  await b.close();
})();
