// ícones do aplicativo (camadas do ícone adaptável, ícone antigo e o da loja) a partir do desenho original
const { chromium } = require('/opt/npm-tools/node_modules/playwright'), fs = require('fs');
const svg = fs.readFileSync('/home/claude/icon/icon.svg', 'utf8'), RES = '/home/claude/play/app/app/src/main/res/', D = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
const defs = svg.slice(svg.indexOf('<defs>'), svg.indexOf('</defs>') + 7), fundo = svg.slice(svg.indexOf('</defs>') + 7, svg.indexOf('<g filter')), cobra = svg.slice(svg.indexOf('<g filter'), svg.lastIndexOf('</svg>'));
const Z = 108 / 75 * 512, VB = [251 - Z / 2, 275 - Z / 2, Z, Z].join(' '); // centro e tamanho para caber em qualquer formato de ícone (círculo, gota, quadrado)
const caixa = (dentro, vb) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}">${defs}${dentro}</svg>`;
const camada = { ic_fundo: caixa(fundo, '0 0 512 512'), ic_cobra: caixa(cobra, VB),
  ic_mono: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${VB}"><g fill="none" stroke="#fff" stroke-linecap="round" stroke-linejoin="round"><path d="M336 168H232a56 56 0 0 0 0 112h56a50 50 0 0 1 0 100H176" stroke-width="70"/></g><path d="M352 107c-37 0-67 27-67 61s30 61 67 61 67-27 67-61-30-61-67-61zm15 20a19 19 0 1 1 0 38 19 19 0 0 1 0-38zm0 45a19 19 0 1 1 0 38 19 19 0 0 1 0-38z" fill="#fff" fill-rule="evenodd"/><circle cx="104" cy="372" r="42" fill="#fff"/><path d="M104 326c2-18 12-30 26-34" fill="none" stroke="#fff" stroke-width="11" stroke-linecap="round"/></svg>` };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const foto = async (s, n, arq, css = '') => { const p = await (await b.newContext({ viewport: { width: n, height: n } })).newPage(); await p.setContent(`<body style="margin:0;background:transparent"><div style="width:${n}px;height:${n}px;overflow:hidden;${css}">${s.replace('<svg ', `<svg width="${n}" height="${n}" style="display:block" `)}</div></body>`); await p.screenshot({ path: arq, omitBackground: true }); await p.close(); };
  for (const [d, k] of Object.entries(D)) {
    const pasta = RES + 'mipmap-' + d + '/'; fs.mkdirSync(pasta, { recursive: true });
    for (const n in camada) await foto(camada[n], Math.round(108 * k), pasta + n + '.png');
    await foto(svg, Math.round(48 * k), pasta + 'ic_launcher.png', 'border-radius:22%'); await foto(svg, Math.round(48 * k), pasta + 'ic_launcher_round.png', 'border-radius:50%');
  }
  // como fica em cada formato de ícone
  const p = await b.newPage({ viewport: { width: 900, height: 230 } }), u = n => 'data:image/png;base64,' + fs.readFileSync(RES + 'mipmap-xxxhdpi/' + n + '.png').toString('base64');
  const f = (r, tema) => `<div style="width:180px;height:180px;border-radius:${r};overflow:hidden;position:relative;background:${tema || 'none'}">${tema ? '' : `<img src="${u('ic_fundo')}" style="position:absolute;inset:-45px;width:270px">`}<img src="${u(tema ? 'ic_mono' : 'ic_cobra')}" style="position:absolute;inset:-45px;width:270px"></div>`;
  await p.setContent(`<body style="margin:0;background:#dfe6ea;display:flex;gap:30px;padding:25px">${f('50%')}${f('28%')}${f('18%')}${f('50%', '#274b3a')}</body>`); await p.screenshot({ path: '/tmp/q/icones.png' });
  await b.close();
})();
