
(() => {
'use strict';
/* ---------- utilidades ---------- */
const $ = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const rnd = (a, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const rndi = (a, b) => Math.floor(a + Math.random() * (b - a + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const easeBack = t => { const c = 1.70158; t -= 1; return 1 + (c + 1) * t * t * t + c * t * t; };
const fmt = n => Math.round(n).toLocaleString('pt-BR');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]]; // cima, direita, baixo, esquerda
const OPP = d => (d + 2) % 4;
const DANG = [-Math.PI / 2, 0, Math.PI / 2, Math.PI];
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
// aplicativo Android: ponte com o celular (girar a tela, botão Voltar, compartilhar, compras pelo Google Play). No navegador e no PC ela não existe
const DISC = !!window.__discord; // aberto como Atividade dentro do Discord: sem online (ele bloqueia a conexão direta) e sem venda
const APP = window.SnakeApp && typeof window.SnakeApp.pronto === 'function' ? window.SnakeApp : null;
const appDo = (f, ...a) => { try { if (APP && typeof APP[f] === 'function') return APP[f](...a); } catch (e) { } };
const timeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej({ code: 'timeout' }), ms))]);
function hexRgb(h) { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
function mixRgb(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
const rgbStr = (c, a) => a === undefined ? `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})` : `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
function shade(h, f) { const c = hexRgb(h); return rgbStr(f < 0 ? mixRgb(c, [0, 0, 0], -f) : mixRgb(c, [255, 255, 255], f)); }
function seeded(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; }; }

/* ---------- progresso salvo ---------- */
const SAVE_KEY = 'cobrinha_v1';
function defaultSave() {
  return {
    v: 1, coins: 50, skin: 'jardim', theme: 'jardim', owned: ['jardim', 'oceano', 'fogo'],
    nick: 'Jogador ' + rndi(100, 999), mode: 'livre', speed: 1,
    set: { qturn: false, edget: false, sfx: true, music: true, vib: true, ctrl: 'joy', joyfix: true, grid: true, sens: 'media', fctl: 'joy', onehand: true, hand: 'dir', orient: 'auto', oside: 'esq', cv: 2, jpx: -1, jpy: -1, jlx: -1, jly: -1, jsz: 1, fs: false, jsens: 'media', bots: 'normal', bigboard: true, vsfx: 1, vmus: 1, eco: false, cb: false },
    stats: { games: 0, fruits: 0, gems: 0, powers: 0, kills: 0, time: 0, maxLen: 0, maxScore: 0, maxCombo: 0, maxKills: 0, maxTempo: 0, maxSurvive: 0, maxFree: 0, modes: [], wins: 0, bosses: 0, chests: 0, online: 0, maxKillsFree: 0, podium: 0, fug: 0 },
    best: {}, scores: {}, ach: {}, updated: 0, unl: [], themes: ['jardim'], thv: 0, buys: [], rk: '', rkon: 0, pend: '', pendT: 0, pendU: '', xp: 0, tut: false, custom: { a: '#86e86e', b: '#38a94c', o: '#1c6a2c', p: 0 }, streak: { n: 0, last: '' }, trail: 'none', trails: ['none'], recibos: [], recT: 0, gp: [], comp: 0, passe: { t: '', p: 0, got: [], h: {} }, daily: { day: '', p: {}, got: [], modes: [] }
  };
}
let S = defaultSave();
let G = null, D = null; // partida atual e demonstração do menu
const num = v => typeof v === 'number' && isFinite(v) ? v : 0;
function mergeSave(a, b) {
  const o = JSON.parse(JSON.stringify(a));
  if (!b || typeof b !== 'object') return o;
  const newer = num(b.updated) >= num(a.updated);
  if (newer) {
    if (typeof b.coins === 'number') o.coins = Math.min(COIN_MAX, Math.max(0, Math.floor(num(b.coins))));
    for (const k of ['skin', 'theme', 'nick', 'mode', 'trail']) if (typeof b[k] === 'string') o[k] = b[k].slice(0, 24);
    if (b.speed === 0 || b.speed === 1 || b.speed === 2) o.speed = b.speed;
    if (b.custom && typeof b.custom === 'object') for (const k of ['a', 'b', 'o']) if (typeof b.custom[k] === 'string') o.custom[k] = b.custom[k].slice(0, 7);
    if (b.custom && [0, 1, 2].includes(b.custom.p)) o.custom.p = b.custom.p;
    if (b.set && typeof b.set === 'object') {
      const oldCtl = b.set.cv !== 2; // salvo de antes do joystick fixo: os controles passam para o joystick novo
      for (const k in o.set) { if (oldCtl && ['ctrl', 'fctl', 'joyfix', 'cv'].includes(k)) continue; if (typeof b.set[k] === typeof o.set[k]) o.set[k] = b.set[k]; }
    }
  }
  if (Array.isArray(b.owned)) o.owned = [...new Set([...o.owned, ...b.owned.filter(x => typeof x === 'string')])];
  if (typeof b.xp === 'number') o.xp = Math.max(num(o.xp), Math.floor(b.xp));
  if (b.tut === true) o.tut = true;
  if (b.streak && typeof b.streak === 'object' && typeof b.streak.last === 'string' && b.streak.last >= o.streak.last) o.streak = { n: Math.max(0, Math.floor(num(b.streak.n))), last: b.streak.last.slice(0, 10) };
  if (Array.isArray(b.unl)) o.unl = [...new Set([...o.unl, ...b.unl.filter(x => typeof x === 'string')])].slice(0, 80);
  if (Array.isArray(b.themes)) o.themes = [...new Set([...o.themes, ...b.themes.filter(x => typeof x === 'string')])].slice(0, 40);
  if (b.thv) o.thv = 1;
  if (typeof b.pend === 'string' && b.pend.length < 60 && num(b.pendT) > num(o.pendT)) { o.pend = b.pend; o.pendT = num(b.pendT); o.pendU = typeof b.pendU === 'string' && /^https:\/\/([a-z]+\.)*mercadopago\.com(\.br)?\//.test(b.pendU) ? b.pendU.slice(0, 300) : ''; } // pedido esperando o pagamento cair
  if (Array.isArray(b.buys)) o.buys = [...new Set([...o.buys, ...b.buys.filter(x => typeof x === 'string' && x.length < 60)])].slice(0, 200);
  if (Array.isArray(b.trails)) o.trails = [...new Set([...o.trails, ...b.trails.filter(x => typeof x === 'string')])];
  if (Array.isArray(b.recibos)) o.recibos = [...new Set([...o.recibos, ...b.recibos.filter(x => /^(dono|mostra)\.[a-zA-Z0-9_.-]{100,170}$/.test(x))])].slice(0, 160); // só guarda: quem decide é a assinatura
  if (/^[a-f0-9]{32}$/.test(b.rk)) { o.rk = b.rk; o.rkon = [1, 2].includes(b.rkon) ? b.rkon : 0; } else if (b.rkon === 2) o.rkon = 2;
  o.recT = Math.max(num(o.recT), num(b.recT)); if (b.comp) o.comp = 1;
  if (APP && Array.isArray(b.gp)) o.gp = [...new Set([...o.gp, ...b.gp.filter(x => typeof x === 'string' && x.length < 40)])].slice(0, 80);
  const bp = b.passe;
  if (bp && typeof bp === 'object' && /^t\d{1,2}$/.test(bp.t)) { // passe: vale a temporada mais nova; na mesma, o maior progresso
    const A = o.passe, na = +A.t.slice(1) || 0, nb = +bp.t.slice(1), got = Array.isArray(bp.got) ? bp.got.filter(x => /^[fp]\d{1,2}$/.test(x)) : [];
    for (const k in bp.h || {}) if (/^t\d{1,2}$/.test(k)) A.h[k] = Math.max(num(A.h[k]), num(bp.h[k]));
    if (nb > na) { if (na) A.h[A.t] = Math.max(num(A.h[A.t]), num(A.p)); A.t = bp.t; A.p = Math.max(0, num(bp.p)); A.got = got; }
    else if (nb === na) { A.p = Math.max(num(A.p), num(bp.p)); A.got = [...new Set([...A.got, ...got])]; }
  }
  const bd = b.daily;
  if (bd && typeof bd === 'object' && typeof bd.day === 'string' && bd.day >= o.daily.day) { // missões: vale o dia mais novo; no mesmo dia, o maior progresso
    const same = bd.day === o.daily.day, d = { day: bd.day.slice(0, 10), p: same ? Object.assign({}, o.daily.p) : {}, got: same ? o.daily.got.slice() : [], modes: same ? o.daily.modes.slice() : [] };
    for (const k in (bd.p || {})) if (typeof bd.p[k] === 'number') d.p[k] = Math.max(num(d.p[k]), bd.p[k]);
    for (const k of ['got', 'modes']) if (Array.isArray(bd[k])) d[k] = [...new Set([...d[k], ...bd[k].filter(x => typeof x === 'string')])];
    o.daily = d;
  }
  const st = b.stats || {};
  for (const k in o.stats) if (k !== 'modes') o.stats[k] = Math.max(num(o.stats[k]), num(st[k]));
  if (Array.isArray(st.modes)) o.stats.modes = [...new Set([...o.stats.modes, ...st.modes])];
  for (const m in (b.best || {})) o.best[m] = Math.max(num(o.best[m]), num(b.best[m]));
  for (const m in (b.scores || {})) {
    if (!Array.isArray(b.scores[m])) continue;
    const all = [...(o.scores[m] || []), ...b.scores[m].filter(e => e && typeof e.s === 'number')];
    const seen = new Set();
    o.scores[m] = all.filter(e => { const k = e.t + ':' + e.s; if (seen.has(k)) return false; seen.add(k); return true; })
      .sort((x, y) => y.s - x.s).slice(0, 10);
  }
  for (const id in (b.ach || {})) if (!o.ach[id]) o.ach[id] = num(b.ach[id]) || 1;
  o.updated = Math.max(num(a.updated), num(b.updated));
  return o;
}
function loadLocal() {
  try { const raw = localStorage.getItem(SAVE_KEY); if (raw) { const o = JSON.parse(raw), selo = o.selo; delete o.selo; const certo = selo === selar(JSON.stringify(o)); S = mergeSave(defaultSave(), o); S.coins = conferidas(S.coins, certo, selo !== undefined || !!localStorage.getItem(SAVE_KEY + '_s'), S.stats.games); if (/^[A-Z0-9]{5}$/.test(o.srvCode || '')) S.srvCode = o.srvCode; } } catch (e) { }
}
function save() {
  S.updated = Date.now(); S.coins = Math.min(COIN_MAX, Math.max(0, Math.floor(num(S.coins))));
  gravaSelado();
  if (typeof Cloud !== 'undefined') Cloud.queueSave();
}

/* ---------- som (Web Audio, tudo sintetizado) ---------- */
const Snd = (() => {
  let ac = null, master, sfx, mus, noiseBuf, seqTimer = null, nextT = 0, step = 0, mode = 'menu', bpm = 108;
  function init() {
    if (ac) { if (ac.state !== 'running') ac.resume().catch(() => { }); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try { ac = new AC(); } catch (e) { return; }
    master = ac.createGain(); master.gain.value = 0.9; master.connect(ac.destination);
    sfx = ac.createGain(); sfx.gain.value = 0.55 * num(S.set.vsfx, 1); sfx.connect(master);
    mus = ac.createGain(); mus.gain.value = 0; mus.connect(master);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 0.5, ac.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    if (ac.state === 'suspended') ac.resume().catch(() => { });
    music(S.set.music);
  }
  function tone(f, dur, type, vol, slide, delay, dest) {
    if (!ac || (!dest && !S.set.sfx)) return;
    const t = ac.currentTime + (delay || 0), o = ac.createOscillator(), g = ac.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f * slide), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.3, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest || sfx); o.start(t); o.stop(t + dur + 0.03);
  }
  function noise(dur, vol, freq, delay, dest, type) {
    if (!ac || (!dest && !S.set.sfx)) return;
    const t = ac.currentTime + (delay || 0), s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseBuf; f.type = type || 'highpass'; f.frequency.value = freq || 1000;
    g.gain.setValueAtTime(vol || 0.2, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(dest || sfx); s.start(t); s.stop(t + dur + 0.02);
  }
  const midi = m => 440 * Math.pow(2, (m - 69) / 12);
  const PROG = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]];
  const ARP = [0, 1, 2, 1, 0, 2, 1, 2];
  function sched() {
    if (!ac) return;
    const sp = 60 / bpm / 2;
    while (nextT < ac.currentTime + 0.15) {
      const bar = Math.floor(step / 16) % 4, s = step % 16, ch = PROG[bar], t = nextT - ac.currentTime;
      if ([0, 3, 6, 8, 11, 14].includes(s)) tone(midi(ch[0] - 24), sp * 1.6, 'triangle', 0.22, 0, t, mus);
      tone(midi(ch[ARP[s % 8]] + 12), sp * 0.9, s % 2 ? 'sine' : 'triangle', s % 4 === 0 ? 0.07 : 0.045, 0, t, mus);
      if (mode === 'game') {
        if (s % 8 === 0) tone(140, 0.16, 'sine', 0.35, 0.3, t, mus);
        if (s % 2 === 1) noise(0.04, 0.05, 7000, t, mus);
        if (s === 4 || s === 12) noise(0.12, 0.08, 1800, t, mus, 'bandpass');
      }
      nextT += sp; step++;
    }
  }
  function music(on) {
    if (!ac) return;
    const t = ac.currentTime;
    mus.gain.cancelScheduledValues(t); mus.gain.setTargetAtTime(on ? 0.5 * num(S.set.vmus, 1) : 0, t, 0.25);
    if (on && !seqTimer) { nextT = ac.currentTime + 0.1; seqTimer = setInterval(sched, 30); }
    if (!on && seqTimer) { clearInterval(seqTimer); seqTimer = null; }
  }
  return {
    init, music,
    vol() { if (!ac) return; sfx.gain.value = 0.55 * num(S.set.vsfx, 1); music(S.set.music); },
    setMode(m) { mode = m; },
    setTempo(b) { bpm = clamp(b, 80, 160); },
    suspend() { if (ac && ac.state === 'running') ac.suspend().catch(() => { }); },
    resume() { if (ac && ac.state !== 'running') ac.resume().catch(() => { }); },
    eat(c) { const f = 523 * Math.pow(2, (Math.min(c || 1, 6) - 1) * 2 / 12); tone(f, 0.1, 'triangle', 0.32, 1.7); tone(f * 2, 0.07, 'sine', 0.1, 1.3, 0.025); noise(0.03, 0.05, 3000); },
    pellet() { tone(880 + Math.random() * 200, 0.05, 'sine', 0.12, 1.4); },
    gem() { [0, 4, 7, 12].forEach((n, i) => tone(988 * Math.pow(2, n / 12), 0.14, 'triangle', 0.22, 1, i * 0.06)); },
    power() { tone(320, 0.32, 'sawtooth', 0.09, 3.5); tone(640, 0.3, 'triangle', 0.18, 2, 0.05); },
    shrink() { tone(700, 0.25, 'triangle', 0.2, 0.4); },
    die() { tone(420, 0.55, 'sawtooth', 0.16, 0.22); tone(300, 0.5, 'square', 0.06, 0.3, 0.05); noise(0.45, 0.22, 500); },
    kill() { tone(196, 0.2, 'square', 0.12, 2); noise(0.25, 0.15, 900); },
    click() { tone(1000, 0.035, 'square', 0.05, 1); },
    tick() { tone(1250, 0.05, 'square', 0.08, 1); },
    ach() { tone(784, 0.14, 'triangle', 0.24); tone(1175, 0.3, 'triangle', 0.24, 1, 0.12); },
    buy() { tone(988, 0.08, 'square', 0.1); tone(1319, 0.3, 'square', 0.1, 1, 0.08); },
    record() { [0, 4, 7, 12, 16].forEach((n, i) => tone(523 * Math.pow(2, n / 12), 0.2, 'square', 0.09, 1, i * 0.09)); },
    start() { tone(523, 0.08, 'triangle', 0.2); tone(784, 0.14, 'triangle', 0.2, 1, 0.07); },
    level() { [0, 4, 7, 12, 7, 12].forEach((n, i) => tone(659 * Math.pow(2, n / 12), 0.11, 'triangle', 0.18, 1, i * 0.055)); },
    portal() { tone(280, 0.22, 'sine', 0.14, 3.2); noise(0.18, 0.05, 1500, 0, null, 'bandpass'); },
    spawn() { tone(1046, 0.08, 'sine', 0.1, 1.5); tone(1568, 0.1, 'sine', 0.08, 1, 0.06); },
    coin() { tone(1760 + Math.random() * 200, 0.04, 'square', 0.04); }
  };
})();

/* ---------- vibração (Android: vibrate; iPhone: truque do switch do iOS 18) ---------- */
const Hap = (() => {
  const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  let lbl = null;
  return {
    buzz(ms) {
      if (!S.set.vib) return;
      try { if (navigator.vibrate) { navigator.vibrate(ms || 15); return; } } catch (e) { }
      if (!ios) return;
      try {
        if (!lbl) {
          lbl = document.createElement('label'); lbl.setAttribute('aria-hidden', 'true');
          lbl.style.cssText = 'position:fixed;left:-200px;top:0;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none';
          const inp = document.createElement('input'); inp.type = 'checkbox'; inp.setAttribute('switch', ''); inp.tabIndex = -1;
          lbl.appendChild(inp); document.body.appendChild(lbl);
        }
        lbl.click();
      } catch (e) { }
    }
  };
})();

/* ---------- modos, velocidades, skins, cenários, conquistas ---------- */
const MODES = [
  { id: 'livre', name: 'Livre 360°', desc: 'Vire para qualquer lado num mapa grande com cobras robôs. Segure o turbo para acelerar.', free: true, power: true, boss: true, bots: 14, fruits: 115 },
  { id: 'classico', name: 'Clássico', desc: 'O original: bateu na parede, acabou. Fica mais rápida a cada fruta.', wrap: false, power: false, speedUp: true, fruits: 1 },
  { id: 'royale', name: 'Zona que fecha', desc: 'Dezesseis cobras e uma zona que encolhe. Ninguém volta: a última viva vence!', free: true, royale: true, power: true, bots: 15, fruits: 100 },
  { id: 'tesouro', name: 'Caça ao tesouro', desc: 'Um baú aparece no mapa de tempos em tempos. Chegue antes das outras cobras! Dois minutos.', free: true, treasure: true, power: true, bots: 10, fruits: 90 },
  { id: 'fugitivo', name: 'Fugitivo', desc: 'Todas as cobras caçam você! Aguente até o relógio zerar, com portais e três poderes. Cada vitória abre uma fase mais difícil.', free: true, fug: true, power: true, bots: 3, fruits: 70, size: [48, 76] },
  { id: 'online', name: 'Online com amigos', desc: 'Crie uma sala e passe o código. Seus amigos entram e jogam no mesmo mapa!', free: true, net: true, noRank: true, power: false, bots: 8, fruits: 100 },
  { id: 'infinito', name: 'Sem bordas', desc: 'Movimento 360° num campo que cabe na tela: saia por um lado e volte pelo outro. Com poderes e 3 cobras robôs.', free: true, fit: true, wrap: true, power: true, bots: 3, fruits: 14 },
  { id: 'labirinto', name: 'Labirinto', desc: 'Movimento 360° entre muros de pedra e portais. Mapa novo a cada partida.', free: true, mazeF: true, power: true, bots: 5, fruits: 60, size: [44, 70] },
  { id: 'tempo', name: 'Contra o tempo', desc: 'Movimento 360° e 60 segundos para comer tudo. Relógios dão tempo extra.', free: true, timer: 60, power: true, bots: 6, fruits: 80, size: [44, 70] },
  { id: 'arena', name: 'Arena', desc: 'Movimento 360° numa arena fechada que cabe na tela, contra 3 cobras robôs. Faça elas baterem em você!', free: true, fit: true, power: true, bots: 3, fruits: 14 },
  { id: 'duelo', name: 'Duelo 2 jogadores', desc: 'Dois no mesmo celular com movimento 360°, um joystick para cada. Quem bater primeiro perde!', free: true, fit: true, duel: true, noRank: true, power: false, bots: 0, fruits: 12 },
  { id: 'zen', name: 'Zen', desc: 'Movimento 360° sem fim de jogo: sem paredes e sem rivais. Relaxe.', free: true, fit: true, wrap: true, zen: true, power: false, bots: 0, fruits: 14 }
];
if (DISC) MODES.splice(MODES.findIndex(m => m.net), 1);
// Fugitivo: cada fase pede para aguentar um tempo (em segundos). Quem consegue abre a próxima, com 15 segundos a mais (até 3 minutos),
// mais caçadoras no começo, reforço chegando mais depressa (gap) e caçadoras mais velozes (v0 no começo, v1 no fim)
const fugFase = n => ({ n, t: Math.min(180, 50 + 10 * n), bots: Math.min(6, 3 + Math.floor(n / 5)), gap: Math.max(18, 30 - n), v0: Math.min(0.88, 0.78 + 0.006 * (n - 1)), v1: Math.min(0.98, 0.87 + 0.007 * (n - 1)), bonus: 20 + 5 * Math.min(n, 16) });
const fugAtual = () => fugFase(1 + Math.max(0, Math.min(98, Math.floor(num(S.stats.fug)))));
const modeById = id => MODES.find(m => m.id === id) || MODES[0];
const SPEEDS = [
  { name: 'Lenta', start: 175, min: 105, step: 2.2, mult: 1 },
  { name: 'Normal', start: 140, min: 80, step: 2.2, mult: 2 },
  { name: 'Rápida', start: 108, min: 60, step: 1.8, mult: 3 }
];
const POWER_MS = { slow: 6000, magnet: 8000, ghost: 6000, double: 10000, shield: 25000, freeze: 3500, dash: 1300 };
const BOSSES = [
  { name: 'Chefão', len: 48, k: 1.5, v: 1, dash: [6000, 9000] },
  { name: 'Relâmpago', len: 30, k: 1.25, v: 1.22, dash: [3500, 5200] },
  { name: 'Titã', len: 85, k: 1.9, v: 0.86, dash: null }
];
const SWATCH = ['#86e86e', '#38a94c', '#6fdcff', '#1f6fd1', '#ffe36b', '#ff8a1f', '#ef3b36', '#ff7ac8', '#b38cff', '#ffffff', '#30343f', '#7a4be0'];
const BOTK = { facil: { mean: 0.3, blind: 2.4, look: 0.6 }, normal: { mean: 1, blind: 1, look: 1 }, dificil: { mean: 1.9, blind: 0.3, look: 1.15 } }; // look: quão longe o robô olha à frente (no fácil ele se distrai e enxerga menos)
const SENS = { alta: 8, media: 12, baixa: 18 };
const ITEM_INFO = {
  fruit: { name: 'Frutas', txt: 'Valem 10 pontos e a cobra cresce um pedaço.' },
  gem: { name: 'Diamante', txt: 'Bônus de 50 pontos e 5 moedas. Some rápido!', col: '#3fd8ff' },
  slow: { name: 'Lento', txt: 'Deixa o jogo mais devagar por 6 segundos.', col: '#4aa8ff' },
  magnet: { name: 'Ímã', txt: 'Puxa a comida próxima para perto da cabeça.', col: '#ff5a5a' },
  ghost: { name: 'Fantasma', txt: 'Atravesse paredes, muros e cobras por 6 segundos.', col: '#b38cff' },
  double: { name: 'Pontos ×2', txt: 'Dobra todos os pontos por 10 segundos.', col: '#ff9f1c' },
  shield: { name: 'Escudo', txt: 'Aguenta uma batida e te deixa atravessar por um instante.', col: '#ffc93c' },
  freeze: { name: 'Gelo', txt: 'Congela as cobras robôs por 3 segundos.', col: '#8fe3ff' },
  dash: { name: 'Disparo', txt: 'Um tiro de velocidade que atravessa tudo por um instante.', col: '#ff5fd2' },
  bomb: { name: 'Bomba', txt: 'As cobras menores que você por perto viram comida.', col: '#ff7a3c' },
  shrink: { name: 'Encolher', txt: 'Corta 4 pedaços do rabo. Ótimo quando fica apertado.', col: '#ff6fb5' },
  clock: { name: 'Relógio', txt: 'Mais 5 segundos no modo Contra o tempo.', col: '#3ccf6e' }
};

// body: cores da cabeça até o rabo; out: contorno; stripes: faixas ao longo do corpo (período em casas)
const SKINS = [
  { id: 'jardim', name: 'Jardim', price: 0, body: ['#86e86e', '#38a94c'], out: '#1c6a2c' },
  { id: 'oceano', name: 'Oceano', price: 0, body: ['#6fdcff', '#1f6fd1'], out: '#123f80' },
  { id: 'fogo', name: 'Fogo', price: 0, body: ['#ffe36b', '#ff8a1f', '#e0373a'], out: '#7f1a1a', ember: true },
  { id: 'coral', name: 'Coral', price: 60, body: ['#ef3b36'], out: '#4f0d0b', stripes: { p: 2, b: [[0.75, 0.95, '#1a1414'], [0.95, 1.45, '#ffd23f'], [1.45, 1.65, '#1a1414']] } },
  { id: 'tigre', name: 'Tigre', price: 80, body: ['#ffb14a', '#f27a1a'], out: '#5e2c00', stripes: { p: 1.3, b: [[0.55, 0.85, '#2b1600']] } },
  { id: 'algodao', name: 'Algodão-doce', price: 100, body: ['#ffb6e3', '#c7b3ff', '#9fd0ff'], out: '#7a4f9e' },
  { id: 'brasil', name: 'Brasil', price: 120, body: ['#22b04f', '#138a3b'], out: '#0a4f22', head: '#ffdf1b', stripes: { p: 1.8, b: [[0.6, 1.3, '#ffdf1b'], [0.82, 1.08, '#2457d6']] } },
  { id: 'neon', name: 'Neon', price: 150, body: ['#4ff7ff', '#2bd3ff'], out: '#ff2bd6', glow: '#3cf5ff' },
  { id: 'arco', name: 'Arco-íris', price: 200, body: ['#ff5d5d'], out: '#3b2a58', rainbow: true },
  { id: 'retro', name: 'Retrô 8-bit', price: 250, body: ['#30491a'], out: '#16240a', square: true },
  { id: 'ouro', name: 'Ouro', price: 300, body: ['#fff0a6', '#f2c232', '#b8860b'], out: '#664600', shine: true },
  { id: 'galaxia', name: 'Galáxia', price: 400, body: ['#7a4be0', '#2a1466'], out: '#0f0730', stars: true, glow: '#8f6bff' },
  { id: 'abelha', name: 'Abelha', price: 70, body: ['#ffd93b', '#f5b400'], out: '#3a2a00', stripes: { p: 1.2, b: [[0.5, 0.85, '#1f1a10']] } },
  { id: 'zebra', name: 'Zebra', price: 90, body: ['#ffffff', '#e9e9ef'], out: '#1b1b22', stripes: { p: 1.1, b: [[0.45, 0.8, '#1b1b22']] } },
  { id: 'melancia', name: 'Melancia', price: 110, body: ['#3fbf5a', '#1f8a3c'], out: '#0f4d22', head: '#ff5068', stripes: { p: 1.5, b: [[0.5, 0.75, '#0f5f2a']] } },
  { id: 'chiclete', name: 'Chiclete', price: 130, body: ['#ff8fd0', '#ff5fb0'], out: '#a0206a', shine: true },
  { id: 'camuflada', name: 'Camuflada', price: 140, body: ['#7a8f4a', '#4f6330'], out: '#2a3618', stripes: { p: 2.6, b: [[0.3, 0.9, '#3b4a22'], [1.4, 1.8, '#a3b070']] } },
  { id: 'lava', name: 'Lava', price: 170, body: ['#3a1a12', '#1a0c08'], out: '#ff6a1f', glow: '#ff5a1f', ember: true, stripes: { p: 1.9, b: [[0.7, 1.0, '#ff8a1f'], [1.0, 1.15, '#ffd34d']] } },
  { id: 'gelo', name: 'Gelo', price: 180, body: ['#f2fbff', '#aee4ff', '#6cc6f5'], out: '#2a78b8', shine: true, glow: '#cdefff' },
  { id: 'neonrosa', name: 'Neon rosa', price: 190, body: ['#ff7af0', '#ff3bd0'], out: '#3cf5ff', glow: '#ff5ae6' },
  { id: 'meianoite', name: 'Meia-noite', price: 220, body: ['#1d2a5c', '#0b1130'], out: '#05081a', stars: true, glow: '#5f7dff' },
  { id: 'cobre', name: 'Cobre', price: 260, body: ['#ffc7a1', '#d9783f', '#8a3f1a'], out: '#4a1f0a', shine: true },
  { id: 'esmeralda', name: 'Esmeralda', price: 320, body: ['#b6ffd9', '#2fd28a', '#0a7a4d'], out: '#044a2e', shine: true, glow: '#5fffb8' },
  { id: 'sombra', name: 'Sombra', price: 350, body: ['#3b3b4a', '#15151d'], out: '#000000', head: '#8f5bff', glow: '#8f5bff' },
  { id: 'veterana', name: 'Veterana', price: 0, lock: true, ch: ['Jogue 50 partidas', () => num(S.stats.games), 50], body: ['#d9d2c2', '#8f8672'], out: '#3d382c', head: '#f2c232', stripes: { p: 2.4, b: [[1.0, 1.35, '#f2c232']] } },
  { id: 'gulosa', name: 'Gulosa', price: 0, lock: true, ch: ['Coma 500 frutas', () => num(S.stats.fruits), 500], body: ['#ff6b6b', '#c81e3a'], out: '#5a0a1a', head: '#7ed957', shine: true },
  { id: 'gigante', name: 'Gigante', price: 0, lock: true, ch: ['Chegue a 60 de tamanho', () => Math.max(num(S.stats.maxLen), num(S.stats.maxFree)), 60], body: ['#b9a2ff', '#5a3fd1', '#241066'], out: '#12083a', glow: '#9b7bff' },
  { id: 'cacadora', name: 'Caçadora', price: 0, lock: true, ch: ['Derrote 50 cobras', () => num(S.stats.kills), 50], body: ['#2b2b2b', '#111111'], out: '#e0373a', head: '#e0373a', stripes: { p: 1.6, b: [[0.6, 0.85, '#e0373a']] } },
  { id: 'pirata', name: 'Pirata', price: 0, lock: true, ch: ['Pegue 10 baús no Caça ao tesouro', () => num(S.stats.chests), 10], body: ['#f5e6c8', '#c9a15a'], out: '#3a2410', head: '#2b2b33', stripes: { p: 1.4, b: [[0.5, 0.8, '#b3122b']] } },
  { id: 'eletrica', name: 'Elétrica', price: 0, lock: true, ch: ['Faça um combo ×8', () => num(S.stats.maxCombo), 8], body: ['#fff75e', '#ffc300'], out: '#1f3cff', glow: '#fff75e', stripes: { p: 2.0, b: [[0.9, 1.1, '#1f3cff']] } },
  { id: 'amiga', name: 'Amiga', price: 0, lock: true, ch: ['Jogue 5 partidas online', () => num(S.stats.online), 5], body: ['#7ef0d0', '#35b7c9', '#3a6fe0'], out: '#173a7a', shine: true },
  { id: 'lenda', name: 'Lenda', price: 0, lock: true, ch: ['Chegue ao nível 10', () => lvlInfo(S.xp).l, 10], body: ['#ffffff', '#ffe36b', '#ff8a1f', '#e0373a', '#7a4be0'], out: '#1a0f3a', shine: true, stars: true, glow: '#ffd34d' },
  { id: 'chefao', name: 'Chefão', price: 0, lock: true, ch: ['Derrote um chefão', () => num(S.stats.bosses), 1], body: ['#3a1620', '#12080c'], out: '#ffc93c', head: '#b3122b', glow: '#ff3b4f', stripes: { p: 2.2, b: [[0.8, 1.3, '#ffc93c']] } },
  { id: 'campea', name: 'Campeã', price: 0, lock: true, ch: ['Vença a Zona que fecha', () => num(S.stats.wins), 1], body: ['#ffffff', '#cfe9ff', '#7fc4ff'], out: '#1c5fa8', shine: true, glow: '#bfe6ff' }
];
// itens do passe: não entram na loja. pass: [temporada, trilha (f grátis, p paga), nível]
SKINS.push(
  { id: 'abacaxi', name: 'Abacaxi', body: ['#ffd84a', '#e8a317'], out: '#6b4300', head: '#4caf3a', stripes: { p: 1, b: [[0.4, 0.58, '#a8650a']] }, pass: ['t1', 'f', 10] },
  { id: 'picole', name: 'Picolé', body: ['#ff8fc0', '#ffc59a', '#fff3c4'], out: '#a8436f', shine: true, pass: ['t1', 'p', 1] },
  { id: 'tucano', name: 'Tucano', body: ['#23232c', '#101016'], out: '#05050a', head: '#ff8a1f', stripes: { p: 2.6, b: [[0.4, 1.0, '#ffffff'], [1.0, 1.2, '#ffd34d']] }, pass: ['t1', 'p', 7] },
  { id: 'onda', name: 'Onda', body: ['#c9f8ff', '#2fb4e8', '#0b5fb0'], out: '#063a70', shine: true, glow: '#8fe9ff', pass: ['t1', 'p', 13] },
  { id: 'solverao', name: 'Sol de verão', body: ['#fff7c2', '#ffc93c', '#ff7a1f', '#e0356b'], out: '#7a1840', shine: true, ember: true, glow: '#ffb03c', pass: ['t1', 'p', 20] },
  { id: 'bloco', name: 'Bloco de rua', body: ['#ff5fb0', '#ffd34d', '#3fd0ff'], out: '#4a1f6e', pass: ['t2', 'f', 10] },
  { id: 'frevo', name: 'Frevo', body: ['#ff3b4f'], out: '#5a0a1a', stripes: { p: 2.4, b: [[0.6, 1.2, '#ffd34d'], [1.2, 1.8, '#2f8fe0'], [1.8, 2.4, '#3fbf5a']] }, pass: ['t2', 'p', 1] },
  { id: 'serpentina', name: 'Serpentina', body: ['#ffffff'], out: '#7a2b8c', stripes: { p: 2, b: [[0.3, 0.6, '#ff5d73'], [0.9, 1.2, '#5fd4ff'], [1.5, 1.8, '#c38bff']] }, shine: true, pass: ['t2', 'p', 7] },
  { id: 'abrealas', name: 'Abre-alas', body: ['#fff0a6', '#e0a81c', '#8a2be2'], out: '#3a0f66', shine: true, glow: '#ffd34d', pass: ['t2', 'p', 13] },
  { id: 'bateria', name: 'Rainha da bateria', body: ['#ffffff', '#ffd34d', '#ff2bb0', '#6a1fd1'], out: '#2a0a4a', shine: true, stars: true, glow: '#ff7ae0', pass: ['t2', 'p', 20] }
);
const doPasse = L => { for (const o of L) if (o.pass) { o.price = 0; o.lock = true; o.ch = ['', () => S.owned.concat(S.trails, S.unl).includes(o.id) ? 1 : 0, 1]; } };
doPasse(SKINS);
SKINS.sort((a, b) => (a.lock ? 1e6 : a.price) - (b.lock ? 1e6 : b.price)); // loja em ordem de preço, especiais no fim
SKINS.push({ id: 'custom', name: 'Minha cobra', price: 0, custom: true, body: ['#86e86e', '#38a94c'], out: '#1c6a2c' });
function applyCustom() { // skin montada por quem joga: duas cores, contorno e padrão
  const c = S.custom || {}, sk = SKINS.find(s => s.id === 'custom'), ok = v => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
  sk.body = [ok(c.a) ? c.a : '#86e86e', ok(c.b) ? c.b : '#38a94c']; sk.out = ok(c.o) ? c.o : '#1c6a2c';
  delete sk.stripes; delete sk.shine; if (c.p === 1) sk.stripes = { p: 1.7, b: [[0.6, 1.1, sk.out]] }; if (c.p === 2) sk.shine = true;
  sk.rgb = sk.body.map(hexRgb);
}
for (const s of SKINS) s.rgb = s.body.map(hexRgb);
const skinById = id => SKINS.find(s => s.id === id) || SKINS[0];

const THEMES = [
  { id: 'jardim', name: 'Jardim', a: '#a9d95f', b: '#9fd055', edge: '#5d9a2b', house: ['#14482f', '#0a2c1f'], wall: '#8a949e', lit: '#b8c2cb', deco: 'flores' },
  { id: 'noite', name: 'Noite', a: '#1e2b3c', b: '#1a2635', edge: '#0b131d', house: ['#10203a', '#060d19'], wall: '#2e4d70', lit: '#5a93c8', deco: 'vagalumes', dark: true },
  { id: 'praia', name: 'Praia', a: '#f7e1aa', b: '#efd699', edge: '#c49b52', house: ['#1d6478', '#0e3846'], wall: '#9c8a74', lit: '#c8b59d', deco: 'conchas' },
  { id: 'lcd', name: 'Retrô LCD', a: '#9dbd12', b: '#95b410', edge: '#2f5f2f', house: ['#3b4037', '#1f231c'], wall: '#306230', lit: '#4b7f3b', deco: 'pontos' },
  { id: 'gelo', name: 'Gelo', a: '#e6f6ff', b: '#d8eefc', edge: '#86bde3', house: ['#174770', '#0b2743'], wall: '#9ccbea', lit: '#ffffff', deco: 'neve' },
  { id: 'espaco', name: 'Espaço', a: '#171437', b: '#141131', edge: '#06051a', house: ['#140d33', '#05031a'], wall: '#4d4189', lit: '#8f82e6', deco: 'estrelas', dark: true },
  { id: 'outono', name: 'Outono', a: '#e8b96a', b: '#e0ad5c', edge: '#a8642a', house: ['#5a2f14', '#2b1408'], wall: '#8a6a4a', lit: '#c8a57d', deco: 'flores', amb: 'gelo', ambCol: '#e0692a' },
  { id: 'doce', name: 'Doceria', a: '#ffd6ea', b: '#ffc8e2', edge: '#d877ae', house: ['#7a2b5c', '#3d1230'], wall: '#c78ad0', lit: '#ffe6f5', deco: 'flores', ambCol: '#ffffff' },
  { id: 'deserto', name: 'Deserto', a: '#f0c987', b: '#e9bf7a', edge: '#b5823f', house: ['#7a4a1e', '#3d220a'], wall: '#a8825a', lit: '#d9bd96', deco: 'conchas', amb: 'praia', ambCol: '#fff1cf' },
  { id: 'mar', name: 'Fundo do mar', a: '#2f86b0', b: '#2b7da5', edge: '#0f4563', house: ['#0b3350', '#041a2c'], wall: '#3f8f8a', lit: '#7fd6c8', deco: 'conchas', ambCol: '#d6f4ff' },
  { id: 'vulcao', name: 'Vulcão', a: '#3d1f1b', b: '#361a17', edge: '#120706', house: ['#3b0f0a', '#140403'], wall: '#6b3a2a', lit: '#ff8a4a', deco: 'estrelas', dark: true, ambCol: '#ff7a2a', ch: ['Derrote 3 chefões', () => num(S.stats.bosses), 3] },
  { id: 'neoncity', name: 'Cidade neon', a: '#1a1030', b: '#170d2b', edge: '#ff2bd6', fora: '#2a0b36', house: ['#12082a', '#050212'], wall: '#3cf5ff', lit: '#aefcff', deco: 'pontos', dark: true, amb: 'espaco', ambCol: '#ff7af0', ch: ['Chegue ao nível 5', () => lvlInfo(S.xp).l, 5] },
  { id: 'arena', name: 'Arena dourada', a: '#f3dc8a', b: '#ecd27a', edge: '#a8801c', house: ['#4a3608', '#211702'], wall: '#b8860b', lit: '#fff0a6', deco: 'estrelas', ambCol: '#ffffff', ch: ['Vença 3 vezes a Zona que fecha', () => num(S.stats.wins), 3] },
  { id: 'posol', name: 'Pôr do sol', a: '#ffb98a', b: '#ffad79', edge: '#a83a4a', house: ['#5a1f4a', '#250b2a'], wall: '#a8605a', lit: '#ffd9b0', deco: 'conchas', amb: 'praia', ambCol: '#fff1cf', pass: ['t1', 'p', 5] },
  { id: 'piscina', name: 'Piscina', a: '#86e4f2', b: '#7adceb', edge: '#1f7fa0', house: ['#0e5a78', '#062c3e'], wall: '#e9f6fa', lit: '#ffffff', deco: 'pontos', amb: 'mar', ambCol: '#ffffff', pass: ['t1', 'p', 15] },
  { id: 'avenida', name: 'Avenida', a: '#2a1240', b: '#250f39', edge: '#ffc93c', fora: '#3a1450', house: ['#1d0a30', '#0a0314'], wall: '#8a2be2', lit: '#ffd34d', deco: 'estrelas', dark: true, amb: 'espaco', ambCol: '#ffd34d', pass: ['t2', 'p', 5] },
  { id: 'salao', name: 'Baile de salão', a: '#ffe3f1', b: '#fbd6ea', edge: '#b03a8a', house: ['#5c1f66', '#2a0c33'], wall: '#c06ad0', lit: '#fff0c0', deco: 'flores', ambCol: '#ffd34d', pass: ['t2', 'p', 15] }
];
doPasse(THEMES);
const themeById = id => THEMES.find(t => t.id === id) || THEMES[0];

const ACHS = [
  { id: 'first', name: 'Primeira mordida', desc: 'Coma sua primeira fruta', goal: 1, coins: 10, p: s => s.fruits },
  { id: 'len20', name: 'Crescendo', desc: 'Chegue a 20 de tamanho', goal: 20, coins: 20, p: s => s.maxLen },
  { id: 'len50', name: 'Cobra gigante', desc: 'Chegue a 50 de tamanho', goal: 50, coins: 60, p: s => s.maxLen },
  { id: 'combo5', name: 'Combo mestre', desc: 'Faça um combo ×5', goal: 5, coins: 30, p: s => s.maxCombo },
  { id: 'pts1k', name: 'Mil pontos', desc: 'Faça 1.000 pontos numa partida', goal: 1000, coins: 40, p: s => s.maxScore },
  { id: 'pts5k', name: 'Lenda', desc: 'Faça 5.000 pontos numa partida', goal: 5000, coins: 120, p: s => s.maxScore },
  { id: 'kills3', name: 'Caçadora', desc: 'Derrote 3 cobras numa partida da Arena', goal: 3, coins: 60, p: s => s.maxKills },
  { id: 'tempo30', name: 'Contra o relógio', desc: 'Coma 30 frutas numa partida Contra o tempo', goal: 30, coins: 50, p: s => s.maxTempo },
  { id: 'free40', name: 'Sem limites', desc: 'Chegue a 40 de tamanho no Livre 360°', goal: 40, coins: 60, p: s => s.maxFree || 0 },
  { id: 'modes', name: 'Exploradora', desc: 'Jogue 7 modos diferentes', goal: 7, coins: 50, p: s => s.modes.length },
  { id: 'skins6', name: 'Colecionadora', desc: 'Tenha 6 skins', goal: 6, coins: 50, p: () => SKINS.filter(o => hasIt({ k: 'sk', o })).length },
  { id: 'gems10', name: 'Garimpeira', desc: 'Pegue 10 diamantes', goal: 10, coins: 40, p: s => s.gems },
  { id: 'surv3', name: 'Maratona', desc: 'Sobreviva 3 minutos numa partida', goal: 180, coins: 50, p: s => s.maxSurvive, f: v => Math.floor(v / 60) + ':' + String(Math.floor(v % 60)).padStart(2, '0') },
  { id: 'fuga1', name: 'Escapou!', desc: 'Passe da fase 1 do Fugitivo', goal: 1, coins: 30, p: s => num(s.fug) },
  { id: 'fuga5', name: 'Inalcançável', desc: 'Passe da fase 5 do Fugitivo', goal: 5, coins: 80, p: s => num(s.fug) },
  { id: 'power10', name: 'Poderosa', desc: 'Pegue 10 poderes', goal: 10, coins: 30, p: s => s.powers },
  { id: 'games25', name: 'Veterana', desc: 'Jogue 25 partidas', goal: 25, coins: 60, p: s => s.games }
];
const BOT_NAMES = ['Sucuri', 'Jiboia', 'Naja', 'Cascavel', 'Mamba', 'Píton', 'Jararaca', 'Surucucu'];
const FREE_NAMES = BOT_NAMES.concat(['Coral', 'Urutu', 'Caninana', 'Anaconda', 'Víbora', 'Cipó', 'Boipeva', 'Muçurana', 'Dormideira', 'Jararacuçu']);
const MISSIONS = [
  { id: 'fruits', txt: 'Coma 40 frutas', goal: 40, coins: 40 },
  { id: 'games', txt: 'Jogue 5 partidas', goal: 5, coins: 30 },
  { id: 'kills', txt: 'Derrote 4 cobras', goal: 4, coins: 50 },
  { id: 'score', txt: 'Faça 2.000 pontos numa partida', goal: 2000, coins: 50, max: true },
  { id: 'len', txt: 'Chegue a 30 de tamanho', goal: 30, coins: 40, max: true },
  { id: 'time', txt: 'Jogue por 5 minutos', goal: 300, coins: 40, f: s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0') },
  { id: 'powers', txt: 'Pegue 5 poderes', goal: 5, coins: 40 },
  { id: 'modes', txt: 'Jogue 3 modos diferentes', goal: 3, coins: 40 },
  { id: 'top3', txt: 'Fique entre as 3 últimas na Zona que fecha', goal: 1, coins: 60 },
  { id: 'gems', txt: 'Pegue 4 diamantes', goal: 4, coins: 40 },
  { id: 'combo', txt: 'Faça um combo ×5', goal: 5, coins: 30, max: true },
  { id: 'boss', txt: 'Derrote o Chefão no Livre 360°', goal: 1, coins: 80 }
];
// cenários custam moedas (o Jardim é de graça; os de desafio se ganham)
const THEME_PRICE = { noite: 60, praia: 60, lcd: 80, gelo: 80, outono: 80, doce: 100, deserto: 100, espaco: 120, mar: 120, vulcao: 150, neoncity: 180, arena: 200 };
for (const t of THEMES) t.price = t.ch || t.id === 'jardim' ? 0 : THEME_PRICE[t.id] || 100;
// loja: com moedas só as skins comuns (até 100) e os cenários; as raras, épicas e lendárias e todos os efeitos (rastros)
// são pagos com dinheiro de verdade, pelo Mercado Pago. PAY_URL é o endereço do servidor de pagamento (vazio: ainda não ligado)
const PAY_URL = 'https://snakeon-loja.oveelhafps.workers.dev';
const RANK_URL = 'https://snakeon-ranking.oveelhafps.workers.dev'; // servidor do ranking online. Vazio: só existe o ranking deste aparelho
const RECIBO_PUB = 'KDQA1QTcU_DwArfp4OoZhvQYW9ej8q9yYtYHvlztdPY.BguPNG6osk_-BsRuBDxiJ3nQ-1DwhdcaGi9tGBkD36A'; // chave pública que confere os recibos: x.y, como o servidor mostra em /chave. Vazia: nenhum item pago vale e nada é vendido
const SITE = 'https://www.snakeon.com.br/', CASA_VELHA = 'oveelhafps-bit.github.io'; // endereço oficial; o antigo continua no ar para quem já jogava lá
const PAY_SITE = SITE + 'jogar/'; // o jogo no site (a página inicial fica um nível acima)
// custo em moedas: três vezes o valor de tabela (o 'price' das skins também define a raridade e o preço em reais, por isso o custo fica à parte)
const COIN_X = 3;
for (const o of [...SKINS, ...THEMES]) o.custo = o.price * COIN_X;
const isPremium = (k, o) => k === 'sk' ? o.price > 100 && !o.lock && !o.custom : k === 'tr' ? o.price > 0 && !o.ch : k === 'ps';
const brlCents = (k, o) => k === 'ps' ? PASS_CENTS : k === 'sk' ? (o.price <= 200 ? 490 : o.price <= 300 ? 790 : 1290) : (o.price <= 100 ? 390 : o.price <= 200 ? 490 : o.price <= 300 ? 590 : 690);
const brl = c => 'R$ ' + (c / 100).toFixed(2).replace('.', ',');
// no aplicativo Android, item digital só pode ser vendido pelo Google Play: cada item pago é um produto cadastrado lá (skin_ouro, efeito_neve...).
// PLAY.list recebe do celular os produtos que existem e o preço de cada um; o que não está à venda nem aparece na loja
const PLAY = { list: {} };
const playId = (k, o) => ({ sk: 'skin_', tr: 'efeito_', ps: 'passe_' })[k] + o.id;
const onSale = (k, o) => !(APP || DISC) || !!PLAY.list[playId(k, o)];
const payPrice = (k, o) => APP ? String(PLAY.list[playId(k, o)] || '') : brl(brlCents(k, o));
const TRAILS = [
  { id: 'none', name: 'Sem efeito', price: 0, cols: [] },
  { id: 'brilho', name: 'Brilho', price: 120, cols: ['#ffffff', '#fff3a6', '#ffe066'] },
  { id: 'bolhas', name: 'Bolhas', price: 160, shape: 'ring', up: true, cols: ['#bdeaff', '#7fd4ff', '#ffffff'] },
  { id: 'fogo', name: 'Fogo', price: 220, up: true, cols: ['#ffd34d', '#ff8a1f', '#ff4d2e'] },
  { id: 'estrelas', name: 'Estrelas', price: 280, shape: 'star', cols: ['#ffd34d', '#fff0a6', '#ffffff'] },
  { id: 'arcoiris', name: 'Arco-íris', price: 360, cols: ['#ff5d73', '#ff9f1c', '#ffd34d', '#7ed957', '#5fd4ff', '#c38bff'] },
  { id: 'folhas', name: 'Folhas', price: 150, shape: 'leaf', cols: ['#7ed957', '#3fa34d', '#e0a02a', '#d9652a'] },
  { id: 'neve', name: 'Neve', price: 180, shape: 'flake', cols: ['#ffffff', '#dff3ff'] },
  { id: 'coracoes', name: 'Corações', price: 200, shape: 'heart', up: true, cols: ['#ff5d8f', '#ff8fb3', '#ffffff'] },
  { id: 'raios', name: 'Raios', price: 300, shape: 'bolt', cols: ['#fff75e', '#ffd34d', '#ffffff'] },
  { id: 'confete', name: 'Confete', price: 0, shape: 'square', cols: ['#ff5d73', '#ffd34d', '#7ed957', '#5fd4ff', '#c38bff'], ch: ['Cumpra as missões 3 dias seguidos', () => num(S.streak && S.streak.n), 3] },
  { id: 'chamaazul', name: 'Chama azul', price: 0, up: true, cols: ['#ffffff', '#7fd4ff', '#1f6fd1'], ch: ['Derrote 20 cobras numa partida do Livre 360°', () => num(S.stats.maxKillsFree), 20] },
  { id: 'coroas', name: 'Coroas', price: 0, shape: 'star', cols: ['#ffd34d', '#fff0a6'], ch: ['Ganhe um pódio online em 1º lugar', () => num(S.stats.podium), 1] }
];
TRAILS.push(
  { id: 'gotas', name: 'Gotinhas', up: true, cols: ['#bdeaff', '#7fd4ff', '#3fa8e8'], pass: ['t1', 'f', 5] },
  { id: 'marola', name: 'Marola', shape: 'ring', cols: ['#ffffff', '#7fe9ff', '#2fb4e8'], pass: ['t1', 'p', 3] },
  { id: 'petalas', name: 'Pétalas', shape: 'leaf', up: true, cols: ['#ff8fc0', '#ffc2dd', '#ffffff'], pass: ['t1', 'p', 10] },
  { id: 'raiosol', name: 'Raios de sol', shape: 'star', up: true, cols: ['#fff3a6', '#ffc93c', '#ff7a1f'], pass: ['t1', 'p', 18] },
  { id: 'papel', name: 'Papel picado', shape: 'square', cols: ['#ffc2dd', '#ffe9a6', '#c2f0ff', '#d9c8ff'], pass: ['t2', 'f', 5] },
  { id: 'fitas', name: 'Fitas', shape: 'ring', up: true, cols: ['#ff5d73', '#ffd34d', '#5fd4ff', '#c38bff'], pass: ['t2', 'p', 3] },
  { id: 'purpurina', name: 'Purpurina', shape: 'star', cols: ['#ff7ae0', '#ffd34d', '#ffffff', '#b38cff'], pass: ['t2', 'p', 10] },
  { id: 'luzes', name: 'Luzes da avenida', up: true, cols: ['#ffd34d', '#ff2bb0', '#3cf5ff'], pass: ['t2', 'p', 18] }
);
doPasse(TRAILS);
/* passe da temporada: trinta dias cada, a partir de 27 de dezembro de 2026. f: trilha grátis por nível; p: trilha paga, níveis 1 a 20. Número é moeda.
   O servidor de pagamento e o produto do Google Play (passe_t1, passe_t2...) usam as mesmas temporadas */
const PASS_INI = Date.UTC(2026, 11, 27), PASS_DIAS = 30, PASS_N = 20, PASS_LV = 600, PASS_MAX = 250, PASS_MIS = 100, PASS_TRES = 100, PASS_CENTS = 1990;
const PASSES = [
  { id: 't1', name: 'Verão', f: { 1: 50, 3: 50, 5: 'tr:gotas', 7: 60, 10: 'sk:abacaxi', 12: 70, 14: 70, 16: 80, 18: 80, 20: 150 }, p: ['sk:picole', 100, 'tr:marola', 100, 'th:posol', 100, 'sk:tucano', 120, 120, 'tr:petalas', 120, 120, 'sk:onda', 150, 'th:piscina', 150, 150, 'tr:raiosol', 200, 'sk:solverao'] },
  { id: 't2', name: 'Carnaval', f: { 1: 50, 3: 50, 5: 'tr:papel', 7: 60, 10: 'sk:bloco', 12: 70, 14: 70, 16: 80, 18: 80, 20: 150 }, p: ['sk:frevo', 100, 'tr:fitas', 100, 'th:avenida', 100, 'sk:serpentina', 120, 120, 'tr:purpurina', 120, 120, 'sk:abrealas', 150, 'th:salao', 150, 150, 'tr:luzes', 200, 'sk:bateria'] }
];
const chDone = o => !o.ch || o.ch[1]() >= o.ch[2];
const chTxt = o => o.pass ? `Passe ${(PASSES.find(t => t.id === o.pass[0]) || {}).name}, ${o.pass[1] === 'p' ? 'trilha paga' : 'grátis'}, nível ${o.pass[2]}` : o.ch ? `${o.ch[0]} (${fmt(Math.min(o.ch[1](), o.ch[2]))}/${fmt(o.ch[2])})` : '';
const trailById = id => TRAILS.find(t => t.id === id) || TRAILS[0];
const JSENS = { baixa: { dz: 0.32, turn: 4.0 }, media: { dz: 0.2, turn: 5.6 }, alta: { dz: 0.11, turn: 7.6 } };

// mapas do Labirinto: borda com portais no meio de cada lado + desenho interno
function mazeWalls(c, r, k) {
  const w = new Set(), add = (x, y) => { if (x >= 0 && y >= 0 && x < c && y < r) w.add(y * c + x); };
  const gx = Math.floor(c / 2), gy = Math.floor(r / 2);
  for (let x = 0; x < c; x++) { if (Math.abs(x - gx) > 1) { add(x, 0); add(x, r - 1); } }
  for (let y = 0; y < r; y++) { if (Math.abs(y - gy) > 1) { add(0, y); add(c - 1, y); } }
  const hl = (x0, x1, y) => { for (let x = x0; x <= x1; x++) add(x, y); };
  const vl = (x, y0, y1) => { for (let y = y0; y <= y1; y++) add(x, y); };
  const q = Math.round(c / 4), t3 = Math.round(r / 3);
  if (k === 0) { /* só a caixa com portais */ }
  else if (k === 1) { hl(q, c - 1 - q, gy); vl(gx, Math.round(r * 0.3), Math.round(r * 0.7)); for (let y = gy - 1; y <= gy + 1; y++) for (let x = gx - 1; x <= gx + 1; x++) w.delete(y * c + x); }
  else if (k === 2) { for (let y = 4; y < r - 4; y += 5) for (let x = 3; x < c - 3; x += 5) { add(x, y); add(x + 1, y); add(x, y + 1); add(x + 1, y + 1); } }
  else if (k === 3) { hl(3, q + 1, 3); vl(3, 3, t3 - 1); hl(c - q - 2, c - 4, 3); vl(c - 4, 3, t3 - 1); hl(3, q + 1, r - 4); vl(3, r - t3, r - 4); hl(c - q - 2, c - 4, r - 4); vl(c - 4, r - t3, r - 4); }
  else if (k === 4) { hl(3, c - 7, t3); hl(6, c - 4, r - 1 - t3); }
  else { hl(q, c - 1 - q, Math.round(r * 0.25)); hl(q, c - 1 - q, Math.round(r * 0.75) - 1); }
  return [...w];
}
const MAZE_COUNT = 6;

/* ---------- motor do jogo (lógica em passos fixos; o desenho interpola entre eles) ---------- */
let FQ = new Int32Array(0), FV = new Uint32Array(0), FST = 1;

function occInc(g, c, id) { g.occ[c]++; g.own[c] = id; }
function occDec(g, c) { if (g.occ[c] > 0) g.occ[c]--; }
function stepCell(g, c, d, wrap) {
  const C = g.cols, R = g.rows;
  let x = c % C + DIRS[d][0], y = (c / C | 0) + DIRS[d][1];
  if (x < 0 || y < 0 || x >= C || y >= R) { if (!wrap) return -1; x = (x + C) % C; y = (y + R) % R; }
  return y * C + x;
}
function dist(g, a, b) {
  const C = g.cols;
  let dx = Math.abs(a % C - b % C), dy = Math.abs((a / C | 0) - (b / C | 0));
  if (g.wrap) { dx = Math.min(dx, C - dx); dy = Math.min(dy, g.rows - dy); }
  return dx + dy;
}
function hasFood(g, c) { for (const f of g.foods) if (f.c === c) return true; return false; }
function foodAt(g, c) { for (let i = 0; i < g.foods.length; i++) if (g.foods[i].c === c) return i; return -1; }
const isFood = t => t === 'fruit' || t === 'gem' || t === 'pellet';

function makeSnake(id, bot, name, skin) {
  return { id, bot, name, skin, body: [], prev: [], dir: 0, q: [], grow: 0, alive: true, ghost: 0, respawn: 0, ang: 0, tailMoved: false, next: -1, blinkT: rnd(800, 4000), tongueT: rnd(1200, 3500), deadT: 0 };
}

function buildGrids(g) {
  const N = g.cols * g.rows;
  g.occ = new Uint8Array(N); g.own = new Uint8Array(N); g.wall = new Uint8Array(N); g.reach = new Uint8Array(N);
  for (const c of g.obst) g.wall[c] = 1;
  for (const s of g.snakes) if (s.alive) for (const c of s.body) occInc(g, c, s.id);
  computeReach(g);
}
function computeReach(g) {
  const N = g.cols * g.rows, r = g.reach;
  r.fill(0);
  if (!g.obst.length) { r.fill(1); return; }
  const p = g.snakes[0];
  let start = p && p.body.length ? p.body[0] : -1;
  if (start < 0 || g.wall[start]) for (let c = 0; c < N; c++) if (!g.wall[c]) { start = c; break; }
  if (start < 0) return;
  const q = [start]; r[start] = 1;
  while (q.length) {
    const c = q.pop();
    for (let d = 0; d < 4; d++) { const n = stepCell(g, c, d, g.wrap); if (n >= 0 && !r[n] && !g.wall[n]) { r[n] = 1; q.push(n); } }
  }
}

// procura um trecho reto livre: cabeça em (x,y) virada para d, corpo atrás, "ahead" casas livres na frente
function findRun(g, x0, y0, len, ahead, dirs) {
  const C = g.cols, R = g.rows, maxR = Math.max(C, R);
  for (let rad = 0; rad < maxR; rad++) {
    for (let dy = -rad; dy <= rad; dy++) for (let dx = -rad; dx <= rad; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== rad) continue;
      const x = x0 + dx, y = y0 + dy;
      for (const d of dirs) {
        let ok = true; const cells = [];
        for (let i = -ahead; i < len; i++) {
          const xx = x - DIRS[d][0] * i, yy = y - DIRS[d][1] * i;
          if (xx < 1 || yy < 1 || xx >= C - 1 || yy >= R - 1) { ok = false; break; }
          const c = yy * C + xx;
          if (g.wall[c] || g.occ[c] || hasFood(g, c)) { ok = false; break; }
          if (i >= 0) cells.push(c);
        }
        if (ok) return { cells, d };
      }
    }
  }
  return null;
}
function placeAt(g, s, run) {
  s.body = run.cells.slice(); s.prev = run.cells.slice(); s.dir = run.d; s.ang = DANG[run.d];
  s.q = []; s.grow = 0; s.alive = true; s.tailMoved = false;
  for (const c of s.body) occInc(g, c, s.id);
}
function spawnBot(g, s) {
  const p = g.snakes[0], h = p.alive && p !== s ? p.body[0] : -1;
  let run = null;
  for (let t = 0; t < 40 && !run; t++) {
    const x = rndi(2, g.cols - 3), y = rndi(2, g.rows - 3);
    if (h >= 0 && dist(g, y * g.cols + x, h) < 7) continue;
    run = findRun(g, x, y, 4, 4, [rndi(0, 3)]);
    if (run && run.cells.some(c => h >= 0 && dist(g, c, h) < 5)) run = null;
  }
  if (!run) run = findRun(g, rndi(2, g.cols - 3), rndi(2, g.rows - 3), 4, 3, [0, 1, 2, 3]);
  if (!run) { s.respawn = g.time + 1000; return; }
  placeAt(g, s, run);
  s.ghost = g.demo ? 0 : 1600;
}

function createGame(modeId, speed, cols, rows, opts) {
  opts = opts || {};
  const m = modeById(modeId);
  const g = {
    mode: m.id, speed, cols, rows, wrap: !!m.wrap, zen: !!m.zen, demo: !!opts.demo,
    obst: [], maze: -1, snakes: [], foods: [],
    score: 0, combo: 1, lastEat: -1e9, maxCombo: 1, fruits: 0, gems: 0, kills: 0, powers: 0, pellets: 0,
    time: 0, acc: 0, tickN: 0, cd: 0,
    state: opts.demo ? 'play' : 'ready',
    timeLeft: m.timer ? m.timer * 1000 : 0,
    fx: { slow: 0, magnet: 0, ghost: 0, double: 0 },
    nextPower: rnd(7000, 12000), nextClock: 5000,
    deathT: 0, cause: '', killerName: '', maxLen: 4, uid: 1,
    level: 1, prevBest: opts.demo ? 0 : (S.best[m.id] || 0), recShown: false, hit: null
  };
  if (m.maze) { g.maze = rndi(0, MAZE_COUNT - 1); g.obst = mazeWalls(cols, rows, g.maze); }
  g.snakes = [];
  buildGrids(g);
  const p = makeSnake(0, !!opts.demo, opts.demo ? 'Demo' : 'Você', opts.skin || S.skin);
  const px = Math.floor(cols * (m.duel ? 0.28 : 0.5)), py = Math.floor(rows * 0.62);
  if (m.duel) { g.duel = true; g.losers = []; p.name = 'Jogador 1'; }
  let run = findRun(g, px, py, 4, 5, [0]) || findRun(g, px, py, 4, 2, [0, 1, 2, 3]);
  if (!run) { g.obst = []; buildGrids(g); run = findRun(g, px, py, 4, 2, [0, 1, 2, 3]); }
  g.snakes.push(p);
  placeAt(g, p, run);
  if (m.duel) { // segundo jogador, do outro lado
    const q = makeSnake(1, false, 'Jogador 2', p.skin === 'coral' ? 'oceano' : 'coral'), qx = Math.floor(cols * 0.72);
    g.snakes.push(q); placeAt(g, q, findRun(g, qx, py, 4, 5, [0]) || findRun(g, qx, py, 4, 2, [0, 1, 2, 3]));
  }
  computeReach(g);
  const used = new Set([p.skin]);
  for (let i = 0; i < (m.bots || 0); i++) {
    const sk = pick(SKINS.filter(s => !used.has(s.id) && !s.square)); used.add(sk.id);
    const b = makeSnake(i + 1, true, BOT_NAMES[(i + rndi(0, 7)) % BOT_NAMES.length], sk.id);
    if (g.snakes.some(o => o.name === b.name)) b.name = BOT_NAMES[(BOT_NAMES.indexOf(b.name) + 3) % BOT_NAMES.length];
    g.snakes.push(b); spawnBot(g, b); b.ghost = 0;
  }
  maintainFood(g);
  return g;
}

function randomFree(g, minDist) {
  const N = g.cols * g.rows, p = g.snakes[0], h = p && p.alive ? p.body[0] : -1;
  for (let t = 0; t < 300; t++) {
    const c = Math.floor(Math.random() * N);
    if (g.wall[c] || g.occ[c] || !g.reach[c] || hasFood(g, c)) continue;
    if (h >= 0 && t < 200 && dist(g, c, h) < minDist) continue;
    return c;
  }
  for (let c = 0; c < N; c++) if (!g.wall[c] && !g.occ[c] && g.reach[c] && !hasFood(g, c)) return c;
  return -1;
}
function addFood(g, t, extra) {
  const c = extra && extra.c !== undefined ? extra.c : randomFree(g, 3);
  if (c < 0) return null;
  const f = { c, t, born: g.time, ttl: 0, v: rndi(0, 4), ph: rnd(0, 6.28), id: g.uid++ };
  if (extra) Object.assign(f, extra);
  g.foods.push(f);
  return f;
}
function maintainFood(g) {
  const m = modeById(g.mode);
  for (let i = g.foods.length - 1; i >= 0; i--) {
    const f = g.foods[i];
    if (f.ttl && g.time - f.born > f.ttl) { g.foods.splice(i, 1); fx('expire', { g, f }); }
  }
  let fr = 0, pw = 0, clk = 0;
  for (const f of g.foods) { if (f.t === 'fruit') fr++; else if (f.t === 'clock') clk++; else if (!isFood(f.t)) pw++; }
  for (; fr < m.fruits; fr++) if (!addFood(g, 'fruit')) break;
  if (g.demo) return;
  if (m.power && !pw && g.time >= g.nextPower) { const f = addFood(g, pick(['slow', 'magnet', 'ghost', 'double', 'shrink']), { ttl: 9000 }); if (f) fx('spawn', { g, f }); g.nextPower = g.time + rnd(12000, 19000); }
  if (m.timer && !clk && g.time >= g.nextClock) { const f = addFood(g, 'clock', { ttl: 6500 }); if (f) fx('spawn', { g, f }); g.nextClock = g.time + rnd(6000, 9000); }
}

function baseInterval(g) {
  if (g.demo) return 118;
  if (g.free) return 1000 / FSPEED[g.speed];
  const m = modeById(g.mode), sp = SPEEDS[g.speed];
  if (m.zen) return SPEEDS[0].start;
  if (m.timer) return sp.start * 0.88;
  let v = m.speedUp ? Math.max(sp.min, sp.start - sp.step * (g.fruits + g.gems + g.pellets * 0.3)) : sp.start;
  return m.bots ? v * 1.06 : v;
}
const curInterval = g => baseInterval(g) * (g.fx.slow > 0 ? 1.6 : 1);
const comboWindow = g => Math.max(1300, curInterval(g) * 22); // tempo para emendar o combo: umas 22 casas de caminho
function addScore(g, base) {
  const pts = Math.round(base * g.combo * SPEEDS[g.speed].mult * (g.fx.double > 0 ? 2 : 1));
  g.score += pts;
  return pts;
}

function tick(g) {
  g.tickN++;
  const sn = g.snakes, P = sn[0];
  for (const s of sn) {
    if (!s.alive) continue;
    s.prev = s.body.slice();
    if (s.bot) s.dir = aiDir(g, s);
    else if (s.q.length) s.dir = s.q.shift();
    s.gh = s.ghost > 0 || (!s.bot && g.fx.ghost > 0);
    s.next = stepCell(g, s.body[0], s.dir, g.wrap || s.gh);
    s.keep = s.grow > 0; s.dies = false; s.killer = -1; s.cause = ''; s.ev = false;
  }
  for (const s of sn) if (s.alive && !s.keep) occDec(g, s.body[s.body.length - 1]);
  for (const s of sn) {
    if (!s.alive) continue;
    const n = s.next;
    if (n < 0) { s.dies = true; s.cause = 'parede'; }
    else if (s.gh) { /* atravessa tudo */ }
    else if (g.wall[n]) { s.dies = true; s.cause = 'muro'; }
    else if (g.occ[n] > 0) { s.dies = true; s.killer = g.own[n]; s.cause = g.own[n] === s.id ? 'rabo' : 'cobra'; }
  }
  for (let i = 0; i < sn.length; i++) for (let j = i + 1; j < sn.length; j++) {
    const a = sn[i], b = sn[j];
    if (!a.alive || !b.alive || a.next < 0 || a.next !== b.next || a.gh || b.gh) continue;
    const la = a.body.length, lb = b.body.length;
    if (la >= lb) { b.dies = true; b.killer = a.id; b.cause = 'cobra'; }
    if (lb >= la) { a.dies = true; a.killer = b.id; a.cause = 'cobra'; }
  }
  for (const s of sn) {
    if (!s.alive) continue;
    if (s.dies && g.zen && !s.bot && s.cause === 'rabo') { zenCut(g, s, s.next); s.dies = false; }
    if (s.dies) { if (!s.keep) occInc(g, s.body[s.body.length - 1], s.id); killSnake(g, s); continue; }
    if (!s.keep) { s.body.pop(); s.tailMoved = true; } else { if (s.grow > 0) s.grow--; s.tailMoved = false; }
    s.body.unshift(s.next); occInc(g, s.next, s.id); s.mv = g.tickN;
    const fi = foodAt(g, s.next);
    if (fi >= 0) { eat(g, s, fi); s.ev = true; }
    if (!s.bot && !g.demo && s.body.length > 1) {
      const a = s.body[1], b = s.body[0];
      if (Math.abs(a % g.cols - b % g.cols) > 1 || Math.abs((a / g.cols | 0) - (b / g.cols | 0)) > 1) fx('portal', { g, a, b });
    }
  }
  if (P.alive && !P.bot && g.fx.magnet > 0) magnetPull(g, P);
  if (P.alive) g.maxLen = Math.max(g.maxLen, P.body.length);
}

function zenCut(g, s, n) {
  const b = s.body, k = b.indexOf(n), last = b.length - 1;
  if (k < 1) return;
  for (let i = k; i <= last; i++) { if (i === last && !s.keep) continue; occDec(g, b[i]); }
  fx('cut', { g, s, cells: b.slice(k) });
  b.length = k; s.keep = true; s.grow = 0; s.ev = true;
}
function shrinkSnake(g, s, n) {
  const cut = [];
  for (let i = 0; i < n && s.body.length > 3; i++) { const c = s.body.pop(); occDec(g, c); cut.push(c); }
  s.tailMoved = false; s.grow = 0;
  fx('cut', { g, s, cells: cut });
}
function magnetPull(g, p) {
  const C = g.cols, R = g.rows, h = p.body[0], hx = h % C, hy = h / C | 0;
  for (const f of g.foods) {
    if (!isFood(f.t)) continue;
    let dx = hx - f.c % C, dy = hy - (f.c / C | 0);
    if (g.wrap) { if (dx > C / 2) dx -= C; else if (dx < -C / 2) dx += C; if (dy > R / 2) dy -= R; else if (dy < -R / 2) dy += R; }
    const md = Math.abs(dx) + Math.abs(dy);
    if (md > 6 || md === 0) continue;
    const d = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0);
    const n = stepCell(g, f.c, d, g.wrap);
    if (n < 0 || g.wall[n] || hasFood(g, n)) continue;
    if (n === h) { f.pc = f.c; f.c = n; eat(g, p, g.foods.indexOf(f)); p.ev = true; return; }
    if (g.occ[n]) continue;
    f.pc = f.c; f.mt = g.time; f.c = n;
  }
}

function eat(g, s, fi) {
  const f = g.foods[fi];
  g.foods.splice(fi, 1);
  const pl = !s.bot && !g.demo, t = f.t;
  if (isFood(t)) {
    s.grow += 1;
    if (!pl) { fx('boteat', { g, f, s }); return; }
    g.combo = g.time - g.lastEat <= comboWindow(g) ? Math.min(5, g.combo + 1) : 1;
    g.lastEat = g.time; g.maxCombo = Math.max(g.maxCombo, g.combo);
    const pts = addScore(g, t === 'gem' ? 50 : t === 'pellet' ? 5 : 10);
    if (t === 'fruit') {
      g.fruits++;
      if (!g.foods.some(x => x.t === 'gem') && Math.random() < 0.13) addFood(g, 'gem', { ttl: 6500 });
      const lv = 1 + Math.floor(g.fruits / 8);
      if (modeById(g.mode).speedUp && lv > (g.level || 1)) { g.level = lv; fx('level', { g, lv }); }
    }
    else if (t === 'gem') g.gems++;
    else g.pellets++;
    fx('eat', { g, f, s, pts, combo: g.combo });
  } else if (pl) {
    g.powers++;
    if (t === 'clock') g.timeLeft += 5000;
    else if (t === 'shrink') shrinkSnake(g, s, 4);
    else g.fx[t] = POWER_MS[t];
    fx('power', { g, f, s });
  }
}

function killSnake(g, s) {
  s.alive = false; s.deadT = g.time;
  for (const c of s.body) occDec(g, c);
  if (s.bot) {
    const col = skinById(s.skin).body[0];
    for (let i = 0; i < s.body.length; i += 2) {
      const c = s.body[i];
      if (!g.wall[c] && !g.occ[c] && !hasFood(g, c) && g.foods.length < 70) addFood(g, 'pellet', { c, ttl: rnd(12000, 16000), col });
    }
    s.respawn = g.time + (g.demo ? 1500 : 3500);
    const byPlayer = !g.demo && s.killer === 0 && g.snakes[0].alive;
    if (byPlayer) g.kills++;
    fx('botdie', { g, s, byPlayer, pts: byPlayer ? addScore(g, 100) : 0 });
  } else {
    if (g.duel) { g.losers.push(s.id); s.why = s.cause; }
    const k = g.snakes.find(o => o.id === s.killer);
    g.killerName = k && k !== s ? k.name : '';
    g.hit = { c: s.next, from: s.body[0], d: s.dir };
    endGame(g, s.cause);
  }
}
// curva logo depois de passar de casa: vale para a casa que acabou de passar (resposta mais rápida ao dedo)
function tryRetroTurn(g, p, d) {
  if (!g.tickN || p.mv !== g.tickN || p.rt === g.tickN || p.ev || g.fx.ghost > 0 || p.ghost > 0 || p.body.length < 3) return false;
  const h0 = p.body[1], h1 = p.body[0], n = stepCell(g, h0, d, g.wrap);
  if (n < 0 || n === h1 || g.wall[n] || g.occ[n] > 0 || hasFood(g, n)) return false;
  occDec(g, h1); occInc(g, n, p.id);
  p.body[0] = n; p.dir = d; p.rt = g.tickN;
  return true;
}
function endGame(g, cause) {
  if (g.state === 'dying' || g.state === 'over') return;
  g.state = 'dying'; g.deathT = g.time; g.cause = cause;
  fx('end', { g, cause });
}

// IA das cobras robôs: vai atrás da comida mais perto, evita becos (flood fill) e cabeças rivais
function flood(g, start, limit) {
  const N = g.cols * g.rows;
  if (FQ.length < N) { FQ = new Int32Array(N); FV = new Uint32Array(N); FST = 1; }
  FST++;
  let h = 0, t = 0, cnt = 0;
  FQ[t++] = start; FV[start] = FST;
  while (h < t && cnt < limit) {
    const c = FQ[h++]; cnt++;
    for (let d = 0; d < 4; d++) {
      const n = stepCell(g, c, d, g.wrap);
      if (n >= 0 && FV[n] !== FST && !g.wall[n] && g.occ[n] === 0) { FV[n] = FST; FQ[t++] = n; }
    }
  }
  return cnt;
}
function aiDir(g, s) {
  const head = s.body[0], gh = s.ghost > 0;
  let target = -1, bd = 1e9;
  for (const f of g.foods) {
    if (!isFood(f.t)) continue;
    const d = dist(g, head, f.c) - (f.t === 'gem' ? 3 : 0);
    if (d < bd) { bd = d; target = f.c; }
  }
  const mistake = !g.demo && Math.random() < [0.07, 0.035, 0.015][g.speed];
  let best = s.dir, bs = -1e12;
  for (const d of [s.dir, (s.dir + 3) % 4, (s.dir + 1) % 4]) {
    const n = stepCell(g, head, d, g.wrap || gh);
    let sc;
    if (n < 0 || (!gh && (g.wall[n] || g.occ[n] > 0))) sc = -1e9 + Math.random();
    else {
      const need = s.body.length + 3, space = flood(g, n, need * 2);
      sc = target >= 0 ? -dist(g, n, target) * 2 : 0;
      if (space < need) sc -= 1000 - space * 8;
      for (const o of g.snakes) if (o !== s && o.alive && dist(g, n, o.body[0]) <= 1) sc -= 45;
      if (d === s.dir) sc += 0.6;
      sc += Math.random() * (mistake ? 40 : 1.4);
    }
    if (sc > bs) { bs = sc; best = d; }
  }
  return best;
}

function update(g, dt) {
  if (g.state === 'play') {
    g.time += dt;
    for (const k in g.fx) if (g.fx[k] > 0) g.fx[k] = Math.max(0, g.fx[k] - dt);
    for (const s of g.snakes) if (s.ghost > 0) s.ghost = Math.max(0, s.ghost - dt);
    if (g.timeLeft > 0) {
      const before = g.timeLeft;
      g.timeLeft = Math.max(0, g.timeLeft - dt);
      if (g.timeLeft > 0 && g.timeLeft < 5500 && Math.ceil(g.timeLeft / 1000) !== Math.ceil(before / 1000)) fx('tick', { g });
      if (g.timeLeft <= 0) { endGame(g, 'tempo'); return; }
    }
    if (g.combo > 1 && g.time - g.lastEat > comboWindow(g)) g.combo = 1;
    g.acc += dt;
    let n = 0;
    while (g.state === 'play') {
      const iv = curInterval(g);
      if (g.acc < iv) break;
      g.acc -= iv; tick(g);
      if (++n > 4) { g.acc = 0; break; }
    }
    for (const s of g.snakes) if (s.bot && !s.alive && g.time >= s.respawn) spawnBot(g, s);
    maintainFood(g);
  } else if (g.state === 'dying') {
    g.time += dt;
    if (g.time - g.deathT > (g.cause === 'tempo' || g.cause === 'fim' ? 650 : 1350)) { g.state = 'over'; if (!g.demo) finishGame(g); }
  } else if (g.state === 'countdown') {
    g.cd -= dt;
    if (g.cd <= 0) { g.cd = 0; g.state = 'play'; }
  }
}

function serializeGame(g) {
  const o = {};
  for (const k in g) if (!(g[k] instanceof Uint8Array)) o[k] = g[k];
  return JSON.parse(JSON.stringify(o));
}
function restoreGame(o) {
  if (!o || !Array.isArray(o.snakes) || !o.snakes.length || !o.cols || !o.rows) return null;
  if (!!o.free !== !!modeById(o.mode).free) return null; // partida guardada de quando o modo ainda era em grade
  if (o.free) { if (!o.cam || !o.snakes.every(s => Array.isArray(s.pts))) return null; FW = o.cols; FH = o.rows; if (!Array.isArray(o.z)) o.z = [0, 0, FW, FH]; if (typeof o.nextBoss !== 'number') o.nextBoss = 1e15; for (const s of o.snakes) if (s.respawn == null) s.respawn = 1e15; return o; }
  const g = o;
  buildGrids(g);
  return g;
}

/* ---------- tela, tabuleiro e sprites ---------- */
const cv = $('#cv'), ctx = cv.getContext('2d'), bgc = $('#bg'), bgx = bgc.getContext('2d');
let W = 0, H = 0, VW = 0, VH = 0, OX = 0, OY = 0, ROTA = 0, LAND = false, OKEY = '', DPR = 1, SA = { t: 0, r: 0, b: 0, l: 0 };
const COARSE = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
const L = { bx: 0, by: 0, bw: 0, bh: 0, cell: 24, pad: 0 };
let boardC = null, boardKey = '', SPR = {}, sprKey = '';

function roundRect(c, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function readSafe() {
  const cs = getComputedStyle($('#probe'));
  SA = { t: parseFloat(cs.paddingTop) || 0, r: parseFloat(cs.paddingRight) || 0, b: parseFloat(cs.paddingBottom) || 0, l: parseFloat(cs.paddingLeft) || 0 };
}
function stickR() { return Math.round(clamp(Math.min(W, H) * 0.17, 52, 72)); }
let PERFQ = 0; // qualidade automática: cai um degrau quando o aparelho não dá conta de 60 quadros
let AREA_DUEL = false; // Duelo: dois joysticks fixos, um para cada jogador
function stickWanted(free) { return AREA_DUEL || (!!S.set.joyfix && (free ? S.set.fctl === 'joy' : S.set.ctrl === 'joy')); }
function stickClamp(cx, cy, r) { // dentro da tela e abaixo do placar; em pé, na metade de baixo; deitado, nas laterais
  const m = 8 + r * 0.22, top = $('#hud').offsetHeight + 8 + r, bot = Math.max(top, H - SA.b - m - r); // m: cabe o anel do turbo
  cx = clamp(cx, SA.l + m + r, Math.max(SA.l + m + r, W - SA.r - m - r));
  cy = clamp(cy, LAND ? top : Math.min(bot, Math.max(top, H * 0.55)), bot);
  if (LAND && cx > W * 0.3 && cx < W * 0.7) cx = cx < W / 2 ? W * 0.3 : W * 0.7;
  return [cx, cy];
}
function stickGeom2() { // jogador 2: deitado, no canto direito; em pé, em cima (ele joga do outro lado do celular)
  const r = stickR();
  return LAND ? { cx: W - SA.r - 22 - r, cy: H - SA.b - 14 - r, r } : { cx: W / 2, cy: $('#hud').offsetHeight + 12 + r, r };
}
function stickGeom() {
  if (AREA_DUEL) { const r = stickR(); return { cx: LAND ? SA.l + 22 + r : W / 2, cy: H - SA.b - 14 - r, r }; }
  const r = Math.round(stickR() * (S.set.jsz || 1)), px = LAND ? S.set.jlx : S.set.jpx, py = LAND ? S.set.jly : S.set.jpy;
  const [cx, cy] = px >= 0 && py >= 0 ? stickClamp(px * W, py * H, r) : stickClamp(SA.l + 22 + r, H - SA.b - 14 - r, r);
  return { cx, cy, r };
}
// mapas que cabem inteiros na tela (Arena, Sem bordas, Zen): tudo abaixo do placar, com o joystick por cima
function fitRect() { const top = Math.max(64, $('#hud').offsetHeight) + (LAND ? 12 : 8), l = Math.max(10, SA.l + 6), r = Math.max(10, SA.r + 6); return { x: l, y: top, w: Math.max(100, W - l - r), h: Math.max(100, H - top - SA.b - 12) }; }
function gameArea() {
  let top = $('#hud').offsetHeight + (LAND ? 12 : 6);
  const free = G && G.free, dp = S.set.ctrl === 'dpad' && !free && !AREA_DUEL, stk = stickWanted(free);
  if (free && !AREA_DUEL) return G.fit ? fitRect() : { x: 0, y: 0, w: W, h: H }; // modos livres: o mapa ocupa a tela toda e os controles ficam por cima
  if (AREA_DUEL && !LAND) top += 2 * stickR() + 22;
  let left = Math.max(10, SA.l + 6), right = Math.max(10, SA.r + 6), bottom = SA.b + 12;
  if (LAND) { // deitado: placar em cima; setas ou joystick numa lateral, turbo na outra
    bottom = SA.b + 10;
    let sl = false, sr = false;
    if (dp) { if (S.set.hand === 'esq') left = Math.max(left, SA.l + 222); else right = Math.max(right, SA.r + 222); }
    else if (stk && !AREA_DUEL && S.set.bigboard) { }
    else if (stk) { const g = stickGeom(); if (g.cx < W / 2) { left = Math.max(left, g.cx + g.r + 16); sl = true; } else { right = Math.max(right, W - g.cx + g.r + 16); sr = true; } }
    if (AREA_DUEL) right = Math.max(right, 2 * stickR() + 38 + SA.r);
    if (free) { if (!sl) left = Math.max(left, SA.l + 100); if (!sr) right = Math.max(right, SA.r + 100); }
  } else if (dp) bottom = SA.b + 128 + 26;
  else if (stk && !AREA_DUEL && S.set.bigboard) bottom = SA.b + (S.set.onehand ? 70 : 12);
  else if (stk) { const g = stickGeom(); bottom = H - (g.cy - g.r) + 14; }
  else bottom = SA.b + (free || S.set.onehand ? 70 : 12);
  return { x: left, y: top, w: Math.max(100, W - left - right), h: Math.max(100, H - top - bottom) };
}
function chooseGrid(big) {
  const a = gameArea(), k = LAND ? (big ? 17 : 14) : (big ? 21 : 17);
  const cell = clamp(Math.min(a.w, a.h) / k, 14, 36);
  return { cols: clamp(Math.floor(a.w / cell), 10, 44), rows: clamp(Math.floor(a.h / cell), 10, 44) };
}
function demoGrid() {
  const cell = clamp(Math.min(W, H) / 12, 26, 44);
  return { cols: Math.ceil(W / cell), rows: Math.ceil(H / cell), cell };
}
function layout() {
  if (G && G.free) { layoutFree(); return; }
  if (G) {
    const a = gameArea();
    const cell = Math.floor(Math.min(a.w / G.cols, a.h / G.rows) * DPR) / DPR;
    L.cell = cell; L.bw = cell * G.cols; L.bh = cell * G.rows;
    L.bx = Math.round((a.x + (a.w - L.bw) / 2) * DPR) / DPR;
    L.by = Math.round((a.y + (a.h - L.bh) / 2) * DPR) / DPR;
  } else if (D) {
    const cell = Math.max(W / D.cols, H / D.rows);
    L.cell = cell; L.bw = cell * D.cols; L.bh = cell * D.rows;
    L.bx = (W - L.bw) / 2; L.by = (H - L.bh) / 2;
  }
}
/* ---------- em pé ou deitado ---------- */
// Automática segue o formato da tela; Em pé e Deitada valem mesmo com o celular virado ou com a rotação travada.
// Numa partida em grade já começada, o formato fica preso até ela acabar (o tabuleiro foi feito para ele).
function autoLand() { return VW > VH * 1.2; }
function wantLand() { const o = APP ? 'auto' : S.set.orient; return o === 'land' ? true : o === 'port' ? false : autoLand(); }
function readyState(g) { return g.state === 'ready' || (g.state === 'paused' && g.pausedFrom === 'ready'); }
function gameLocked() { return !!(G && !G.free && typeof G.land === 'boolean' && !readyState(G)); }
function devRot() { // desfaz o giro do sistema quando o celular está de lado e a pessoa quer o jogo em pé
  let a = 90;
  try { const so = window.screen && window.screen.orientation; if (so && typeof so.angle === 'number') a = so.angle; else if (typeof window.orientation === 'number') a = window.orientation; } catch (e) { }
  a = ((a % 360) + 360) % 360;
  return a === 270 ? 90 : -90;
}
function orient() {
  const land = gameLocked() ? G.land : wantLand(), vLand = VW > VH, phone = COARSE && Math.min(VW, VH) < 560;
  if (land) {
    if (!vLand && COARSE) return { land, rot: S.set.oside === 'dir' ? -90 : 90, cw: VH, ch: VW }; // gira a tela inteira
    if (!vLand) return { land, rot: 0, cw: VW, ch: Math.min(VH, Math.round(VW / 1.6)) };
    return { land, rot: 0, cw: Math.min(VW, Math.round(VH * 2.4)), ch: VH };
  }
  if (vLand && phone) return { land, rot: devRot(), cw: VH, ch: VW };
  return { land, rot: 0, cw: Math.min(VW, Math.round(VH * 0.7)), ch: VH };
}
function reorient() { const o = orient(); if (o.land !== LAND || o.rot !== ROTA || o.cw !== W || o.ch !== H) resize(); }
function lp(e) { // ponto do dedo na tela do jogo, que pode estar girada
  const x = e.clientX, y = e.clientY;
  if (!ROTA) return { x: x - OX, y: y - OY };
  const ux = x - VW / 2, uy = y - VH / 2;
  return ROTA === 90 ? { x: W / 2 + uy, y: H / 2 - ux } : { x: W / 2 - uy, y: H / 2 + ux };
}
let UZ = 1;
function resize() {
  VW = window.innerWidth; VH = window.innerHeight;
  const o = orient(), key = o.land + ':' + o.rot, changed = OKEY && key !== OKEY;
  OKEY = key; LAND = o.land; ROTA = o.rot; W = o.cw; H = o.ch;
  OX = Math.round((VW - W) / 2); OY = Math.round((VH - H) / 2);
  const rs = document.documentElement.style, bc = document.body.classList;
  rs.setProperty('--sw', W + 'px'); rs.setProperty('--sh', H + 'px');
  rs.setProperty('--sx', OX + 'px'); rs.setProperty('--sy', OY + 'px');
  rs.setProperty('--st', ROTA ? 'rotate(' + ROTA + 'deg)' : 'translateZ(0)');
  bc.toggle('land', LAND); bc.toggle('rot', !!ROTA); bc.toggle('r90', ROTA === 90); bc.toggle('rm90', ROTA === -90);
  bc.toggle('framed', !ROTA && (W < VW - 2 || H < VH - 2));
  bc.toggle('short', H < 700); bc.toggle('tiny', H < (LAND ? 600 : W < 340 ? 690 : 636)); bc.toggle('fina', !LAND && W < 372); const larga = LAND && W >= 1000 && H >= 600; bc.toggle('wide', larga); bc.toggle('lowh', H < 440 || (LAND && !larga && H < 640)); bc.toggle('lowm', LAND && !larga && H >= 440 && H < 640); bc.toggle('lowb', H < 380); bc.toggle('curta', LAND && W < 740); bc.toggle('curta2', LAND && W < 620); // celular deitado (até os maiores, com 440 de altura) usa o menu compacto
  const mz = !larga ? 1 : H < 730 ? H / 730 : clamp(Math.min(W / 1366, H / 768), 1, 1.6); UZ = Math.max(1, mz); rs.setProperty('--z', mz.toFixed(3)); rs.setProperty('--shz', (H / mz).toFixed(1) + 'px'); rs.setProperty('--swz', (W / mz).toFixed(1) + 'px'); // janela baixa no notebook: o menu encolhe para caber if (UZ === 1 && Math.min(W, H) >= 600) UZ = 1.2; // telas grandes: ranking, mapinha e menu crescem junto
  DPR = Math.min(window.devicePixelRatio || 1, S.set.eco ? 1.5 : [3, 2, 1.5][PERFQ]);
  cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
  bgc.width = Math.round(VW * DPR); bgc.height = Math.round(VH * DPR);
  readSafe();
  if (!G && D) { const dg = demoGrid(); if (Math.abs(dg.cols - D.cols) > 1 || Math.abs(dg.rows - D.rows) > 1) startDemo(); }
  if (G) syncBars();
  layout();
  boardKey = '';
  drawHouse();
  if (G && changed) {
    if (typeof JE !== 'undefined' && JE) closeStickEditor();
    if (readyState(G) && G.land !== LAND) setTimeout(() => { if (G && readyState(G) && G.land !== LAND) startGame(G.mode); }, 0); // nem começou: refaz no formato novo
    else if (G.state === 'play' || G.state === 'countdown') pauseGame();
  }
  if (G && $('#hint').classList.contains('on')) placeHint();
  if (!G) cabeTopo();
}

function drawHouse() {
  const th = themeById(S.theme), c = bgx;
  c.setTransform(DPR, 0, 0, DPR, 0, 0);
  const gr = c.createLinearGradient(0, 0, 0, VH);
  gr.addColorStop(0, th.house[0]); gr.addColorStop(1, th.house[1]);
  c.fillStyle = gr; c.fillRect(0, 0, VW, VH);
  const r = seeded(11), nl = Math.round(30 * Math.max(1, VW / Math.max(W, 1)));
  for (let i = 0; i < nl; i++) {
    const x = r() * VW, y = r() * VH, s = 16 + r() * 50;
    c.save(); c.translate(x, y); c.rotate(r() * 6.28);
    c.fillStyle = `rgba(255,255,255,${0.025 + r() * 0.04})`;
    c.beginPath(); c.moveTo(0, -s); c.quadraticCurveTo(s * 0.62, 0, 0, s); c.quadraticCurveTo(-s * 0.62, 0, 0, -s); c.fill();
    c.restore();
  }
  const rg = c.createRadialGradient(VW / 2, -VH * 0.1, 0, VW / 2, -VH * 0.1, Math.max(VW, VH) * 0.8);
  rg.addColorStop(0, 'rgba(255,255,255,.12)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = rg; c.fillRect(0, 0, VW, VH);
  document.documentElement.style.setProperty('--h1', th.house[0]);
  document.documentElement.style.setProperty('--h2', th.house[1]);
  const mt = document.querySelector('meta[name=theme-color]'); if (mt) mt.content = th.house[0];
}

// desenha o tabuleiro (xadrez, enfeites, grade, muros) em qualquer contexto
function drawBoardTo(c, ox, oy, cell, g, th, framed) {
  const C = g.cols, R = g.rows, bw = C * cell, bh = R * cell, rad = framed ? Math.min(cell * 0.55, 14) : 0;
  if (framed) {
    const p = Math.round(cell * 0.3 + 5);
    c.fillStyle = 'rgba(0,0,0,.3)'; roundRect(c, ox - p, oy - p + 5, bw + 2 * p, bh + 2 * p, rad + p * 0.7); c.fill();
    c.fillStyle = th.edge; roundRect(c, ox - p, oy - p, bw + 2 * p, bh + 2 * p, rad + p * 0.7); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.16)'; c.lineWidth = 2; roundRect(c, ox - p + 1.5, oy - p + 1.5, bw + 2 * p - 3, bh + 2 * p - 3, rad + p * 0.6); c.stroke();
  }
  c.save();
  roundRect(c, ox, oy, bw, bh, rad); c.clip();
  c.fillStyle = th.a; c.fillRect(ox, oy, bw, bh);
  c.fillStyle = th.b;
  for (let y = 0; y < R; y++) for (let x = (y & 1); x < C; x += 2) c.fillRect(ox + x * cell, oy + y * cell, cell, cell);
  const r = seeded(C * 131 + R * 7 + th.id.length);
  const n = Math.round(C * R * 0.06);
  for (let i = 0; i < n; i++) {
    const x = ox + (Math.floor(r() * C) + 0.2 + r() * 0.6) * cell, y = oy + (Math.floor(r() * R) + 0.2 + r() * 0.6) * cell, k = r();
    if (th.deco === 'flores') {
      if (k < 0.55) { c.strokeStyle = 'rgba(70,130,30,.45)'; c.lineWidth = Math.max(1, cell * 0.05); c.beginPath(); for (let j = -1; j <= 1; j++) { c.moveTo(x + j * cell * 0.08, y + cell * 0.1); c.lineTo(x + j * cell * 0.16, y - cell * 0.12); } c.stroke(); }
      else { const col = k < 0.8 ? 'rgba(255,255,255,.8)' : 'rgba(255,214,90,.85)'; c.fillStyle = col; for (let j = 0; j < 5; j++) { const a = j * 1.2566; c.beginPath(); c.arc(x + Math.cos(a) * cell * 0.07, y + Math.sin(a) * cell * 0.07, cell * 0.055, 0, 6.283); c.fill(); } c.fillStyle = '#f2a81d'; c.beginPath(); c.arc(x, y, cell * 0.04, 0, 6.283); c.fill(); }
    } else if (th.deco === 'estrelas' || th.deco === 'vagalumes') {
      c.fillStyle = th.deco === 'vagalumes' ? `rgba(200,255,120,${0.2 + k * 0.4})` : `rgba(255,255,255,${0.25 + k * 0.6})`;
      c.beginPath(); c.arc(x, y, cell * (0.02 + k * 0.035), 0, 6.283); c.fill();
    } else if (th.deco === 'conchas') {
      c.fillStyle = k < 0.5 ? 'rgba(190,150,90,.35)' : 'rgba(255,255,255,.55)';
      c.beginPath(); c.ellipse(x, y, cell * 0.06, cell * 0.045, k * 3, 0, 6.283); c.fill();
    } else if (th.deco === 'neve') {
      c.strokeStyle = 'rgba(140,190,230,.55)'; c.lineWidth = Math.max(1, cell * 0.035);
      c.beginPath(); for (let j = 0; j < 3; j++) { const a = j * 1.047; c.moveTo(x - Math.cos(a) * cell * 0.08, y - Math.sin(a) * cell * 0.08); c.lineTo(x + Math.cos(a) * cell * 0.08, y + Math.sin(a) * cell * 0.08); } c.stroke();
    }
  }
  if (th.deco === 'pontos') { c.fillStyle = 'rgba(48,98,48,.18)'; for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) c.fillRect(ox + x * cell + cell * 0.45, oy + y * cell + cell * 0.45, cell * 0.1, cell * 0.1); }
  if (S.set.grid) {
    c.strokeStyle = th.dark ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.06)'; c.lineWidth = 1;
    c.beginPath();
    for (let x = 1; x < C; x++) { c.moveTo(ox + x * cell + 0.5, oy); c.lineTo(ox + x * cell + 0.5, oy + bh); }
    for (let y = 1; y < R; y++) { c.moveTo(ox, oy + y * cell + 0.5); c.lineTo(ox + bw, oy + y * cell + 0.5); }
    c.stroke();
  }
  if (framed) {
    const sh = c.createLinearGradient(0, oy, 0, oy + cell * 0.8); sh.addColorStop(0, 'rgba(0,0,0,.16)'); sh.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = sh; c.fillRect(ox, oy, bw, cell * 0.8);
  }
  for (const w of g.obst) {
    const x = ox + (w % C) * cell, y = oy + (w / C | 0) * cell, i = cell * 0.06;
    c.fillStyle = 'rgba(0,0,0,.22)'; roundRect(c, x + i, y + i + cell * 0.08, cell - 2 * i, cell - 2 * i, cell * 0.18); c.fill();
    c.fillStyle = th.wall; roundRect(c, x + i, y + i, cell - 2 * i, cell - 2 * i, cell * 0.18); c.fill();
    c.fillStyle = th.lit; roundRect(c, x + i * 2, y + i * 2, cell - 4 * i, (cell - 4 * i) * 0.42, cell * 0.14); c.fill();
    c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(x + cell * 0.3, y + cell * 0.62, cell * 0.4, cell * 0.06);
  }
  if (framed && g.wrap) {
    c.setLineDash([cell * 0.35, cell * 0.3]); c.lineDashOffset = cell * 0.1;
    c.strokeStyle = th.dark ? 'rgba(150,220,255,.4)' : 'rgba(255,255,255,.6)'; c.lineWidth = Math.max(2, cell * 0.08);
    roundRect(c, ox + 2, oy + 2, bw - 4, bh - 4, rad); c.stroke(); c.setLineDash([]);
  }
  c.restore();
}
function renderBoard(g) {
  const th = themeById(S.theme);
  const key = [g.cols, g.rows, L.cell, DPR, th.id, S.set.grid, g.obst.length, g.maze, g.demo].join();
  if (key === boardKey && boardC) return;
  boardKey = key;
  const pad = g.demo ? 0 : Math.round(L.cell * 0.3 + 5) + 6;
  L.pad = pad;
  const w = L.bw + pad * 2, h = L.bh + pad * 2;
  if (!boardC) boardC = document.createElement('canvas');
  boardC.width = Math.ceil(w * DPR); boardC.height = Math.ceil(h * DPR);
  const c = boardC.getContext('2d');
  c.setTransform(DPR, 0, 0, DPR, 0, 0); c.clearRect(0, 0, w, h);
  drawBoardTo(c, pad, pad, L.cell, g, th, !g.demo);
}

/* ---------- sprites: frutas, diamante e poderes ---------- */
function mkSprite(s, fn) {
  const c = document.createElement('canvas'); c.width = c.height = Math.ceil(s * DPR);
  const x = c.getContext('2d'); x.setTransform(DPR, 0, 0, DPR, 0, 0); fn(x); return c;
}
function buildSprites(cell) {
  const key = cell + ':' + DPR + ':' + (document.fonts && document.fonts.status);
  if (key === sprKey) return;
  sprKey = key;
  const s = Math.ceil(cell * 1.3);
  SPR = { _s: s };
  for (let v = 0; v < 5; v++) SPR['fruit' + v] = mkSprite(s, c => drawFruit(c, s, v));
  SPR.gem = mkSprite(s, c => drawGem(c, s));
  SPR.chest = mkSprite(s, c => { const x = s / 2, y = s / 2, w = s * 0.62, h = s * 0.46; c.lineJoin = 'round'; c.fillStyle = '#8a4b14'; c.strokeStyle = '#3d1f05'; c.lineWidth = s * 0.05; roundRect(c, x - w / 2, y - h / 2, w, h, s * 0.08); c.fill(); c.stroke(); c.fillStyle = '#b8651c'; roundRect(c, x - w / 2, y - h / 2, w, h * 0.42, s * 0.08); c.fill(); c.stroke(); c.fillStyle = '#ffd34d'; c.fillRect(x - w / 2, y - h * 0.12, w, h * 0.1); c.fillRect(x - s * 0.05, y - h * 0.2, s * 0.1, h * 0.36); c.strokeRect(x - s * 0.05, y - h * 0.2, s * 0.1, h * 0.36); });
  for (const t of ['slow', 'magnet', 'ghost', 'double', 'shrink', 'clock', 'shield', 'freeze', 'dash', 'bomb']) SPR[t] = mkSprite(s, c => drawOrb(c, s, t));
}
function radG(c, x, y, r, c0, c1, c2) {
  const g = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.08, x, y, r * 1.05);
  g.addColorStop(0, c0); g.addColorStop(0.55, c1); g.addColorStop(1, c2); return g;
}
function gloss(c, x, y, rw, rh) { c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.ellipse(x, y, rw, rh, -0.6, 0, 6.283); c.fill(); }
function leaf(c, x, y, ang, len, col) {
  c.save(); c.translate(x, y); c.rotate(ang);
  c.fillStyle = col || '#46ad4e'; c.beginPath(); c.moveTo(0, 0);
  c.quadraticCurveTo(len * 0.5, -len * 0.45, len, 0); c.quadraticCurveTo(len * 0.5, len * 0.45, 0, 0); c.fill();
  c.strokeStyle = 'rgba(0,0,0,.18)'; c.lineWidth = Math.max(0.6, len * 0.06); c.beginPath(); c.moveTo(0, 0); c.lineTo(len * 0.85, 0); c.stroke();
  c.restore();
}
function drawFruit(c, s, v) {
  const x = s / 2, y = s / 2 + s * 0.03, r = s * 0.3;
  c.lineCap = 'round';
  if (v === 0) {
    c.fillStyle = radG(c, x, y, r, '#ff958c', '#e8352f', '#a3171a');
    c.beginPath(); c.moveTo(x, y - r * 0.62);
    c.bezierCurveTo(x + r * 0.55, y - r * 1.08, x + r * 1.18, y - r * 0.55, x + r * 1.02, y + r * 0.2);
    c.bezierCurveTo(x + r * 0.9, y + r * 0.95, x + r * 0.38, y + r * 1.12, x, y + r * 0.92);
    c.bezierCurveTo(x - r * 0.38, y + r * 1.12, x - r * 0.9, y + r * 0.95, x - r * 1.02, y + r * 0.2);
    c.bezierCurveTo(x - r * 1.18, y - r * 0.55, x - r * 0.55, y - r * 1.08, x, y - r * 0.62); c.fill();
    c.strokeStyle = '#6b3e1f'; c.lineWidth = r * 0.16; c.beginPath(); c.moveTo(x, y - r * 0.55); c.quadraticCurveTo(x + r * 0.05, y - r * 0.95, x + r * 0.22, y - r * 1.12); c.stroke();
    leaf(c, x + r * 0.15, y - r * 0.85, -0.5, r * 0.85);
    gloss(c, x - r * 0.45, y - r * 0.2, r * 0.18, r * 0.32);
  } else if (v === 1) {
    c.fillStyle = radG(c, x, y, r, '#ffd08a', '#ff9a1f', '#d4660a'); c.beginPath(); c.arc(x, y, r, 0, 6.283); c.fill();
    c.fillStyle = 'rgba(160,70,0,.25)';
    for (let i = 0; i < 9; i++) { const a = i * 2.4, d = r * (0.35 + (i % 3) * 0.18); c.beginPath(); c.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, r * 0.05, 0, 6.283); c.fill(); }
    leaf(c, x + r * 0.05, y - r * 0.92, -0.4, r * 0.8, '#3fa34d');
    gloss(c, x - r * 0.42, y - r * 0.38, r * 0.2, r * 0.3);
  } else if (v === 2) {
    c.strokeStyle = '#4f7a26'; c.lineWidth = r * 0.13;
    c.beginPath(); c.moveTo(x - r * 0.5, y + r * 0.25); c.quadraticCurveTo(x - r * 0.2, y - r * 0.6, x + r * 0.15, y - r * 1.05);
    c.moveTo(x + r * 0.55, y + r * 0.35); c.quadraticCurveTo(x + r * 0.4, y - r * 0.4, x + r * 0.15, y - r * 1.05); c.stroke();
    leaf(c, x + r * 0.15, y - r * 1.02, -0.2, r * 0.75);
    for (const [a, b] of [[x - r * 0.52, y + r * 0.42], [x + r * 0.55, y + r * 0.52]]) { c.fillStyle = radG(c, a, b, r * 0.55, '#ff7a8a', '#d61f3c', '#8e0f25'); c.beginPath(); c.arc(a, b, r * 0.55, 0, 6.283); c.fill(); gloss(c, a - r * 0.2, b - r * 0.2, r * 0.1, r * 0.17); }
  } else if (v === 3) {
    c.strokeStyle = '#5d7d2a'; c.lineWidth = r * 0.13; c.beginPath(); c.moveTo(x, y - r * 0.6); c.lineTo(x + r * 0.1, y - r * 1.05); c.stroke();
    leaf(c, x + r * 0.1, y - r * 0.95, -0.35, r * 0.75);
    for (const [px, py] of [[-0.5, -0.35], [0, -0.38], [0.5, -0.35], [-0.25, 0.12], [0.25, 0.12], [0, 0.58]]) {
      const a = x + px * r, b = y + py * r + r * 0.05;
      c.fillStyle = radG(c, a, b, r * 0.34, '#d2b0ff', '#7d3fd1', '#4a1f8f'); c.beginPath(); c.arc(a, b, r * 0.34, 0, 6.283); c.fill(); gloss(c, a - r * 0.12, b - r * 0.12, r * 0.06, r * 0.1);
    }
  } else {
    c.fillStyle = radG(c, x, y, r, '#ff8a8a', '#ec2f3a', '#a5121f');
    c.beginPath(); c.moveTo(x - r * 0.95, y - r * 0.35); c.bezierCurveTo(x - r * 1.0, y + r * 0.4, x - r * 0.3, y + r * 1.1, x, y + r * 1.12);
    c.bezierCurveTo(x + r * 0.3, y + r * 1.1, x + r * 1.0, y + r * 0.4, x + r * 0.95, y - r * 0.35); c.quadraticCurveTo(x, y - r * 0.75, x - r * 0.95, y - r * 0.35); c.fill();
    c.fillStyle = '#ffe28a';
    for (const [sx, sy] of [[-0.5, -0.05], [0, -0.1], [0.5, -0.05], [-0.3, 0.35], [0.3, 0.35], [0, 0.72], [-0.65, -0.3], [0.65, -0.3]]) { c.beginPath(); c.ellipse(x + sx * r, y + sy * r, r * 0.05, r * 0.08, 0, 0, 6.283); c.fill(); }
    for (let i = -2; i <= 2; i++) leaf(c, x, y - r * 0.5, -Math.PI / 2 + i * 0.55, r * 0.6, '#3fa34d');
    gloss(c, x - r * 0.45, y - r * 0.02, r * 0.12, r * 0.22);
  }
}
function drawGem(c, s) {
  const x = s / 2, y = s / 2, r = s * 0.31;
  const gl = c.createRadialGradient(x, y, 0, x, y, r * 1.55); gl.addColorStop(0, 'rgba(120,240,255,.6)'); gl.addColorStop(1, 'rgba(120,240,255,0)');
  c.fillStyle = gl; c.beginPath(); c.arc(x, y, r * 1.55, 0, 6.283); c.fill();
  const T = y - r * 0.62, M = y - r * 0.12, B = y + r, TL = [x - r * 0.55, T], TR = [x + r * 0.55, T], ML = [x - r, M], MR = [x + r, M], IL = [x - r * 0.36, M], IR = [x + r * 0.36, M], BB = [x, B];
  const poly = (col, ...p) => { c.fillStyle = col; c.beginPath(); c.moveTo(p[0][0], p[0][1]); for (const q of p.slice(1)) c.lineTo(q[0], q[1]); c.closePath(); c.fill(); };
  poly('#c4f7ff', TL, TR, IR, IL); poly('#86e6ff', TL, IL, ML); poly('#62d2ff', TR, MR, IR);
  poly('#3cb6f2', ML, IL, BB); poly('#2b92e2', IL, IR, BB); poly('#1f6fc4', IR, MR, BB);
  c.strokeStyle = 'rgba(10,60,120,.45)'; c.lineWidth = Math.max(1, r * 0.06); c.lineJoin = 'round';
  c.beginPath(); c.moveTo(TL[0], TL[1]); c.lineTo(TR[0], TR[1]); c.lineTo(MR[0], MR[1]); c.lineTo(BB[0], BB[1]); c.lineTo(ML[0], ML[1]); c.closePath(); c.stroke();
  c.fillStyle = '#fff'; const sx = x - r * 0.25, sy = T + r * 0.2, k = r * 0.28;
  c.beginPath(); c.moveTo(sx, sy - k); c.quadraticCurveTo(sx, sy, sx + k, sy); c.quadraticCurveTo(sx, sy, sx, sy + k); c.quadraticCurveTo(sx, sy, sx - k, sy); c.quadraticCurveTo(sx, sy, sx, sy - k); c.fill();
}
function drawOrb(c, s, t) {
  const x = s / 2, y = s / 2, r = s * 0.35, col = ITEM_INFO[t].col;
  const g = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
  g.addColorStop(0, shade(col, 0.55)); g.addColorStop(0.6, col); g.addColorStop(1, shade(col, -0.35));
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 6.283); c.fill();
  c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = r * 0.12; c.beginPath(); c.arc(x, y, r * 0.93, 0, 6.283); c.stroke();
  c.fillStyle = c.strokeStyle = '#fff'; c.lineWidth = r * 0.15; c.lineCap = 'round'; c.lineJoin = 'round';
  c.shadowColor = shade(col, -0.6); c.shadowOffsetY = r * 0.07; c.shadowBlur = r * 0.05; // o desenho ganha uma sombra da cor da bolinha
  if (t === 'dash') {
    c.beginPath(); for (const k of [-0.3, 0.12]) { c.moveTo(x + r * k, y - r * 0.38); c.lineTo(x + r * (k + 0.36), y); c.lineTo(x + r * k, y + r * 0.38); } c.stroke();
  } else if (t === 'bomb') {
    c.fillStyle = '#2b2018'; c.beginPath(); c.arc(x - r * 0.06, y + r * 0.12, r * 0.4, 0, 6.283); c.fill();
    c.fillStyle = 'rgba(255,255,255,.45)'; c.beginPath(); c.arc(x - r * 0.2, y - r * 0.02, r * 0.11, 0, 6.283); c.fill();
    c.strokeStyle = '#2b2018'; c.lineWidth = r * 0.13; c.beginPath(); c.moveTo(x + r * 0.16, y - r * 0.2); c.quadraticCurveTo(x + r * 0.28, y - r * 0.46, x + r * 0.44, y - r * 0.4); c.stroke();
    c.fillStyle = '#ffe14d'; c.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, q = i % 2 ? r * 0.08 : r * 0.2; c.lineTo(x + r * 0.5 + Math.cos(a) * q, y - r * 0.42 + Math.sin(a) * q); } c.closePath(); c.fill();
    c.fillStyle = c.strokeStyle = '#fff';
  } else if (t === 'slow') {
    c.beginPath(); c.moveTo(x - r * 0.36, y - r * 0.48); c.lineTo(x + r * 0.36, y - r * 0.48); c.lineTo(x - r * 0.36, y + r * 0.48); c.lineTo(x + r * 0.36, y + r * 0.48); c.closePath(); c.stroke();
    c.beginPath(); c.moveTo(x - r * 0.2, y + r * 0.42); c.lineTo(x + r * 0.2, y + r * 0.42); c.lineTo(x, y + r * 0.16); c.closePath(); c.fill();
  } else if (t === 'magnet') {
    c.lineWidth = r * 0.26; c.lineCap = 'butt';
    c.beginPath(); c.moveTo(x - r * 0.34, y - r * 0.42); c.lineTo(x - r * 0.34, y); c.arc(x, y, r * 0.34, Math.PI, 0, true); c.lineTo(x + r * 0.34, y - r * 0.42); c.stroke();
    c.strokeStyle = '#dfe6ee'; c.beginPath(); c.moveTo(x - r * 0.34, y - r * 0.5); c.lineTo(x - r * 0.34, y - r * 0.28); c.moveTo(x + r * 0.34, y - r * 0.5); c.lineTo(x + r * 0.34, y - r * 0.28); c.stroke();
  } else if (t === 'ghost') {
    c.beginPath(); c.moveTo(x - r * 0.42, y + r * 0.45); c.lineTo(x - r * 0.42, y - r * 0.05); c.arc(x, y - r * 0.05, r * 0.42, Math.PI, 0); c.lineTo(x + r * 0.42, y + r * 0.45);
    c.lineTo(x + r * 0.28, y + r * 0.3); c.lineTo(x + r * 0.14, y + r * 0.45); c.lineTo(x, y + r * 0.3); c.lineTo(x - r * 0.14, y + r * 0.45); c.lineTo(x - r * 0.28, y + r * 0.3); c.closePath(); c.fill();
    c.fillStyle = shade(col, -0.5); c.beginPath(); c.arc(x - r * 0.15, y - r * 0.08, r * 0.08, 0, 6.283); c.arc(x + r * 0.15, y - r * 0.08, r * 0.08, 0, 6.283); c.fill();
  } else if (t === 'double') {
    c.font = `700 ${Math.round(r * 0.95)}px Fredoka, ui-rounded, system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('×2', x, y + r * 0.06);
  } else if (t === 'shrink') {
    c.beginPath(); c.moveTo(x - r * 0.52, y - r * 0.32); c.lineTo(x - r * 0.16, y); c.lineTo(x - r * 0.52, y + r * 0.32);
    c.moveTo(x + r * 0.52, y - r * 0.32); c.lineTo(x + r * 0.16, y); c.lineTo(x + r * 0.52, y + r * 0.32); c.stroke();
  } else if (t === 'shield') {
    c.beginPath(); c.moveTo(x, y - r * 0.52); c.lineTo(x + r * 0.42, y - r * 0.34); c.lineTo(x + r * 0.42, y + r * 0.02); c.quadraticCurveTo(x + r * 0.36, y + r * 0.4, x, y + r * 0.56); c.quadraticCurveTo(x - r * 0.36, y + r * 0.4, x - r * 0.42, y + r * 0.02); c.lineTo(x - r * 0.42, y - r * 0.34); c.closePath(); c.fill();
  } else if (t === 'freeze') {
    c.lineWidth = r * 0.13; c.beginPath(); for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3; c.moveTo(x - Math.cos(a) * r * 0.5, y - Math.sin(a) * r * 0.5); c.lineTo(x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.5); } c.stroke();
  } else if (t === 'clock') {
    c.beginPath(); c.arc(x, y, r * 0.46, 0, 6.283); c.stroke();
    c.beginPath(); c.moveTo(x, y - r * 0.28); c.lineTo(x, y); c.lineTo(x + r * 0.2, y + r * 0.13); c.stroke();
  }
  c.shadowColor = 'transparent'; c.shadowOffsetY = 0; c.shadowBlur = 0;
  c.fillStyle = 'rgba(255,255,255,.32)'; c.beginPath(); c.ellipse(x - r * 0.3, y - r * 0.5, r * 0.32, r * 0.14, -0.5, 0, 6.283); c.fill();
}
function foodColor(f) {
  if (f.t === 'pellet') return f.col || '#fff';
  if (f.t === 'fruit') return ['#ff4d4d', '#ff9a1f', '#e8264a', '#9b59ff', '#ff3b5c'][f.v] || '#ff4d4d';
  return (ITEM_INFO[f.t] && ITEM_INFO[f.t].col) || '#fff';
}
const ORBS = new Map();
function orbSprite(col) {
  let o = ORBS.get(col); if (o) return o;
  o = document.createElement('canvas'); o.width = o.height = 96; const c = o.getContext('2d'), z = 48, r = 23;
  let g = c.createRadialGradient(z, z, r * 0.7, z, z, 47); g.addColorStop(0, col); g.addColorStop(1, 'rgba(255,255,255,0)');
  c.globalAlpha = 0.6; c.fillStyle = g; c.beginPath(); c.arc(z, z, 47, 0, 6.283); c.fill(); c.globalAlpha = 1;
  g = c.createRadialGradient(z - 7, z - 9, 2, z, z, r); g.addColorStop(0, shade(col, 0.6)); g.addColorStop(0.5, shade(col, 0.15)); g.addColorStop(1, shade(col, -0.25));
  c.fillStyle = g; c.beginPath(); c.arc(z, z, r, 0, 6.283); c.fill();
  c.strokeStyle = '#fff'; c.globalAlpha = 0.85; c.lineWidth = 3; c.stroke(); c.globalAlpha = 0.95;
  c.fillStyle = '#fff'; c.beginPath(); c.ellipse(z - 8, z - 9, 6.5, 4.5, -0.6, 0, 6.283); c.fill();
  if (ORBS.size > 80) ORBS.clear(); ORBS.set(col, o); return o;
}
function drawFoods(c, g, lay, T) {
  const cell = lay.cell, C = g.cols, sz = cell * 1.3;
  for (const f of g.foods) {
    let fx0, fy0;
    if (f.x !== undefined) { fx0 = f.x - 0.5; fy0 = f.y - 0.5; } else { fx0 = f.c % C; fy0 = f.c / C | 0; }
    if (f.x === undefined && f.pc !== undefined && f.mt !== undefined && g.time - f.mt < 140) {
      const px = f.pc % C, py = f.pc / C | 0, k = (g.time - f.mt) / 140;
      if (Math.abs(px - fx0) + Math.abs(py - fy0) === 1) { fx0 = lerp(px, fx0, k); fy0 = lerp(py, fy0, k); }
    }
    const x = lay.bx + (fx0 + 0.5) * cell, y = lay.by + (fy0 + 0.5) * cell;
    const age = g.state === 'ready' ? 999 : g.time - f.born;
    const sc = age < 320 ? easeBack(clamp(age / 320, 0, 1)) : 1;
    let al = 1;
    if (f.ttl) { const left = f.ttl - age; if (left < 2200) al = Math.floor(left / 140) % 2 ? 0.35 : 1; }
    if (f.t === 'pellet') {
      // bolinha de energia: grande, com brilho em volta e a cor de quem deixou
      const pz = 1 + 0.1 * Math.sin(T / 190 + f.ph), d = cell * (f.small ? 1.15 : f.rest ? 1.7 : 1.4) * sc * pz;
      c.globalAlpha = al; c.drawImage(orbSprite(f.col || '#fff'), x - d / 2, y - d / 2 + Math.sin(T / 300 + f.ph) * cell * 0.05, d, d);
      c.globalAlpha = 1; continue;
    }
    const bob = Math.sin(T / 260 + f.ph) * cell * 0.07;
    c.globalAlpha = al * 0.2; c.fillStyle = '#000';
    c.beginPath(); c.ellipse(x, y + cell * 0.36, cell * 0.3 * sc, cell * 0.1 * sc, 0, 0, 6.283); c.fill();
    c.globalAlpha = al;
    const spr = f.t === 'fruit' ? SPR['fruit' + f.v] : SPR[f.t];
    const d = sz * sc * (f.t === 'gem' ? 1 + 0.07 * Math.sin(T / 140) : 1);
    if (spr) c.drawImage(spr, x - d / 2, y - d / 2 + bob - cell * 0.05, d, d);
    if (f.ttl && f.t !== 'pellet') {
      const left = clamp(1 - age / f.ttl, 0, 1);
      c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = Math.max(2, cell * 0.08); c.lineCap = 'round';
      c.beginPath(); c.arc(x, y + bob - cell * 0.05, cell * 0.6, -Math.PI / 2, -Math.PI / 2 + left * 6.283); c.stroke();
    }
    c.globalAlpha = 1;
  }
}

/* ---------- pedras, lagos e muros: desenhados uma vez por cenário e guardados prontos ---------- */
let CN = { key: '', m: new Map() };
// cor da água de cada cenário: margem, raso, fundo e brilho
const AGUA = {
  jardim: ['#d9c98a', '#7fd3f2', '#3f9fdb', '#ffffff'], noite: ['#33455f', '#2f6f9f', '#173f66', '#bfe6ff'], praia: ['#fff3cf', '#7fe0ea', '#2fa9c9', '#ffffff'], lcd: ['#6f8d0e', '#86a512', '#5f7d0c', '#c9e04a'],
  gelo: ['#ffffff', '#a9e2fb', '#5db4e6', '#ffffff'], espaco: ['#3a2c78', '#5a46c9', '#2a1c78', '#d9ccff'], outono: ['#c98f4a', '#79c3d6', '#3b87a8', '#fff3dc'], doce: ['#fff4fa', '#ff9fcb', '#ee6aa8', '#ffffff'],
  deserto: ['#8fae54', '#74d3cf', '#2a9aa3', '#ffffff'], mar: ['#3f9bb8', '#1f6d95', '#0d4a6e', '#bdf0ff'], vulcao: ['#241009', '#5fb7b0', '#1f6f74', '#d8fff5'], neoncity: ['#ff2bd6', '#2a1a6a', '#140a3c', '#3cf5ff'], posol: ['#fff0c9', '#ffd0b0', '#e07a6a', '#ffffff'], piscina: ['#ffffff', '#4fc3e0', '#1f8fc0', '#ffffff'], avenida: ['#ffc93c', '#5a2a9a', '#2a0f5a', '#ffd34d'], salao: ['#fff4fa', '#d9a0f0', '#a85fd0', '#ffffff'], arena: ['#b8860b', '#7fd3e6', '#3f9fc4', '#fff6cf']
};
function sorteio(a, b) { let h = (Math.round(a * 97) * 73856093 ^ Math.round(b * 89) * 19349663) >>> 0; return () => { h = h + 0x6d2b79f5 >>> 0; let t = Math.imul(h ^ h >>> 15, 1 | h); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function pronto(tipo, k, cell, mw, mh, f) { // devolve o desenho guardado, ou faz agora
  const key = S.theme + cell + ':' + DPR; if (CN.key !== key) CN = { key, m: new Map() };
  const id = tipo + k[0] + ',' + k[1] + ',' + k[2] + ',' + (k[3] || 0); let o = CN.m.get(id);
  if (!o) {
    const d = Math.min(DPR, 2.5), w = Math.ceil(mw * d), h = Math.ceil(mh * d), cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d'); c.scale(d, d); f(c, themeById(S.theme), sorteio(k[0], k[1]));
    if (CN.m.size > 90) CN.m.clear(); o = { cv, w: w / d, h: h / d }; CN.m.set(id, o);
  }
  return o;
}
// contorno arredondado passando pelo meio dos lados
function liso(c, v) { const n = v.length, m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; let p = m(v[n - 1], v[0]); c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 0; i < n; i++) { p = m(v[i], v[(i + 1) % n]); c.quadraticCurveTo(v[i][0], v[i][1], p[0], p[1]); } c.closePath(); }
function tufo(c, x, y, s, col, rd) { c.strokeStyle = col; c.lineWidth = Math.max(1, s * 0.16); c.lineCap = 'round'; c.beginPath(); for (let i = -2; i <= 2; i++) { c.moveTo(x + i * s * 0.16, y); c.quadraticCurveTo(x + i * s * 0.2, y - s * 0.5, x + i * s * 0.36, y - s * (0.75 + rd() * 0.4)); } c.stroke(); }
function desenhaPedra(c, th, rd, R, cell) {
  const id = th.id, esc = shade(th.wall, -0.42), lit = th.lit, lw = Math.max(1.6, cell * 0.085), n = 9 + (rd() * 3 | 0), v = [], g0 = rd() * 6.28;
  for (let i = 0; i < n; i++) { const a = g0 + (i + (rd() - 0.5) * 0.45) / n * 6.283, r = R * (1.03 + rd() * 0.11); v.push([Math.cos(a) * r, Math.sin(a) * r]); }
  c.fillStyle = 'rgba(0,0,0,.24)'; c.save(); c.translate(R * 0.1, R * 0.2); liso(c, v); c.fill(); c.restore();
  c.save(); liso(c, v); const gr = c.createLinearGradient(-R * 0.6, -R, R * 0.6, R); gr.addColorStop(0, shade(th.wall, 0.08)); gr.addColorStop(1, shade(th.wall, -0.3)); c.fillStyle = gr; c.fill(); c.clip();
  // face de cima, mais clara, com as quinas ligadas à borda
  const top = v.map(([x, y]) => [x * 0.66 - R * 0.13, y * 0.62 - R * 0.17]);
  c.strokeStyle = 'rgba(0,0,0,.16)'; c.lineWidth = lw * 0.7; c.lineCap = 'round'; c.beginPath(); for (let i = 0; i < n; i += 2) { c.moveTo(top[i][0] * 1.04, top[i][1] * 1.04); c.lineTo(v[i][0], v[i][1]); } c.stroke();
  c.fillStyle = lit; c.globalAlpha = 0.85; liso(c, top); c.fill(); c.globalAlpha = 1;
  c.fillStyle = 'rgba(255,255,255,.28)'; c.beginPath(); c.ellipse(-R * 0.34, -R * 0.42, R * 0.32, R * 0.14, -0.5, 0, 6.283); c.fill();
  c.strokeStyle = 'rgba(0,0,0,.2)'; c.lineWidth = lw * 0.6; c.beginPath(); for (let q = 0; q < 2; q++) { let x = (rd() - 0.5) * R * 0.8, y = (rd() - 0.5) * R * 0.7; c.moveTo(x, y); for (let j = 0; j < 3; j++) { x += (rd() - 0.3) * R * 0.26; y += (rd() - 0.2) * R * 0.24; c.lineTo(x, y); } } c.stroke();
  if (id === 'jardim' || id === 'outono') { // musgo
    c.fillStyle = id === 'jardim' ? '#6fb23c' : '#b06a2c'; for (let q = 0; q < 6; q++) { const a = -2.5 + rd() * 1.9, d = R * (0.78 + rd() * 0.22); c.beginPath(); c.arc(Math.cos(a) * d, Math.sin(a) * d, R * (0.13 + rd() * 0.13), 0, 6.283); c.fill(); }
  } else if (id === 'gelo') { c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-R * 1.2, -R * 0.25); for (let q = 0; q <= 6; q++) c.quadraticCurveTo(-R * 1.1 + q * R * 0.36, -R * (0.02 + rd() * 0.2), -R * 0.95 + q * R * 0.36, -R * 0.32); c.lineTo(R * 1.3, -R * 1.4); c.lineTo(-R * 1.3, -R * 1.4); c.closePath(); c.fill(); }
  else if (id === 'espaco') { for (let q = 0; q < 5; q++) { const x = (rd() - 0.5) * R * 1.3, y = (rd() - 0.5) * R * 1.3, r = R * (0.1 + rd() * 0.14); c.fillStyle = 'rgba(20,10,60,.4)'; c.beginPath(); c.arc(x, y, r, 0, 6.283); c.fill(); c.strokeStyle = 'rgba(255,255,255,.22)'; c.lineWidth = lw * 0.5; c.beginPath(); c.arc(x, y, r, 0.6, 2.6); c.stroke(); } }
  else if (id === 'vulcao') { c.strokeStyle = '#ff8a2a'; c.lineWidth = lw * 1.1; c.shadowColor = '#ff5a1a'; c.shadowBlur = R * 0.3; c.beginPath(); for (let q = 0; q < 3; q++) { let x = (rd() - 0.5) * R, y = (rd() - 0.5) * R; c.moveTo(x, y); for (let j = 0; j < 4; j++) { x += (rd() - 0.45) * R * 0.5; y += (rd() - 0.35) * R * 0.45; c.lineTo(x, y); } } c.stroke(); c.shadowBlur = 0; }
  else if (id === 'doce') { const co = ['#ff5f9e', '#5fd0ff', '#ffd23c', '#7be07b', '#ffffff']; for (let q = 0; q < 12; q++) { c.save(); c.translate((rd() - 0.5) * R * 1.5, (rd() - 0.5) * R * 1.4); c.rotate(rd() * 3); c.fillStyle = co[q % 5]; roundRect(c, -R * 0.1, -R * 0.03, R * 0.2, R * 0.07, R * 0.035); c.fill(); c.restore(); } }
  else if (id === 'mar') { c.fillStyle = 'rgba(255,140,150,.85)'; for (let q = 0; q < 5; q++) { const a = 0.4 + rd() * 2.3, d = R * 0.85; c.beginPath(); c.arc(Math.cos(a) * d, Math.sin(a) * d, R * (0.1 + rd() * 0.1), 0, 6.283); c.fill(); } }
  c.restore();
  c.strokeStyle = id === 'neoncity' ? '#3cf5ff' : esc; c.lineWidth = lw; c.lineJoin = 'round'; if (id === 'neoncity') { c.shadowColor = '#3cf5ff'; c.shadowBlur = cell * 0.35; } liso(c, v); c.stroke(); c.shadowBlur = 0;
  if (id === 'jardim' || id === 'praia' || id === 'deserto' || id === 'outono') for (const a of [0.5, 1.3, 2.4]) tufo(c, Math.cos(a) * R * 0.98, Math.sin(a) * R * 0.98 + cell * 0.12, cell * 0.42, id === 'jardim' ? '#4f8f27' : id === 'outono' ? '#8f5a22' : '#8a9a3a', rd);
}
function desenhaLago(c, th, rd, R, cell) {
  const [mg, raso, fundo, br] = AGUA[th.id] || AGUA.jardim, f1 = rd() * 6.28, f2 = rd() * 6.28, bord = (k, w) => { const v = []; for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283, r = R * k + cell * w + R * (0.03 * Math.sin(a * 3 + f1) + 0.018 * Math.sin(a * 5 + f2)); v.push([Math.cos(a) * r, Math.sin(a) * r]); } return v; };
  c.fillStyle = 'rgba(0,0,0,.12)'; c.save(); c.translate(0, cell * 0.08); liso(c, bord(1, 0.42)); c.fill(); c.restore();
  c.fillStyle = shade(mg, -0.12); liso(c, bord(1, 0.36)); c.fill(); c.fillStyle = mg; liso(c, bord(1, 0.25)); c.fill();
  c.save(); liso(c, bord(1, 0)); const g = c.createRadialGradient(R * 0.1, R * 0.12, R * 0.15, 0, 0, R * 1.05); g.addColorStop(0, fundo); g.addColorStop(0.62, rgbStr(mixRgb(hexRgb(fundo), hexRgb(raso), 0.45))); g.addColorStop(1, raso); c.fillStyle = g; c.fill(); c.clip();
  c.strokeStyle = 'rgba(0,30,60,.2)'; c.lineWidth = cell * 0.3; c.save(); c.translate(0, -cell * 0.1); liso(c, bord(1, 0.12)); c.stroke(); c.restore(); // sombra da margem na água
  c.strokeStyle = br; c.globalAlpha = 0.55; c.lineWidth = Math.max(1.2, cell * 0.07); c.lineCap = 'round'; c.beginPath(); for (let q = 0; q < 7; q++) { const a = rd() * 6.28, d = R * (0.2 + rd() * 0.6), x = Math.cos(a) * d, y = Math.sin(a) * d, w = cell * (0.25 + rd() * 0.35); c.moveTo(x - w, y); c.quadraticCurveTo(x - w / 2, y - cell * 0.12, x, y); c.quadraticCurveTo(x + w / 2, y + cell * 0.12, x + w, y); } c.stroke(); c.globalAlpha = 1;
  c.restore();
  if (th.id === 'jardim' || th.id === 'outono' || th.id === 'noite' || th.id === 'deserto') { // folhas boiando
    const cf = th.id === 'outono' ? '#c9742e' : th.id === 'noite' ? '#2f7a52' : '#4fae4a'; let a = rd() * 6.28;
    for (let q = 0; q < 3; q++) { a += 1.6 + rd(); const d = R * (0.62 + rd() * 0.16), x = Math.cos(a) * d, y = Math.sin(a) * d, r = cell * (0.34 + rd() * 0.16), ab = rd() * 6.28; c.fillStyle = 'rgba(0,30,60,.2)'; c.beginPath(); c.arc(x + 1, y + cell * 0.08, r, 0, 6.283); c.fill(); c.fillStyle = cf; c.beginPath(); c.moveTo(x, y); c.arc(x, y, r, ab + 0.35, ab + 5.95); c.closePath(); c.fill(); c.strokeStyle = 'rgba(0,0,0,.18)'; c.lineWidth = 1; c.beginPath(); for (let j = 0; j < 4; j++) { c.moveTo(x, y); c.lineTo(x + Math.cos(ab + 1.2 + j * 1.3) * r * 0.8, y + Math.sin(ab + 1.2 + j * 1.3) * r * 0.8); } c.stroke(); if (q === 0 && th.id !== 'outono') { c.fillStyle = '#ffd6ea'; for (let j = 0; j < 5; j++) { const b = j * 1.257; c.beginPath(); c.ellipse(x + Math.cos(b) * r * 0.26, y + Math.sin(b) * r * 0.26, r * 0.24, r * 0.15, b, 0, 6.283); c.fill(); } c.fillStyle = '#ffd23c'; c.beginPath(); c.arc(x, y, r * 0.14, 0, 6.283); c.fill(); } }
  }
}
function desenhaMuro(c, th, rd, W, H, cell) {
  const neon = th.id === 'neoncity', esc = shade(th.wall, -0.45), r = cell * 0.26, lw = Math.max(1.6, cell * 0.085), hor = W >= H, comp = hor ? W : H, alt = cell * 0.24;
  c.fillStyle = 'rgba(0,0,0,.24)'; roundRect(c, cell * 0.08, cell * 0.2, W, H, r); c.fill();
  c.fillStyle = shade(th.wall, neon ? -0.75 : -0.28); roundRect(c, 0, 0, W, H, r); c.fill();
  c.save(); roundRect(c, 0, 0, W, H, r); c.clip();
  const n = Math.max(1, Math.round(comp / cell / 1.35)), p = comp / n, gap = Math.max(1, cell * 0.05); // blocos de pedra, vistos um pouco de cima
  for (let i = 0; i < n; i++) {
    const x = hor ? i * p + gap : gap * 1.5, y = hor ? gap * 1.5 : i * p + gap, w = hor ? p - gap * 2 : W - gap * 3, h = hor ? H - alt - gap * 2 : p - gap * 2 - (i === n - 1 ? alt : 0), k = (rd() - 0.5) * 0.12;
    c.fillStyle = neon ? shade(th.wall, -0.62 + k) : shade(th.wall, 0.04 + k); roundRect(c, x, y, w, h, cell * 0.14); c.fill();
    c.fillStyle = neon ? 'rgba(60,245,255,.16)' : 'rgba(255,255,255,.2)'; roundRect(c, x + cell * 0.06, y + cell * 0.05, w - cell * 0.12, Math.min(h * 0.34, cell * 0.24), cell * 0.09); c.fill();
    if (!neon && rd() < 0.45) { c.strokeStyle = 'rgba(0,0,0,.18)'; c.lineWidth = lw * 0.5; c.beginPath(); const qx = x + w * (0.3 + rd() * 0.4), qy = y + h * 0.3; c.moveTo(qx, qy); c.lineTo(qx + cell * 0.12, qy + h * 0.2); c.lineTo(qx - cell * 0.04, qy + h * 0.38); c.stroke(); }
  }
  if (th.id === 'jardim' || th.id === 'outono') { c.fillStyle = th.id === 'jardim' ? '#6fb23c' : '#b06a2c'; for (let q = 0; q < comp / cell * 0.8; q++) { const t = rd() * comp; c.beginPath(); c.arc(hor ? t : rd() < 0.5 ? 0 : W, hor ? 0 : t, cell * (0.1 + rd() * 0.12), 0, 6.283); c.fill(); } }
  if (th.id === 'gelo') { c.fillStyle = '#fff'; c.beginPath(); if (hor) { c.moveTo(0, 0); c.lineTo(W, 0); c.lineTo(W, cell * 0.2); for (let x = W; x > 0; x -= cell * 0.6) c.quadraticCurveTo(x - cell * 0.3, cell * (0.3 + rd() * 0.16), x - cell * 0.6, cell * 0.18); } else c.rect(0, 0, W * 0.32, H); c.closePath(); c.fill(); }
  c.restore();
  c.strokeStyle = neon ? '#3cf5ff' : esc; if (neon) { c.shadowColor = '#3cf5ff'; c.shadowBlur = cell * 0.3; } c.lineWidth = lw; roundRect(c, 0, 0, W, H, r); c.stroke(); c.shadowBlur = 0;
}
function pedra(k, cell, x, y) { const R = k[2] * cell, m = R * 1.35 + cell * 0.7, o = pronto('p', k, cell, m * 2, m * 2, (c, th, rd) => { c.translate(m, m); desenhaPedra(c, th, rd, R, cell); }); ctx.drawImage(o.cv, x - m, y - m, o.w, o.h); }
function lago(k, cell, x, y, T) {
  const R = k[2] * cell, m = R * 1.06 + cell * 0.7, o = pronto('l', k, cell, m * 2, m * 2, (c, th, rd) => { c.translate(m, m); desenhaLago(c, th, rd, R, cell); }), ga = ctx.globalAlpha; ctx.drawImage(o.cv, x - m, y - m, o.w, o.h);
  ctx.strokeStyle = (AGUA[S.theme] || AGUA.jardim)[3]; ctx.lineWidth = Math.max(1.4, cell * 0.07); // ondas que se abrem
  for (const f of [0, 0.5]) { const w = (T / 3200 + k[0] * 0.37 + f) % 1; ctx.globalAlpha = ga * 0.5 * Math.sin(w * Math.PI); ctx.beginPath(); ctx.ellipse(x + R * 0.12 * Math.cos(k[1] + f * 9), y + R * 0.12 * Math.sin(k[1] + f * 9), R * (0.16 + w * 0.5), R * (0.14 + w * 0.46), 0, 0, 6.283); ctx.stroke(); }
  ctx.globalAlpha = ga;
}
function muro(k, cell, x, y) { const m = cell * 0.5, o = pronto('m', k, cell, k[2] * cell + m * 2, k[3] * cell + m * 2, (c, th, rd) => { c.translate(m, m); desenhaMuro(c, th, rd, k[2] * cell, k[3] * cell, cell); }); ctx.drawImage(o.cv, x - m, y - m, o.w, o.h); }

/* ---------- desenho da cobra (caminho contínuo pela grade, interpolado entre passos) ---------- */
const PATH = { x: new Float32Array(512), y: new Float32Array(512), a: new Float32Array(512), n: 0 };
const TMP = [0, 0];
function wrapD(d, m) { return d > 1 ? d - m : d < -1 ? d + m : d; }
function buildPath(g, s, alpha) {
  const C = g.cols, R = g.rows, b = s.body, len = b.length;
  if (PATH.x.length < len + 4) { const m = (len + 4) * 2; PATH.x = new Float32Array(m); PATH.y = new Float32Array(m); PATH.a = new Float32Array(m); }
  const X = PATH.x, Y = PATH.y, A = PATH.a;
  let gx = b[1 % len] % C, gy = b[1 % len] / C | 0;
  const dx = wrapD(b[0] % C - gx, C), dy = wrapD((b[0] / C | 0) - gy, R);
  let n = 0;
  X[n] = gx + dx * alpha; Y[n] = gy + dy * alpha; n++;
  let ux = gx, uy = gy;
  X[n] = ux; Y[n] = uy; n++;
  for (let i = 2; i < len; i++) {
    const x = b[i] % C, y = b[i] / C | 0;
    ux += wrapD(x - gx, C); uy += wrapD(y - gy, R); gx = x; gy = y;
    X[n] = ux; Y[n] = uy; n++;
  }
  if (s.tailMoved && alpha < 1 && s.prev.length) {
    const pt = s.prev[s.prev.length - 1], ex = wrapD(pt % C - gx, C), ey = wrapD((pt / C | 0) - gy, R);
    if (Math.abs(ex) + Math.abs(ey) === 1) { X[n] = ux + ex * (1 - alpha); Y[n] = uy + ey * (1 - alpha); n++; }
  }
  A[0] = 0;
  for (let i = 1; i < n; i++) A[i] = A[i - 1] + Math.abs(X[i] - X[i - 1]) + Math.abs(Y[i] - Y[i - 1]);
  PATH.n = n;
  return PATH;
}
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
function trimPath(P, from) {
  const n = P.n;
  if (from <= 0) return;
  if (from >= P.a[n - 1]) { P.n = 0; return; }
  let lo = 0; while (lo < n - 1 && P.a[lo + 1] <= from) lo++;
  pathPoint(P, from, TMP);
  let j = 0; P.x[0] = TMP[0]; P.y[0] = TMP[1]; P.a[0] = from; j = 1;
  for (let i = lo + 1; i < n; i++, j++) { P.x[j] = P.x[i]; P.y[j] = P.y[i]; P.a[j] = P.a[i]; }
  P.n = j;
}
function skinColor(sk, t, arc, T) {
  if (sk.rainbow) return `hsl(${(((arc * 26 - T * 0.12) % 360) + 360) % 360} 88% 62%)`;
  const cs = sk.rgb;
  if (cs.length === 1) return sk.body[0];
  const p = clamp(t, 0, 1) * (cs.length - 1), i = Math.min(cs.length - 2, Math.floor(p));
  return rgbStr(mixRgb(cs[i], cs[i + 1], p - i));
}

function drawSnake(c, g, s, alpha, lay, T, opt) {
  opt = opt || {};
  const sk = skinById(s.skin), P = buildPath(g, s, alpha);
  if (opt.from) trimPath(P, opt.from);
  const n = P.n;
  if (n < 1) return;
  const C = g.cols, R = g.rows;
  const wr = g.wrap || s.ghost > 0 || (!s.bot && g.fx && g.fx.ghost > 0);
  let kx0 = 0, kx1 = 0, ky0 = 0, ky1 = 0;
  if (wr) {
    let mnx = 1e9, mxx = -1e9, mny = 1e9, mxy = -1e9;
    for (let i = 0; i < n; i++) { const x = P.x[i], y = P.y[i]; if (x < mnx) mnx = x; if (x > mxx) mxx = x; if (y < mny) mny = y; if (y > mxy) mxy = y; }
    kx0 = Math.floor((mnx - 0.1) / C); kx1 = Math.floor((mxx + 1.1) / C); ky0 = Math.floor((mny - 0.1) / R); ky1 = Math.floor((mxy + 1.1) / R);
  }
  const clip = kx0 || kx1 || ky0 || ky1;
  if (clip) { c.save(); c.beginPath(); c.rect(lay.bx, lay.by, C * lay.cell, R * lay.cell); c.clip(); }
  for (let ky = ky0; ky <= ky1; ky++) for (let kx = kx0; kx <= kx1; kx++) drawSnakeAt(c, g, s, sk, P, lay, -kx * C, -ky * R, T, opt, kx === 0 && ky === 0);
  if (clip) c.restore();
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
// olhos, língua, piscadas, susto perto do perigo, giro suave da cabeça e comida descendo pelo corpo
function animSnakes(g, dt) {
  if (g.free) { animFree(g, dt); return; }
  const iv = curInterval(g), moving = g.state === 'play';
  for (const s of g.snakes) {
    if (!s.alive) continue;
    let target = DANG[s.dir];
    if (s.q && s.q.length) { let dq = DANG[s.q[0]] - target; dq = ((dq + Math.PI * 3) % (Math.PI * 2)) - Math.PI; target += dq * 0.3; }
    let d = target - (s.ang || 0);
    d = ((d + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    s.ang = (s.ang || 0) + d * Math.min(1, dt * 0.022);
    if (s.pulse) s.pulse = Math.max(0, s.pulse - dt * 0.005);
    s.blinkT -= dt; if (s.blinkOn > 0) s.blinkOn -= dt;
    if (s.blinkT <= 0) { s.blinkOn = 130; s.blinkT = rnd(2200, 5200); }
    if (s.tongue > 0) s.tongue -= dt;
    const gh = s.ghost > 0 || (!s.bot && g.fx.ghost > 0);
    const nd = s.q && s.q.length ? s.q[0] : s.dir, nx = stepCell(g, s.body[0], nd, g.wrap || gh), tail = s.body[s.body.length - 1];
    const danger = g.state !== 'ready' && !gh && (nx < 0 || g.wall[nx] || (g.occ[nx] > 0 && !(nx === tail && s.grow === 0)));
    s.scare = lerp(s.scare || 0, danger ? 1 : 0, Math.min(1, dt * 0.016));
    let best = null, bd = 1e9;
    for (const f of g.foods) { if (f.t === 'pellet') continue; const dd = dist(g, s.body[0], f.c); if (dd < bd) { bd = dd; best = f; } }
    s.tongueT -= dt * (bd <= 3 ? 2.5 : 1);
    if (s.tongueT <= 0) { s.tongue = 280; s.tongueT = rnd(1800, 4400); }
    let lx = 0, ly = 0;
    if (best && s.hx !== undefined) {
      const fx0 = L.bx + (best.c % g.cols + 0.5) * L.cell, fy0 = L.by + ((best.c / g.cols | 0) + 0.5) * L.cell;
      let vx = fx0 - s.hx, vy = fy0 - s.hy; const m = Math.hypot(vx, vy) || 1; vx /= m; vy /= m;
      const ca = Math.cos(-s.ang), sa = Math.sin(-s.ang);
      lx = vx * ca - vy * sa; ly = vx * sa + vy * ca;
    }
    s.lookX = lerp(s.lookX || 0, lx, Math.min(1, dt * 0.01)); s.lookY = lerp(s.lookY || 0, ly, Math.min(1, dt * 0.01));
    if (s.lumps && s.lumps.length && moving) {
      const sp = dt / iv * 1.6;
      for (const lp of s.lumps) lp.a += sp;
      s.lumps = s.lumps.filter(lp => lp.a < s.body.length + 0.5);
    }
    if (skinById(s.skin).ember && Math.random() < dt * 0.01 && s.body.length > 2 && g === (G || D)) {
      const c0 = s.body[rndi(1, s.body.length - 1)];
      const x = L.bx + (c0 % g.cols + 0.5 + rnd(-0.3, 0.3)) * L.cell, y = L.by + ((c0 / g.cols | 0) + 0.5) * L.cell;
      part({ x, y, vx: rnd(-0.01, 0.01), vy: -rnd(0.02, 0.05), life: 600, max: 600, r: rnd(1.2, 2.6), col: pick(['#ffd34d', '#ff8a1f', '#ff5a3a']), g: 0, k: 'dot' });
    }
  }
}

/* ---------- partículas e efeitos ---------- */
const PS = [];
function part(o) { if ((S.set.eco || PERFQ > 1) && PS.length > 60 && Math.random() < 0.6) return; if (PS.length > 420) PS.shift(); PS.push(o); }
function burst(x, y, col, n, spd, size) {
  if (REDUCED) n = Math.ceil(n / 3);
  for (let i = 0; i < n; i++) { const a = rnd(6.283), v = rnd(0.3, 1) * spd; part({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rnd(320, 680), max: 680, r: rnd(1.6, 3.6) * (size || 1), col: Array.isArray(col) ? pick(col) : col, g: 0.0005, k: 'dot' }); }
}
function ring(x, y, col, r0, r1) { part({ x, y, life: 420, max: 420, r0, r1, col, k: 'ring' }); }
function popText(x, y, txt, col, size, life) { if (!(G && G.free)) y = Math.max(y, L.by + size * 0.6); part({ x, y, vx: 0, vy: -0.045, life: life || 950, max: life || 950, txt, col, size, g: 0, k: 'txt' }); }
// números ao lado da cabeça (ou acima, quando a cobra anda de lado), para não cobrir a cobra nem o caminho dela
function popLado(x, y, subindo, k, linha, txt, col, size, life) {
  const c = L.cell, meia = txt.length * size * 0.29, sinal = G && G.free ? 1 : x + c + meia * 2 > L.bx + L.bw ? -1 : 1, ox = subindo ? sinal * ((0.6 * k + 0.3) * c + meia) : 0, oy = (subindo ? -0.1 : -0.6 * k - 0.6) * c - linha * c * 0.8;
  popText(x + ox, y + oy, txt, col, size, life); const p = PS[PS.length - 1]; if (!p || p.txt !== txt) return null; p.ox = ox; p.oy = oy; return p;
}
function popSeg(s, linha, txt, col, size, life) { // no mapa grande o número acompanha a cabeça enquanto sobe
  const p = popLado(s.x * L.cell, s.y * L.cell, Math.abs(Math.cos(s.ang)) < 0.62, fThick(s), linha, txt, col, size, life); if (p) { p.seg = s; p.lin = linha; p.sb = 0; p.vy *= 0.7; } return p;
}
// rastros comprados na loja: partículas saindo do rabo da cobra de quem joga
function drawTrailBit(c, id, x, y, r, col, al) {
  c.globalAlpha = al; c.fillStyle = col; c.strokeStyle = col;
  const sh = trailById(id).shape;
  if (sh === 'heart') { const q = r * 1.25; c.beginPath(); c.moveTo(x, y + q); c.bezierCurveTo(x - q * 2, y - q * 0.4, x - q * 0.8, y - q * 1.6, x, y - q * 0.5); c.bezierCurveTo(x + q * 0.8, y - q * 1.6, x + q * 2, y - q * 0.4, x, y + q); c.fill(); }
  else if (sh === 'flake') { c.lineWidth = Math.max(1.2, r * 0.4); c.lineCap = 'round'; c.beginPath(); for (let i = 0; i < 3; i++) { const a = i * 1.047; c.moveTo(x - Math.cos(a) * r * 1.6, y - Math.sin(a) * r * 1.6); c.lineTo(x + Math.cos(a) * r * 1.6, y + Math.sin(a) * r * 1.6); } c.stroke(); }
  else if (sh === 'leaf') { c.beginPath(); c.ellipse(x, y, r * 1.9, r * 0.9, (x + y) % 3, 0, 6.283); c.fill(); }
  else if (sh === 'bolt') { c.beginPath(); c.moveTo(x + r * 0.3, y - r * 2); c.lineTo(x - r * 1.1, y + r * 0.3); c.lineTo(x - r * 0.1, y + r * 0.3); c.lineTo(x - r * 0.4, y + r * 2); c.lineTo(x + r * 1.1, y - r * 0.4); c.lineTo(x + r * 0.1, y - r * 0.4); c.closePath(); c.fill(); }
  else if (sh === 'square') { c.fillRect(x - r * 1.1, y - r * 1.1, r * 2.2, r * 2.2); }
  else if (sh === 'star') { c.beginPath(); for (let i = 0; i < 10; i++) { const a = -1.5708 + i * 0.6283, q = i % 2 ? r * 0.75 : r * 1.7; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.fill(); }
  else if (sh === 'ring') { c.lineWidth = Math.max(1.2, r * 0.35); c.beginPath(); c.arc(x, y, r * 1.5, 0, 6.283); c.stroke(); }
  else { c.beginPath(); c.arc(x, y, r * 1.25, 0, 6.283); c.fill(); }
  c.globalAlpha = 1;
}
let trailT = 0, trailN = 0;
function emitTrail(g, dt) {
  if (!g || g.state !== 'play' || S.trail === 'none' || REDUCED || S.set.eco) return;
  const t = trailById(S.trail), p = g.snakes[0];
  if (!t.cols.length || !p.alive) return;
  trailT += dt; if (trailT < 55) return; trailT = 0;
  let x, y; const cell = L.cell;
  if (g.free) { const q = p.old && p.old.pts.length > 1 ? p.old.pts : p.pts, n = q.length; if (n < 2) return; x = q[n - 2] * cell; y = q[n - 1] * cell; } // atravessando a borda ou o portal, o rabo ainda está do outro lado
  else { const c = p.body[p.body.length - 1]; [x, y] = cellXY(g, c); }
  const fire = !!t.up, bub = false;
  part({ x: x + rnd(-0.22, 0.22) * cell, y: y + rnd(-0.22, 0.22) * cell, vx: rnd(-0.012, 0.012), vy: fire || bub ? rnd(-0.03, -0.012) : rnd(-0.012, 0.012), life: rnd(520, 900), max: 900, r: cell * rnd(0.07, 0.13), col: t.cols[trailN++ % t.cols.length], g: 0, k: 'trail', tid: t.id });
}
function updParts(dt) {
  for (let i = PS.length - 1; i >= 0; i--) {
    const p = PS[i]; p.life -= dt;
    if (p.life <= 0) { PS[i] = PS[PS.length - 1]; PS.pop(); continue; }
    if (p.seg) { // número preso à cabeça: quando ela vira, ele desliza para o lado que ficou livre
      if (!p.seg.alive) { p.seg = null; continue; }
      const c = L.cell, k = fThick(p.seg), lado = Math.abs(Math.cos(p.seg.ang)) < 0.62, e = Math.min(1, dt * 0.012); p.sb += p.vy * dt;
      if (p.lin !== undefined) { p.ox += ((lado ? (0.6 * k + 0.3) * c + p.txt.length * p.size * 0.29 : 0) - p.ox) * e; p.oy += ((lado ? -0.1 : -0.6 * k - 0.6) * c - p.lin * c * 0.8 - p.oy) * e; }
      p.x = p.seg.x * c + p.ox; p.y = p.seg.y * c + p.oy + p.sb; continue;
    }
    if (p.k !== 'ring') { p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.k === 'dot') { p.vx *= 0.985; p.vy *= 0.985; } }
  }
}
function drawParts(c, baixo) { // baixo: só o que fica embaixo das cobras (true), só o resto (false) ou tudo
  for (const p of PS) if (p.k !== 'txt' && (baixo === undefined || !!p.low === baixo)) {
    const t = p.life / p.max;
    if (p.k === 'trail') { drawTrailBit(c, p.tid, p.x, p.y, p.r * (0.5 + t * 0.5), p.col, Math.min(1, t * 1.5)); continue; }
    if (p.k === 'dot') { c.globalAlpha = Math.min(1, t * 1.6); c.fillStyle = p.col; c.beginPath(); c.arc(p.x, p.y, p.r * (0.5 + t * 0.5), 0, 6.283); c.fill(); }
    else { c.globalAlpha = t; c.strokeStyle = p.col; c.lineWidth = 3 * t + 1; c.beginPath(); c.arc(p.x, p.y, lerp(p.r1, p.r0, t), 0, 6.283); c.stroke(); }
  }
  if (baixo) { c.globalAlpha = 1; return; }
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  for (const p of PS) if (p.k === 'txt') {
    const t = p.life / p.max, age = 1 - t, sc = age < 0.15 ? easeBack(age / 0.15) : 1, fs = Math.max(13, p.size * sc);
    c.globalAlpha = Math.min(1, t * 2.5);
    c.font = `700 ${fs}px Fredoka, ui-rounded, system-ui, sans-serif`;
    c.lineWidth = Math.max(3, fs * 0.2); c.strokeStyle = 'rgba(0,0,0,.5)'; c.strokeText(p.txt, p.x, p.y);
    c.fillStyle = p.col; c.fillText(p.txt, p.x, p.y);
  }
  c.globalAlpha = 1;
}
// comida entrando na boca: encolhe e some lá dentro, e o corpo estufa um pouco no caminho
const GL = [];
function engole(s, f) {
  const Q = s.lumps || (s.lumps = []), u = Q[Q.length - 1], k = f.t === 'pellet' ? (f.small ? 0.35 : 0.6) : 1;
  if (u && u.a < 1.1) u.k = Math.min(1.25, (u.k || 1) + k * 0.3); else { Q.push({ a: 0, k }); if (Q.length > 5) Q.shift(); }
  const g = G || D; if (!g || REDUCED || S.set.eco) return;
  if (GL.length > 24) GL.shift();
  GL.push({ s, t: performance.now(), x: f.x !== undefined ? f.x : f.c % g.cols + 0.5, y: f.x !== undefined ? f.y : (f.c / g.cols | 0) + 0.5, spr: f.t === 'pellet' ? '' : f.t === 'fruit' ? 'fruit' + f.v : f.t, col: f.col || '#fff', d: f.t === 'pellet' ? (f.small ? 1.15 : f.rest ? 1.7 : 1.4) : 1.3 });
}
function drawGoles(c, lay, T) {
  for (let i = GL.length - 1; i >= 0; i--) {
    const p = GL[i], s = p.s, q = clamp((T - p.t) / 150, 0, 1), cell = lay.cell, im = p.spr ? SPR[p.spr] : orbSprite(p.col);
    if (q >= 1 || !s.alive) { GL.splice(i, 1); continue; }
    const mx = s.free ? lay.bx + s.x * cell : s.hx, my = s.free ? lay.by + s.y * cell : s.hy, x0 = lay.bx + p.x * cell, y0 = lay.by + p.y * cell;
    if (!im || mx === undefined || Math.hypot(mx - x0, my - y0) > cell * 4) continue;
    const e = q * q * (3 - 2 * q), d = cell * p.d * (1 - 0.6 * e); c.drawImage(im, lerp(x0, mx, e) - d / 2, lerp(y0, my, e) - d / 2, d, d);
  }
}
const SH = { t: 0, a: 0 }, FL = { t: 0 };
const CONF = ['#ffd34d', '#ff5d73', '#7ed957', '#5fd4ff', '#c38bff', '#ff9f1c'];
function shake(a) { if (REDUCED) return; SH.a = Math.max(SH.t > 0 ? SH.a : 0, a); SH.t = 1; }
function flash(v) { if (REDUCED) return; FL.t = v || 1; }
function cellXY(g, c) { return [L.bx + (c % g.cols + 0.5) * L.cell, L.by + ((c / g.cols | 0) + 0.5) * L.cell]; }
function bump(id) { const el = $('#' + id); if (!el || REDUCED) return; el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }

// ganchos chamados pelo motor
function fx(name, d) {
  const g = d.g;
  if (!g || (g !== G && g !== D)) return;
  const demo = g.demo, cell = L.cell;
  if (name === 'eat') {
    const [x, y] = cellXY(g, d.f.c), col = foodColor(d.f);
    const n0 = PS.length; burst(x, y, col, 14, 0.22); ring(x, y, col, cell * 0.3, cell * 1.15); for (let i = n0; i < PS.length; i++) PS[i].low = true;
    d.s.pulse = 1; engole(d.s, d.f);
    const sobe = d.s.dir % 2 === 0; popLado(x, y, sobe, 1, 0, '+' + fmt(d.pts), d.combo > 1 ? '#ffd34d' : '#ffffff', cell * 0.8 + d.combo * 1.5);
    if (d.combo > 1) { popLado(x, y, sobe, 1, 1.1, 'COMBO ×' + d.combo, '#ff7a88', cell * 0.6); bump('hcombo'); }
    if (d.f.t === 'gem') { Snd.gem(); for (let i = 0; i < 3; i++) ring(x, y, '#9ff3ff', cell * 0.2, cell * (1.4 + i * 0.5)); }
    else if (d.f.t === 'pellet') Snd.pellet(); else Snd.eat(d.combo);
    Hap.buzz(d.f.t === 'gem' ? 25 : 10);
    bump('hscore');
    onPlayerEat(g, d.f);
  } else if (name === 'boteat') {
    const [x, y] = cellXY(g, d.f.c);
    const n0 = PS.length; burst(x, y, foodColor(d.f), demo ? 8 : 6, 0.16); for (let i = n0; i < PS.length; i++) PS[i].low = true;
    d.s.pulse = 1; engole(d.s, d.f);
  } else if (name === 'power') {
    const [x, y] = cellXY(g, d.f.c), info = ITEM_INFO[d.f.t];
    burst(x, y, info.col, 22, 0.3); ring(x, y, info.col, cell * 0.3, cell * 1.6); ring(x, y, '#fff', cell * 0.2, cell * 1.1);
    popLado(x, y, d.s.dir % 2 === 0, 1, 0, d.f.t === 'clock' ? '+5s' : info.name + '!', '#ffffff', cell * 0.75);
    if (d.f.t === 'shrink') Snd.shrink(); else Snd.power();
    Hap.buzz(30);
    onPlayerPower(g, d.f);
  } else if (name === 'spawn') {
    const [x, y] = cellXY(g, d.f.c), info = ITEM_INFO[d.f.t];
    ring(x, y, info.col, cell * 0.2, cell * 1.3);
    popText(x, y - cell * 0.85, info.name, '#ffffff', Math.max(13, cell * 0.52), 1400);
    Snd.spawn();
  } else if (name === 'expire') {
    const [x, y] = cellXY(g, d.f.c);
    burst(x, y, 'rgba(255,255,255,.8)', 8, 0.1);
  } else if (name === 'cut') {
    const col = skinById(d.s.skin).body[0];
    for (const c0 of d.cells) { const [x, y] = cellXY(g, c0); burst(x, y, col, 4, 0.15); }
    if (!demo) { Snd.shrink(); Hap.buzz(20); }
  } else if (name === 'portal') {
    const [ax, ay] = cellXY(g, d.a), [bx, by] = cellXY(g, d.b);
    for (const [x, y] of [[ax, ay], [bx, by]]) { ring(x, y, '#8ff0ff', cell * 0.2, cell * 1.1); burst(x, y, ['#8ff0ff', '#ffffff'], 6, 0.14); }
    Snd.portal();
  } else if (name === 'level') {
    popText(L.bx + L.bw / 2, L.by + L.bh * 0.32, 'Nível ' + d.lv + '!', '#ffd34d', Math.max(30, cell * 1.4), 1400);
    Snd.level(); Hap.buzz(20);
  } else if (name === 'botdie') {
    const col = skinById(d.s.skin).body[0];
    for (let i = 0; i < d.s.body.length; i += 2) { const [x, y] = cellXY(g, d.s.body[i]); burst(x, y, col, 3, 0.18); }
    if (d.byPlayer) {
      const [x, y] = cellXY(g, d.s.body[0]);
      popText(x, y - cell, 'Derrotou ' + d.s.name + '! +' + fmt(d.pts), '#ffd34d', cell * 0.7);
      Snd.kill(); Hap.buzz(40); shake(cell * 0.25); bump('hscore'); onPlayerPower(g);
    }
  } else if (name === 'end') {
    if (!['tempo', 'fim', 'vitoria', 'fuga'].includes(d.cause)) { shake(cell * 0.55); flash(0.8); Snd.die(); Hap.buzz(90); g.popped = 0; }
    else Snd.record();
  } else if (name === 'record') {
    const s = g.snakes[0], ox = g.free ? L.ox : 0, oy = g.free ? L.oy : 0;
    popText((s.hx || L.bx + L.bw / 2) - ox, (s.hy || L.by + L.bh / 2) - cell * 3.1 - oy, 'Novo recorde!', '#ffd34d', Math.max(22, cell), 1500); { const p = PS[PS.length - 1]; if (p && G && G.free && p.txt === 'Novo recorde!') { p.seg = s; p.ox = p.sb = 0; p.oy = -cell * 3.1; p.vy = -0.02; } } // acima dos números, sem cobrir a cabeça
    burst(W - 60 - ox, SA.t + 40 - oy, CONF, 26, 0.35, 1.3);
    Snd.record(); Hap.buzz(30);
  } else if (name === 'tick') Snd.tick();
}

/* ---------- clima de cada cenário: pólen, vaga-lumes, brisa, neve, estrelas ---------- */
const AMB = [];
let ambKey = '';
function newAmb(id, anywhere) {
  const p = { x: rnd(W), y: anywhere ? rnd(H) : 0, vx: 0, vy: 0, r: rnd(1.2, 2.4), ph: rnd(6.28), a: rnd(0.25, 0.5), col: '#fff6c8', sway: 0 };
  if (id === 'gelo') { p.vy = rnd(0.012, 0.03); p.vx = rnd(-0.006, 0.006); p.r = rnd(1.4, 3.2); p.col = '#ffffff'; p.a = rnd(0.5, 0.85); p.sway = 7; if (!anywhere) p.y = -10; }
  else if (id === 'noite') { p.vx = rnd(-0.012, 0.012); p.vy = rnd(-0.01, 0.01); p.col = '#d9ff7a'; p.glow = true; p.a = rnd(0.45, 0.8); if (!anywhere) p.y = rnd(H); }
  else if (id === 'espaco') { p.vy = rnd(0.002, 0.007); p.col = '#ffffff'; p.tw = true; p.a = rnd(0.4, 0.9); p.r = rnd(0.8, 2); if (!anywhere) p.y = -10; }
  else if (id === 'praia') { p.vx = rnd(0.012, 0.03); p.vy = rnd(-0.003, 0.003); p.col = '#ffffff'; p.a = rnd(0.35, 0.6); if (!anywhere) { p.x = -10; p.y = rnd(H); } }
  else { p.vy = -rnd(0.008, 0.02); p.vx = rnd(-0.006, 0.006); p.sway = 6; if (!anywhere) p.y = H + 10; }
  if (newAmb.col) p.col = newAmb.col;
  return p;
}
function updAmbient(dt) {
  const th0 = themeById(S.theme), id = th0.amb || (th0.ambCol ? 'x' : th0.id), key = th0.id + W + 'x' + H; newAmb.col = th0.ambCol || '';
  if (key !== ambKey) { ambKey = key; AMB.length = 0; if (id !== 'lcd' && !REDUCED) for (let i = 0; i < 20; i++) AMB.push(newAmb(id, true)); }
  for (let i = 0; i < AMB.length; i++) {
    const p = AMB[i]; p.x += p.vx * dt; p.y += p.vy * dt; p.ph += dt * 0.002;
    if (p.glow && Math.random() < dt * 0.0006) { p.vx = rnd(-0.012, 0.012); p.vy = rnd(-0.01, 0.01); }
    if (p.y < -20 || p.y > H + 20 || p.x < -20 || p.x > W + 20) AMB[i] = newAmb(id, false);
  }
}
function drawAmbient() {
  const inG = G && G.free;
  for (const p of AMB) {
    if (inG && p.glow) continue; // na partida, vaga-lume parecia comida: só aparece no menu
    let a = p.a * (inG ? 0.5 : 1);
    if (p.glow || p.tw) a *= 0.45 + 0.55 * Math.sin(p.ph * 3);
    const x = p.x + Math.sin(p.ph * 2) * p.sway;
    ctx.fillStyle = p.col;
    if (p.glow) { ctx.globalAlpha = Math.max(0, a) * 0.3; ctx.beginPath(); ctx.arc(x, p.y, p.r * 4, 0, 6.283); ctx.fill(); }
    ctx.globalAlpha = Math.max(0, a); ctx.beginPath(); ctx.arc(x, p.y, p.r, 0, 6.283); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/* ---------- quadro a quadro ---------- */
function snakeAlpha(g, s, T) {
  if (!s.bot && g.fx.ghost > 0) return g.fx.ghost < 1500 ? 0.7 + 0.2 * Math.sin(T / 60) : 0.58; // acabando: pulsa mais rápido
  if (s.ghost > 0) return 0.68 + 0.18 * Math.sin(T / 110);
  return 1;
}
// cobra transparente (protegida ou fantasma): é desenhada inteira numa folha à parte e só depois clareada, para as emendas do corpo não aparecerem
let folha = null;
function comAlfa(al, x0, y0, x1, y1, f) { // x0 a y1: parte da tela que ela ocupa
  if (al > 0.99) { ctx.globalAlpha = al; f(ctx); return; }
  if (!folha) folha = document.createElement('canvas');
  if (folha.width !== cv.width || folha.height !== cv.height) { folha.width = cv.width; folha.height = cv.height; }
  const c = folha.getContext('2d'), X = Math.max(0, Math.floor(x0 * DPR)), Y = Math.max(0, Math.floor(y0 * DPR)), w = Math.min(folha.width, Math.ceil(x1 * DPR)) - X, h = Math.min(folha.height, Math.ceil(y1 * DPR)) - Y;
  if (w < 1 || h < 1) return;
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.clearRect(X, Y, w, h); c.setTransform(ctx.getTransform()); f(c);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = al; ctx.drawImage(folha, X, Y, w, h, X, Y, w, h); ctx.restore();
}
function drawPortals(g, T) {
  const C = g.cols, R = g.rows, cell = L.cell, gx = Math.floor(C / 2), gy = Math.floor(R / 2), a = 0.4 + 0.25 * Math.sin(T / 260), th = Math.max(3, cell * 0.16);
  const bars = [[L.bx + (gx - 1) * cell, L.by, cell * 3, th], [L.bx + (gx - 1) * cell, L.by + L.bh - th, cell * 3, th], [L.bx, L.by + (gy - 1) * cell, th, cell * 3], [L.bx + L.bw - th, L.by + (gy - 1) * cell, th, cell * 3]];
  for (const [x, y, w, h] of bars) {
    ctx.fillStyle = `rgba(110,225,255,${a * 0.35})`; roundRect(ctx, x - th, y - th, w + 2 * th, h + 2 * th, th * 1.5); ctx.fill();
    ctx.fillStyle = `rgba(150,240,255,${a + 0.2})`; roundRect(ctx, x, y, w, h, th / 2); ctx.fill();
  }
}
function drawHit(g, T) {
  const h = g.hit;
  let x, y;
  if (h.c >= 0) [x, y] = cellXY(g, h.c);
  else { const [hx, hy] = cellXY(g, h.from); x = hx + DIRS[h.d][0] * L.cell * 0.55; y = hy + DIRS[h.d][1] * L.cell * 0.55; }
  const k = (T % 900) / 900, q = L.cell * 0.2;
  ctx.strokeStyle = `rgba(255,60,80,${1 - k})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, L.cell * (0.35 + k * 0.7), 0, 6.283); ctx.stroke();
  ctx.strokeStyle = '#ff3b4f'; ctx.lineWidth = Math.max(3, L.cell * 0.13); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - q, y - q); ctx.lineTo(x + q, y + q); ctx.moveTo(x + q, y - q); ctx.lineTo(x - q, y + q); ctx.stroke();
}
let RPON = false;
function render(T, dt) {
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.clearRect(0, 0, W, H);
  const g = (G && G.replay ? G.replay.g : G) || D, rp = !!(G && G.replay);
  if (rp !== RPON) { RPON = rp; document.body.classList.toggle('replaying', rp); } // no replay, os controles somem
  if (!g) return;
  if (g.free) {
    renderFree(g, T, dt); drawAmbient(); drawJoy();
    if (G && G.replay) { // faixa de replay
      ctx.font = '600 18px Fredoka, ui-rounded, system-ui, sans-serif'; const tx = 'Replay: toque para pular', tw = ctx.measureText(tx).width + 26, y = H - SA.b - 50, x = (W - tw) / 2;
      ctx.fillStyle = 'rgba(9,40,25,.9)'; roundRect(ctx, x - 22, y - 23, tw + 44, 46, 23); ctx.fill();
      ctx.fillStyle = '#ff5d73'; ctx.beginPath(); ctx.arc(x + 7, y, 6 + Math.sin(T / 200), 0, 6.283); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(tx, x + 26, y + 1);
    }
    if (FL.t > 0) { ctx.fillStyle = `rgba(255,255,255,${FL.t * 0.55})`; ctx.fillRect(0, 0, W, H); FL.t = Math.max(0, FL.t - dt / 240); }
    return;
  }
  renderBoard(g); buildSprites(L.cell);
  let sx = 0, sy = 0;
  if (SH.t > 0) { sx = (Math.random() - 0.5) * 2 * SH.a * SH.t; sy = (Math.random() - 0.5) * 2 * SH.a * SH.t; SH.t = Math.max(0, SH.t - dt / 380); }
  ctx.save(); ctx.translate(sx, sy);
  const intro = G && G.intro !== undefined && G.intro < 1 ? G.intro : 1;
  if (intro < 1) {
    const e = 1 - Math.pow(1 - intro, 3), cxp = L.bx + L.bw / 2, cyp = L.by + L.bh / 2, s = 0.94 + 0.06 * e;
    ctx.globalAlpha = e; ctx.translate(cxp, cyp); ctx.scale(s, s); ctx.translate(-cxp, -cyp);
  }
  ctx.drawImage(boardC, L.bx - L.pad, L.by - L.pad, L.bw + 2 * L.pad, L.bh + 2 * L.pad);
  if (!g.demo && g.maze >= 0) drawPortals(g, T);
  drawFoods(ctx, g, L, T); drawGoles(ctx, L, T); drawParts(ctx, true); ctx.globalAlpha = intro < 1 ? intro : 1;
  const live = g.state === 'play' || g.state === 'paused' || g.state === 'countdown';
  const alpha = live ? clamp(g.acc / curInterval(g), 0, 1) : 1;
  for (let i = g.snakes.length - 1; i >= 0; i--) {
    const s = g.snakes[i], isP = i === 0 && !g.demo;
    if (!s.alive && !(isP && (g.state === 'dying' || g.state === 'over'))) continue;
    const opt = {};
    if (isP && !s.alive) {
      const el = g.time - g.deathT;
      opt.dead = true;
      if (g.cause !== 'tempo' && g.cause !== 'fim') {
        opt.white = el < 260 ? 1 - el / 260 : 0;
        const target = el < 300 ? 0 : Math.floor((el - 300) / 900 * s.body.length);
        while ((g.popped || 0) < Math.min(target, s.body.length)) {
          const [x, y] = cellXY(g, s.body[g.popped]);
          burst(x, y, skinById(s.skin).body[0], 5, 0.2); if (g.popped % 3 === 0) ring(x, y, '#fff', L.cell * 0.2, L.cell * 0.8);
          g.popped = (g.popped || 0) + 1;
        }
        opt.from = g.popped || 0;
        if (opt.from >= s.body.length) continue;
      }
    }
    comAlfa(snakeAlpha(g, s, T) * (intro < 1 ? intro : 1), L.bx - L.cell, L.by - L.cell * 2, L.bx + L.bw + L.cell, L.by + L.bh + L.cell, c => drawSnake(c, g, s, s.alive ? alpha : 1, L, T, opt));
    ctx.globalAlpha = intro < 1 ? intro : 1;
  }
  if (!g.demo && (g.state === 'dying' || g.state === 'over') && g.hit && g.cause !== 'tempo' && g.cause !== 'fim') drawHit(g, T);
  if (!g.demo && modeById(g.mode).bots) drawArenaInfo(g);
  drawParts(ctx, false);
  ctx.restore();
  if (G && G.fx.slow > 0) { ctx.fillStyle = 'rgba(70,150,255,.1)'; ctx.fillRect(L.bx, L.by, L.bw, L.bh); }
  drawAmbient(); drawJoy();
  if (FL.t > 0) { ctx.fillStyle = `rgba(255,255,255,${FL.t * 0.55})`; ctx.fillRect(0, 0, W, H); FL.t = Math.max(0, FL.t - dt / 240); }
}
function drawArenaInfo(g) {
  const c = ctx, fs = 13;
  c.font = `600 ${fs}px Fredoka, ui-rounded, system-ui, sans-serif`; c.textBaseline = 'middle';
  for (const s of g.snakes) {
    if (!s.bot || !s.alive || s.hx === undefined) continue;
    const tw = c.measureText(s.name).width + 14, x = s.hx, y = s.hy - L.cell * 0.95;
    if (S.set.cb && s.team) { c.fillStyle = '#fff'; c.font = '700 12px system-ui, sans-serif'; c.textAlign = 'center'; c.fillText(s.team === 1 ? '●' : '▲', x - tw / 2 - 9, y + 1); c.font = '600 13px Fredoka, ui-rounded, system-ui, sans-serif'; }
    c.fillStyle = s.boss ? 'rgba(120,70,0,.8)' : 'rgba(0,0,0,.45)'; roundRect(c, x - tw / 2, y - 10, tw, 20, 10); c.fill();
    c.fillStyle = s.boss ? '#ffd34d' : '#fff'; c.textAlign = 'center'; c.fillText(s.name, x, y + 1);
  }
}

/* ---------- mascote do menu ---------- */
const MG = { cols: 5, rows: 5, wrap: false, fx: {}, state: 'ready', time: 0, foods: [], snakes: [], demo: true };
const MS = makeSnake(0, true, '', 'jardim');
MS.body = [8, 7, 6, 11, 12, 13, 18, 17, 16]; MS.dir = 1; MS.ang = 0;
MG.snakes = [MS];
function drawMascot(T, dt) {
  const mc = $('#mascot');
  if (!mc || !mc.offsetWidth) return;
  const sz = mc.offsetWidth;
  if (mc.width !== Math.round(sz * DPR)) { mc.width = mc.height = Math.round(sz * DPR); }
  const c = mc.getContext('2d');
  c.setTransform(DPR, 0, 0, DPR, 0, 0); c.clearRect(0, 0, sz, sz);
  MS.skin = S.skin;
  MS.blinkT -= dt; if (MS.blinkOn > 0) MS.blinkOn -= dt; if (MS.blinkT <= 0) { MS.blinkOn = 140; MS.blinkT = rnd(2000, 4500); }
  if (MS.tongue > 0) MS.tongue -= dt; MS.tongueT -= dt; if (MS.tongueT <= 0) { MS.tongue = 280; MS.tongueT = rnd(1500, 3500); }
  MS.lookX = Math.cos(T / 900) * 0.6; MS.lookY = Math.sin(T / 1300) * 0.6;
  const cell = sz / 5.4;
  drawSnake(c, MG, MS, 1, { bx: cell * 0.1, by: cell * 0.2, cell }, T, {});
}

/* ---------- telas e menus ---------- */
let screen = 'menu', vtab = 'skins', rmode = 'livre', rscope = 'local', askFn = null, onlineReq = 0;
const CTRL_NOTE = {
  swipe: 'Deslize o dedo em qualquer lugar da tela para virar. Dá para emendar curvas sem tirar o dedo.',
  joy: 'Encoste o dedo em qualquer lugar e arraste para o lado que quer ir, como um joystick. Pode manter o dedo na tela.',
  dpad: 'Use as setas grandes na parte de baixo da tela. Dá para escorregar o dedo de uma seta para outra.',
  tap: 'Toque no lado esquerdo da tela para virar à esquerda e no direito para virar à direita.'
};
function ctrlNote(c) {
  if (c === 'joy' && S.set.joyfix) return 'Arraste a bolinha do joystick, no canto da tela, para o lado que quer ir. Pode deixar o dedo nele.';
  return c === 'dpad' && LAND ? 'Use as setas grandes ao lado do tabuleiro. Dá para escorregar o dedo de uma seta para outra.' : CTRL_NOTE[c];
}
const ORIENT_NOTE = {
  auto: 'A tela acompanha o celular: em pé ou deitado. Se a rotação estiver travada, escolha Deitada.',
  port: 'O jogo fica sempre em pé, mesmo com o celular de lado.',
  land: 'O jogo fica sempre deitado. Vire o celular de lado para jogar.'
};
function syncOrientBtn() {
  const b = $('#borient'); if (!b) return;
  b.setAttribute('aria-label', LAND ? 'Pôr a tela em pé' : 'Deitar a tela'); b.title = b.getAttribute('aria-label');
  b.querySelector('use').setAttribute('href', LAND ? '#i-rotp' : '#i-rotl');
}
function showScreen(id) {
  for (const e of $$('.scr')) e.classList.toggle('on', e.id === id);
  screen = id;
  if (id === 'menu') renderMenu();
  else if (id === 'skins') renderVisual();
  else if (id === 'shop') renderShop();
  else if (id === 'pass') { renderPass(); const r = $('#passbox .pr[data-n="' + Math.max(1, passLvl(S.passe.p)) + '"]'); if (r && passLvl(S.passe.p) > 2) $('#pass .pane').scrollTop = Math.max(0, r.offsetTop - 180); else $('#pass .pane').scrollTop = 0; }
  else if (id === 'rank') renderRank();
  else if (id === 'ach') renderAch();
  else if (id === 'set') renderSettings();
}
/* nível: cada partida dá experiência; subir de nível dá moedas */
function lvlInfo(xp) { let l = 1, need = 120; xp = Math.max(0, xp | 0); while (xp >= need) { xp -= need; l++; need = Math.round(120 * Math.pow(l, 1.25)); } return { l, cur: xp, need }; }
function addXp(n) { const a = lvlInfo(S.xp).l; S.xp = (S.xp | 0) + Math.max(0, Math.round(n)); const b = lvlInfo(S.xp).l; let coins = 0; for (let l = a + 1; l <= b; l++) coins += 30 + l * 5; if (coins) { S.coins += coins; setTimeout(() => { toast(`Nível ${b}! +${coins} moedas`, 'crown'); Snd.ach(); }, 900); } return coins; }
function cabeTopo() { const t = $('#menu .top'), n = t && t.querySelector('.lvl'); if (!n) return; n.hidden = false; n.hidden = t.scrollWidth > t.clientWidth + 1; } // muitas moedas numa tela estreita: o nível dá lugar a elas
function updateCoins() { const lv = lvlInfo(S.xp); $('#mlvn').textContent = 'Nv. ' + lv.l; $('#mlvb').style.width = Math.round(lv.cur / lv.need * 100) + '%'; $('#mcoins').textContent = fmt(S.coins); for (const e of $$('.ccount')) e.textContent = fmt(S.coins); if (screen === 'menu') cabeTopo(); }
function toast(msg, icon) {
  const box = $('#toasts'), el = document.createElement('div');
  el.className = 'toast';
  el.innerHTML = `<svg class="i"><use href="#i-${icon || 'star'}"/></svg><span></span>`;
  el.querySelector('span').textContent = msg;
  box.appendChild(el);
  while (box.children.length > 3) box.firstChild.remove();
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 320); }, 2700);
}
// mandar um texto para os amigos: no celular abre a lista de aplicativos (WhatsApp e outros); no PC copia
const daPraEnviar = () => !!APP || (typeof navigator.share === 'function' && matchMedia('(pointer:coarse)').matches);
function mandar(t, ok, falhou) {
  if (APP) { appDo('compartilhar', t); return; }
  const copia = () => { try { navigator.clipboard.writeText(t).then(() => toast(ok, 'check'), () => toast(falhou, 'help')); } catch (e) { toast(falhou, 'help'); } };
  if (daPraEnviar()) { try { navigator.share({ text: t }).catch(e => { if (!e || e.name !== 'AbortError') copia(); }); return; } catch (e) { } }
  copia();
}
function openModal(id) {
  const m = $('#' + id); m.classList.add('on');
  const f = m.querySelector('.btn.gold:not([hidden]):not(:disabled)') || m.querySelector('.btn:not([hidden])'); setTimeout(() => { try { f && m.classList.contains('on') && f.focus({ preventScroll: true }); } catch (e) { } }, id === 'mrev' ? 1200 : id === 'mover' ? 700 : 60); // reviver gasta moedas: quem ainda está apertando a barra de espaço não compra sem querer
}
function closeModal(id) { $('#' + id).classList.remove('on'); }
function closeAllModals() { for (const m of $$('.modal')) m.classList.remove('on'); }
function ask(title, text, yes, fn, no, x) { const cv = $('#acv'); cv.hidden = $('#anota').hidden = !x; $('#aapel').hidden = true; if (x) mostraItem(cv, x); $('#atitle').textContent = title; $('#atext').textContent = text; $('#ayes').textContent = yes; $('#ano').textContent = no || 'Cancelar'; askFn = fn; openModal('mask'); }
function trail(C, x, y, path) {
  const cells = [y * C + x];
  for (const ch of path) { const d = 'URDL'.indexOf(ch); x = (x + DIRS[d][0] + C) % C; y += DIRS[d][1]; cells.push(y * C + x); }
  return cells;
}
function fakeGame(C, R, wrap) { return { cols: C, rows: R, wrap: !!wrap, fx: {}, state: 'ready', time: 0, foods: [], snakes: [], demo: true, obst: [] }; }
function prepCanvas(cvs) {
  const w = cvs.offsetWidth, h = cvs.offsetHeight;
  if (!w || !h) return null;
  const k = DPR * (document.body.classList.contains('wide') ? UZ : 1); // janela ampliada no PC: desenha com mais pontos para não borrar
  cvs.width = Math.round(w * k); cvs.height = Math.round(h * k);
  const c = cvs.getContext('2d'); c.setTransform(k, 0, 0, k, 0, 0);
  return { c, w, h };
}
function sceneSnake(C, id, skin, x, y, path) {
  const s = makeSnake(id, true, '', skin);
  s.body = trail(C, x, y, path); s.dir = OPP('URDL'.indexOf(path[0])); s.ang = DANG[s.dir]; s.lookX = 0.7;
  return s;
}

/* menu: carrossel de modos com miniaturas desenhadas pelo próprio motor */
const PREV = {
  classico: { walls: true, s: [[null, 11, 4, 'LLLLLDDLL']], f: [['fruit', 0, 15, 4]] },
  infinito: { wrap: true, s: [[null, 2, 3, 'LLLLLL']], f: [['fruit', 1, 8, 3], ['magnet', 0, 12, 6]] },
  labirinto: { maze: true, s: [[null, 10, 5, 'LLLUU']], f: [['fruit', 2, 11, 2]] },
  tempo: { wrap: true, s: [[null, 9, 4, 'LLLDLL']], f: [['fruit', 3, 13, 4], ['fruit', 4, 3, 1], ['clock', 0, 15, 2]] },
  arena: { walls: true, s: [[null, 6, 5, 'LLLU'], ['coral', 13, 2, 'RRRDD'], ['oceano', 14, 6, 'RRRU']], f: [['pellet', 0, 9, 5], ['pellet', 0, 10, 5], ['fruit', 0, 9, 2]] },
  duelo: { walls: true, s: [[null, 5, 3, 'DDDL'], ['coral', 13, 3, 'DDDR']], f: [['fruit', 0, 9, 2], ['fruit', 2, 9, 6]] },
  zen: { wrap: true, s: [[null, 10, 2, 'LLLDDRRRRRDDLLLLL']], f: [['fruit', 4, 14, 2]] }
};
function drawFreePreview(cvs, id) { // cada modo 360° tem a sua cena
  const p = prepCanvas(cvs); if (!p) return;
  const { c, w, h } = p, R = 8, cell = h / R, C = Math.ceil(w / cell), g = fakeGame(C, R, false), th = themeById(S.theme), X = w / cell;
  drawBoardTo(c, 0, 0, cell, g, th, false);
  const lay = { bx: 0, by: 0, cell };
  const mk = (skin, hx, f, len, dir, n) => {
    const s = fSnake(0, true, '', skin); s.len = len; s.pts = [];
    for (let i = 1; i < (n || 90); i++) { const x = hx - dir * i * 0.18; s.pts.push(x, f(x)); }
    s.x = hx; s.y = f(hx); s.ang = Math.atan2(f(hx) - f(hx - dir * 0.2), dir * 0.2); s.lookX = 0.8; fSync(s);
    return s;
  };
  const wave = (y0, amp, k, ph) => x => y0 + amp * Math.sin(x * k + (ph || 0));
  const rivals = ['coral', 'oceano', 'tigre', 'galaxia', 'abelha'].filter(k => k !== S.skin);
  const fruit = (x, y, v) => ({ x, y, t: 'fruit', v, born: -1e5, ttl: 0, ph: v }), dot = (x, y, i) => ({ x, y, t: 'pellet', born: -1e5, ttl: 0, ph: i, col: i % 2 ? '#ff7a8a' : '#5fd4ff' });
  const portal = (x, y, col) => { const px = x * cell, py = y * cell, r = cell * 1.05; const gr = c.createRadialGradient(px, py, r * 0.4, px, py, r * 1.9); gr.addColorStop(0, col + 'aa'); gr.addColorStop(1, col + '00'); c.fillStyle = gr; c.beginPath(); c.arc(px, py, r * 1.9, 0, 6.283); c.fill(); c.fillStyle = '#140a28'; c.beginPath(); c.arc(px, py, r, 0, 6.283); c.fill(); c.strokeStyle = col; c.lineCap = 'round'; for (let q = 0; q < 3; q++) { c.lineWidth = Math.max(2, cell * (0.2 - q * 0.04)); c.beginPath(); c.arc(px, py, r * (1 - q * 0.27), q * 2.1 + 0.6, q * 2.1 + 2.4); c.stroke(); } };
  const wall = (x, y, ww, hh) => { const rx = x * cell, ry = y * cell, rw = ww * cell, rh = hh * cell; c.fillStyle = 'rgba(0,0,0,.24)'; roundRect(c, rx + 2, ry + 3, rw, rh, 4); c.fill(); c.fillStyle = '#7d848f'; roundRect(c, rx, ry, rw, rh, 4); c.fill(); c.fillStyle = '#a4abb5'; roundRect(c, rx + 2, ry + 1.5, rw - 4, rh - 6, 3); c.fill(); c.strokeStyle = '#4c525c'; c.lineWidth = 2; roundRect(c, rx, ry, rw, rh, 4); c.stroke(); };
  const tag = (t, x, y, bg) => { c.font = '700 13px Fredoka, ui-rounded, system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; const tw = c.measureText(t).width + 14; c.fillStyle = bg || 'rgba(0,0,0,.5)'; roundRect(c, x - tw / 2, y - 10, tw, 20, 10); c.fill(); c.fillStyle = '#fff'; c.fillText(t, x, y + 1); };
  const stickAt = (x, y) => { c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 2.5; c.beginPath(); c.arc(x, y, 15, 0, 6.283); c.stroke(); c.fillStyle = 'rgba(255,255,255,.95)'; c.beginPath(); c.arc(x + 6, y - 5, 7, 0, 6.283); c.fill(); };
  const big = (t, x, y, k) => { const sp = SPR[t], sz = cell * (k || 2.4); if (!sp) return; c.fillStyle = 'rgba(0,0,0,.2)'; c.beginPath(); c.ellipse(x * cell, y * cell + sz * 0.36, sz * 0.3, sz * 0.1, 0, 0, 6.283); c.fill(); c.drawImage(sp, x * cell - sz / 2, y * cell - sz / 2, sz, sz); }; // o item que dá nome ao modo aparece grande
  let foods = [dot(4.2, 2.1, 0), dot(9.5, 6.6, 1), dot(X * 0.86, 4.6, 2), fruit(X * 0.68, 6.8, 3), fruit(6.8, 6.2, 4)], snakes = [], after = null, stick = true;
  const me = (hx, f, len, dir, n) => mk(S.skin, hx, f, len, dir, n);
  if (id === 'tesouro') {
    foods = [dot(4, 6.4, 0), fruit(7.5, 1.6, 1)];
    snakes = [mk(rivals[0], X * 0.88, wave(1.5, 0.4, 1.2), 7, -1, 40), me(X * 0.6, wave(4.1, 1.1, 0.8, 0.4), 10, 1)];
    after = () => { portal(2.6, 2.6, '#c38bff'); const px = X * 0.74 * cell, py = 3.9 * cell; c.strokeStyle = 'rgba(255,216,77,.9)'; c.lineWidth = 2.5; c.setLineDash([5, 5]); c.beginPath(); c.arc(px, py, cell * 1.7, 0, 6.283); c.stroke(); c.setLineDash([]); big('chest', X * 0.74, 3.9, 2.8); };
  } else if (id === 'fugitivo') {
    foods = [];
    snakes = [mk(rivals[0], X * 0.36, wave(2.2, 0.6, 1, 1), 8, 1, 60), mk(rivals[1], X * 0.3, wave(4.3, 0.5, 1.1), 8, 1, 60), mk(rivals[2], X * 0.38, wave(6.4, 0.6, 0.9, 2), 8, 1, 60), me(X * 0.72, wave(4.2, 0.9, 0.9, 0.5), 8, 1, 42)];
    after = () => { portal(X * 0.9, 3.4, '#ffb14d'); const gr = c.createLinearGradient(0, 0, w * 0.5, 0); gr.addColorStop(0, 'rgba(255,40,60,.45)'); gr.addColorStop(1, 'rgba(255,40,60,0)'); c.fillStyle = gr; c.fillRect(0, 0, w * 0.5, h); big('dash', X * 0.6, 6.7, 1.9); big('freeze', X * 0.52, 1.3, 1.9); big('bomb', X * 0.76, 1.5, 1.9); };
    stick = false;
  } else if (id === 'infinito') {
    foods = [fruit(5, 2, 0), fruit(X * 0.6, 6.3, 2), dot(X * 0.4, 2.4, 1)];
    snakes = [mk(rivals[0], X * 0.6, wave(1.9, 0.6, 1.1, 1), 6, -1, 50), me(X + 0.4, wave(4.4, 0.8, 0.8), 9, 1, 46), me(1.5, wave(4.4, 0.8, 0.8, -X * 0.8), 2, 1, 9)];
    after = () => { c.setLineDash([7, 6]); c.strokeStyle = th.dark ? 'rgba(150,220,255,.7)' : 'rgba(255,255,255,.9)'; c.lineWidth = 3; c.strokeRect(2, 2, w - 4, h - 4); c.setLineDash([]); };
  } else if (id === 'labirinto') {
    foods = [fruit(X * 0.5, 1.7, 1), fruit(X * 0.83, 6.5, 3), dot(3, 6.5, 0)];
    snakes = [me(X * 0.62, wave(4.6, 1.2, 0.75, 0.6), 9, 1, 45)];
    after = () => { wall(1.5, 0.6, 1, 2.3); wall(1.5, 1.9, 3.4, 1); wall(X * 0.6, 0.7, 1, 2); wall(X * 0.78, 4.4, 1, 2.6); wall(1.2, 6.2, 3.6, 1); portal(X * 0.9, 2.2, '#c38bff'); };
  } else if (id === 'tempo') {
    foods = [fruit(5, 6.3, 0), fruit(8.6, 2, 2), fruit(X * 0.9, 6.6, 4), dot(3, 3, 1)];
    snakes = [mk(rivals[0], X * 0.85, wave(1.8, 0.5, 1.2), 6, -1, 45), me(X * 0.6, wave(4.4, 1.3, 0.75), 10, 1)];
    after = () => { c.fillStyle = 'rgba(0,0,0,.4)'; roundRect(c, w * 0.2, 6, w * 0.6, 9, 4.5); c.fill(); c.fillStyle = '#ffd84d'; roundRect(c, w * 0.2, 6, w * 0.38, 9, 4.5); c.fill(); big('clock', X * 0.76, 4.5, 2.6); };
  } else if (id === 'arena') {
    foods = [fruit(X * 0.5, 6.4, 0), fruit(X * 0.2, 2.2, 3)];
    snakes = [mk(rivals[0], X * 0.82, wave(2.2, 0.5, 1.1), 7, -1, 50), mk(rivals[1], X * 0.26, wave(6.2, 0.5, 1, 1), 7, 1, 50), mk(rivals[2], X * 0.8, wave(6.1, 0.4, 1.3, 2), 6, -1, 40), me(X * 0.56, wave(4, 0.9, 0.9), 9, 1, 60)];
    after = () => { c.strokeStyle = th.edge; c.lineWidth = 9; c.strokeRect(4, 4, w - 8, h - 8); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2; c.strokeRect(9.5, 9.5, w - 19, h - 19); };
  } else if (id === 'duelo') {
    foods = [fruit(X * 0.5, 6.6, 0), fruit(X * 0.5, 1.5, 2)];
    snakes = [mk(S.skin === 'coral' ? 'oceano' : 'coral', X * 0.62, wave(4.6, 1, 0.8, 1), 8, -1, 60), me(X * 0.38, wave(3.6, 1, 0.8), 8, 1, 60)];
    after = () => { tag('VS', w / 2, h / 2, '#e23b4e'); stickAt(24, h - 22); stickAt(w - 26, h - 22); };
    stick = false;
  } else if (id === 'zen') {
    foods = [fruit(X * 0.82, 2.2, 0), fruit(4, 6.2, 2), dot(X * 0.5, 6.8, 0), dot(X * 0.3, 1.6, 1)];
    snakes = [me(X * 0.74, wave(4.2, 1.9, 0.62), 16, 1, 120)];
    after = () => { c.setLineDash([7, 6]); c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 2.5; c.strokeRect(2, 2, w - 4, h - 4); c.setLineDash([]); c.fillStyle = 'rgba(255,255,255,.14)'; c.fillRect(0, 0, w, h); };
  } else {
    snakes = [mk('coral', X * 0.8, wave(1.9, 0.7, 1.1, 1), 6, -1), me(X * 0.64, wave(4.3, 1.7, 0.72), 10, 1)];
    if (id === 'livre') { snakes.unshift(mk('chefao', X * 0.5, wave(6.6, 0.35, 0.8, 1), 60, 1, 55)); snakes[2] = me(X * 0.64, wave(3.4, 1.1, 0.72), 10, 1); }
  }
  g.foods = foods; drawFoods(c, g, lay, 0);
  for (const s of snakes) { const P = buildFreePath(s), k = fThick(s); if (k > 1.02 && P.n > 1) { for (let i = 0; i < P.n; i++) { P.x[i] = (P.x[i] + 0.5) / k - 0.5; P.y[i] = (P.y[i] + 0.5) / k - 0.5; P.a[i] /= k; } drawSnakeAt(c, g, s, skinById(s.skin), P, { bx: 0, by: 0, cell: cell * k }, 0, 0, 0, {}, false); } else drawSnakeAt(c, g, s, skinById(s.skin), P, lay, 0, 0, 0, {}, false); }
  if (after) after();
  if (id === 'online') { tag('Você', w * 0.62, h * 0.3); tag('Amigo', w * 0.86, h * 0.36); return; }
  if (id === 'royale') { c.save(); c.beginPath(); c.rect(0, 0, w, h); c.rect(w * 0.16, h * 0.12, w * 0.68, h * 0.76); c.clip('evenodd'); c.fillStyle = 'rgba(200,30,50,.5)'; c.fillRect(0, 0, w, h); c.restore(); c.strokeStyle = 'rgba(255,70,90,.9)'; c.lineWidth = 3; c.strokeRect(w * 0.16, h * 0.12, w * 0.68, h * 0.76); return; }
  if (stick) stickAt(w - 26, h - 24);
}
function drawModePreview(cvs, id) {
  if (modeById(id).free) { drawFreePreview(cvs, id); return; }
  const p = prepCanvas(cvs); if (!p) return;
  const { c, w, h } = p, R = 8, cell = h / R, C = Math.ceil(w / cell), sc = PREV[id], th = themeById(S.theme);
  const g = fakeGame(C, R, sc.wrap);
  if (sc.maze) { g.obst = mazeWalls(C, R, 0); for (const [x, y] of [[4, 3], [5, 3], [4, 4], [5, 4], [14, 3], [15, 3], [14, 4], [15, 4]]) g.obst.push(y * C + x); }
  drawBoardTo(c, 0, 0, cell, g, th, false);
  if (sc.walls) { c.strokeStyle = th.edge; c.lineWidth = 6; c.strokeRect(3, 3, w - 6, h - 6); }
  if (sc.wrap) { c.setLineDash([7, 6]); c.strokeStyle = th.dark ? 'rgba(150,220,255,.5)' : 'rgba(255,255,255,.75)'; c.lineWidth = 2.5; c.strokeRect(2, 2, w - 4, h - 4); c.setLineDash([]); }
  const lay = { bx: 0, by: 0, cell };
  g.foods = sc.f.map(([t, v, x, y]) => ({ c: y * C + x, t, v, born: -1e5, ttl: 0, ph: x, col: '#ff6b6b' }));
  drawFoods(c, g, lay, 0);
  sc.s.forEach(([skin, x, y, path], i) => drawSnake(c, g, sceneSnake(C, i, skin || S.skin, x, y, path), 1, lay, 0, {}));
}
function buildMenu() {
  $('#modes').innerHTML = MODES.map(m => `<button class="mode" data-m="${m.id}" aria-pressed="false"><canvas aria-hidden="true"></canvas><span class="mt"><b>${esc(m.name)}</b><small data-best></small></span><p>${esc(m.desc)}</p></button>`).join('');
  for (const b of $$('.mode')) b.addEventListener('click', () => { Snd.init(); if (S.mode === b.dataset.m) { wantFull(); startGame(S.mode); } else selectMode(b.dataset.m, true); });
  let st = 0;
  $('#modes').addEventListener('scroll', () => {
    clearTimeout(st);
    st = setTimeout(() => {
      const box = $('#modes'), mid = box.scrollLeft + box.clientWidth / 2;
      let best = null, bd = 1e9;
      for (const b of $$('.mode')) { const d = Math.abs(b.offsetLeft + b.offsetWidth / 2 - mid); if (d < bd) { bd = d; best = b; } }
      if (best && best.dataset.m !== S.mode) selectMode(best.dataset.m, false);
    }, 110);
  }, { passive: true });
  $('#mprev').onclick = () => stepMode(-1);
  $('#mnext').onclick = () => stepMode(1);
  for (const b of $$('#speed button')) b.addEventListener('click', () => { S.speed = +b.dataset.v; save(); Snd.click(); for (const x of $$('#speed button')) x.setAttribute('aria-pressed', x === b); });
  $('#bplay').onclick = () => { wantFull(); startGame(S.mode); };
  for (const b of $$('[data-go]')) b.addEventListener('click', () => { Snd.init(); Snd.click(); showScreen(b.dataset.go); });
  for (const b of $$('[data-back]')) b.addEventListener('click', () => { Snd.click(); showScreen('menu'); });
}
function stepMode(k) { const i = MODES.findIndex(m => m.id === S.mode); selectMode(MODES[(i + k + MODES.length) % MODES.length].id, true); }
function selectMode(id, center) {
  S.mode = id; save(); Snd.click();
  for (const b of $$('.mode')) b.setAttribute('aria-pressed', b.dataset.m === id);
  if (center) centerMode(true);
}
function centerMode(smooth) {
  const box = $('#modes'), b = $(`.mode[data-m="${S.mode}"]`);
  if (!b) return;
  box.scrollTo({ left: b.offsetLeft - (box.clientWidth - b.offsetWidth) / 2, behavior: smooth && !REDUCED ? 'smooth' : 'auto' });
}
function renderMenu() {
  updateCoins(); syncOrientBtn(); syncFullBtn();
  buildSprites(L.cell);
  for (const b of $$('.mode')) {
    const id = b.dataset.m;
    b.setAttribute('aria-pressed', id === S.mode);
    { const F = fugAtual(); b.querySelector('[data-best]').textContent = id === 'fugitivo' ? 'Fase ' + F.n + ' · ' + mmss(F.t) : S.best[id] ? 'Recorde ' + fmt(S.best[id]) : ''; }
    drawModePreview(b.querySelector('canvas'), id);
  }
  for (const b of $$('#speed button')) b.setAttribute('aria-pressed', +b.dataset.v === S.speed);
  $('[data-go="shop"].tile').classList.toggle('dot', todayOffers().some(x => !hasIt(x) && x.price <= S.coins));
  $('[data-go="skins"]').classList.toggle('dot', SKINS.some(sk => !sk.lock && !sk.ch && !isPremium('sk', sk) && !S.owned.includes(sk.id) && sk.custo <= S.coins));
  { const t = passSync(); $('[data-go="pass"]').classList.toggle('dot', !!t && passPronto(t, S.passe.p, S.passe.got).length > 0); }
  $('[data-go="ach"]').classList.toggle('dot', ensureDaily().got.length < 3);
  requestAnimationFrame(() => centerMode(false));
}

/* visual: skins e cenários */
// prévia dos itens: cobra em curva (como no 360°), ondulando quando T muda
const RARBG = [['#5f9a72', '#24523a'], ['#4aa3e8', '#174a86'], ['#a66bf0', '#4a1f86'], ['#ffb84a', '#a33a1c']];
function curvySnake(skin, id, T, n) {
  const h = [...String(id)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 5), v = h % 4, s = fSnake(0, true, '', skin), pts = [];
  const N = n || 52, ph = (h % 7) * 0.5 + T / 520, amp = [1.25, 1.05, 1.4, 0.9][v], cyc = [1.5, 1.2, 1.9, 1.35][v], tilt = [-0.12, 0.22, 0, -0.3][v];
  let x = 0, y = 0;
  for (let i = 0; i < N; i++) { pts.push(x, y); const a = tilt + amp * Math.sin(ph - i / N * cyc * 6.283); if (!i) s.ang = a; x -= Math.cos(a) * 0.2; y -= Math.sin(a) * 0.2; }
  s.pts = pts; s.len = N * 0.2; return s;
}
function drawCurvy(c, w, h, skin, id, T, o) {
  o = o || {}; const s = curvySnake(skin, id, T, o.n), p = s.pts; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  // enquadra pela média do movimento, para a cobra não tremer de tamanho
  for (let i = 0; i < p.length; i += 2) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); y0 = Math.min(y0, p[i + 1]); y1 = Math.max(y1, p[i + 1]); }
  const cell = o.cell || Math.min(w / 10.5, h / 5.6), ox = w * (o.cx || 0.5) / cell - (x0 + x1) / 2, oy = h * (o.cy || 0.52) / cell - (y0 + y1) / 2;
  for (let i = 0; i < p.length; i += 2) { p[i] += ox; p[i + 1] += oy; }
  s.x = p[0]; s.y = p[1]; s.lookX = 0.8; fSync(s);
  const g = fakeGame(Math.ceil(w / cell), Math.ceil(h / cell)), P = buildFreePath(s);
  if (o.before) o.before(s, cell);
  drawSnakeAt(c, g, s, skinById(skin), P, { bx: 0, by: 0, cell }, 0, 0, T, {}, false);
}
function drawCardPreview(cvs, T) {
  const p = prepCanvas(cvs); if (!p) return; T = T || 0;
  const { c, w, h } = p, d = cvs.dataset;
  if (d.th) {
    const C = 8, cell = w / C, R = Math.ceil(h / cell), g = fakeGame(C, R);
    drawBoardTo(c, 0, 0, cell, g, themeById(d.th), false);
    g.foods = [{ c: C + 6, t: 'fruit', v: 0, born: -1e5, ttl: 0, ph: 0 }]; drawFoods(c, g, { bx: 0, by: 0, cell }, 0);
    drawCurvy(c, w, h, S.skin, d.th, T, { cy: 0.6, cx: 0.46 }); return;
  }
  const it = d.tr ? trailById(d.tr) : skinById(d.sk || S.skin), rr = d.tr ? 0 : it.lock ? 3 : rarOf(it.price), col = d.tr ? ['#33507a', '#141d38'] : RARBG[rr];
  const gr = c.createRadialGradient(w / 2, h * 0.42, 4, w / 2, h * 0.5, Math.max(w, h) * 0.72); gr.addColorStop(0, col[0]); gr.addColorStop(1, col[1]);
  c.fillStyle = gr; c.fillRect(0, 0, w, h);
  c.fillStyle = 'rgba(255,255,255,.07)'; for (const [x, y, r] of [[0.14, 0.8, 0.34], [0.88, 0.16, 0.28], [0.7, 0.98, 0.2]]) { c.beginPath(); c.arc(w * x, h * y, h * r, 0, 6.283); c.fill(); }
  if (d.tr) { // efeito: as partículas saem do rabo da cobra
    const r = seeded(it.id.length * 97 + 3);
    drawCurvy(c, w, h, S.skin, 'x', T, { n: 30, cx: 0.7, before: (s, cell) => {
      const q = s.pts, tx = q[q.length - 2] * cell, ty = q[q.length - 1] * cell, n = Math.max(14, Math.round(tx / cell * 5));
      for (let i = 0; i < n && it.cols.length; i++) { const k = (i / n + r() * 0.05 + T / 2600) % 1, jy = (r() - 0.5) * (0.5 + k * 1.5) * cell; drawTrailBit(c, it.id, tx * (1 - k) + cell * 0.5, ty + jy - (it.up ? k * cell * 0.8 : 0), cell * (0.13 + r() * 0.13), it.cols[i % it.cols.length], 1 - k * 0.85); }
    } }); return;
  }
  drawCurvy(c, w, h, it.id, it.id, T);
}
let shopRaf = 0, shopLast = 0;
function shopAnim() { // só o destaque e a janela do item se mexem
  cancelAnimationFrame(shopRaf); if (REDUCED) return;
  const f = T => { const cv = [...$$('#mitem.on canvas[data-anim]')].concat(screen === 'shop' ? [...$$('#hero canvas')] : []); if (!cv.length) return; if (T - shopLast > 32) { shopLast = T; for (const x of cv) drawCardPreview(x, T); } shopRaf = requestAnimationFrame(f); };
  shopRaf = requestAnimationFrame(f);
}
// desafios: skins, fundos e rastros que não se compram; liberam quando a meta é batida
function checkUnlocks(quiet) {
  let n = 0; const say = (what, o) => { n++; if (!quiet) setTimeout(() => { toast(`Desafio cumprido! ${what} ${o.name} ${what === 'Skin' ? 'liberada' : 'liberado'}.`, 'crown'); Snd.ach(); }, 1600 + n * 900); };
  for (const o of SKINS) if (o.ch && !S.owned.includes(o.id) && chDone(o)) { S.owned.push(o.id); say('Skin', o); }
  for (const o of TRAILS) if (o.ch && !S.trails.includes(o.id) && chDone(o)) { S.trails.push(o.id); say('Efeito', o); }
  for (const o of THEMES) if (o.ch && !S.unl.includes(o.id) && chDone(o)) { S.unl.push(o.id); say('Fundo', o); }
  return n;
}
function renderVisual() {
  if (checkUnlocks()) save();
  updateCoins(); buildSprites(L.cell);
  for (const b of $$('#vtabs button')) b.setAttribute('aria-pressed', b.dataset.t === vtab);
  const inUse = '<span class="btn leaf"><svg class="i"><use href="#i-check"/></svg>Em uso</span>';
  $('#vgrid').innerHTML = vtab === 'trails'
    ? TRAILS.filter(t => shown('tr', t)).map(t => {
      const own = hasIt({ k: 'tr', o: t }), eq = S.trail === t.id;
      const act = eq ? inUse : own ? `<button class="btn" data-tuse="${t.id}">Usar</button>`
        : t.ch ? `<span class="lk">${esc(chTxt(t))}</span>`
        : payBtn('tr', t);
      return `<div class="card${eq ? ' eq' : ''}"><canvas data-tr="${t.id}" aria-hidden="true"></canvas><span class="nm">${esc(t.name)}</span>${act}</div>`;
    }).join('')
    : vtab === 'skins'
    ? SKINS.filter(sk => shown('sk', sk)).map(sk => {
      const own = hasIt({ k: 'sk', o: sk }), eq = S.skin === sk.id;
      const edit = sk.custom ? '<button class="btn ghost" data-skedit="1" style="margin-top:6px">Editar</button>' : '';
      const act = (eq ? inUse : own ? `<button class="btn" data-use="${sk.id}">Usar</button>`
        : sk.lock ? `<span class="lk">${esc(chTxt(sk))}</span>`
        : isPremium('sk', sk) ? payBtn('sk', sk) : `<button class="btn gold" data-buy="${sk.id}"${S.coins < sk.custo ? ' data-short="1"' : ''}><i class="coin s"></i>${fmt(sk.custo)}</button>`) + edit;
      return `<div class="card${eq ? ' eq' : ''}">${sk.price > 0 && !sk.lock ? rarTag(sk.price) : ''}<canvas data-sk="${sk.id}" aria-hidden="true"></canvas><span class="nm">${esc(sk.name)}</span>${act}</div>`;
    }).join('')
    : THEMES.filter(th => shown('th', th)).map(th => {
      const eq = S.theme === th.id, own = hasIt({ k: 'th', o: th });
      const act = eq ? inUse : th.ch && !own ? `<span class="lk">${esc(chTxt(th))}</span>` : own ? `<button class="btn" data-theme="${th.id}">Usar</button>`
        : `<button class="btn gold" data-thbuy="${th.id}"${S.coins < th.custo ? ' data-short="1"' : ''}><i class="coin s"></i>${fmt(th.custo)}</button>`;
      return `<div class="card${eq ? ' eq' : ''}"><canvas data-th="${th.id}" aria-hidden="true"></canvas><span class="nm">${esc(th.name)}</span>${act}</div>`;
    }).join('');
  requestAnimationFrame(() => { for (const cvs of $$('#vgrid canvas')) drawCardPreview(cvs); });
}
/* lojinha: itens pagos (Mercado Pago), ofertas do dia, baú surpresa com moedas, cenários e skins comuns */
const RAR = ['Comum', 'Rara', 'Épica', 'Lendária'];
const rarOf = p => p <= 100 ? 0 : p <= 200 ? 1 : p <= 300 ? 2 : 3;
const rarTag = p => `<span class="rar r${rarOf(p)}">${RAR[rarOf(p)]}</span>`;
const CHEST_PRICE = 120 * COIN_X;
const faltam = n => n === 1 ? 'Falta 1 moeda' : `Faltam ${fmt(n)} moedas`;
const byKind = (k, id) => k === 'ps' ? PASSES.find(t => t.id === id) : k === 'sk' ? skinById(id) : k === 'tr' ? trailById(id) : themeById(id);
const hasIt = x => x.k === 'ps' ? PAGO.has('ps-' + x.o.id) : ehPago(x.k, x.o) && !pagoOk(x.k, x.o) ? false : isPremium(x.k, x.o) ? true : x.k === 'sk' ? S.owned.includes(x.o.id) : x.k === 'tr' ? S.trails.includes(x.o.id) : x.o.ch ? S.unl.includes(x.o.id) : !x.o.price || S.themes.includes(x.o.id);
function giveIt(x) {
  if (x.k === 'ps') { passCompra(x.o.id); return; }
  const pg = isPremium(x.k, x.o); if (ehPago(x.k, x.o) && !pagoOk(x.k, x.o)) return; // sem recibo não entrega
  if (x.k === 'sk') { if (!pg && !S.owned.includes(x.o.id)) S.owned.push(x.o.id); S.skin = x.o.id; if (D) D.snakes[0].skin = S.skin; }
  else if (x.k === 'tr') { if (!pg && !S.trails.includes(x.o.id)) S.trails.push(x.o.id); S.trail = x.o.id; }
  else { if (x.o.ch) { if (!S.unl.includes(x.o.id)) S.unl.push(x.o.id); } else if (!S.themes.includes(x.o.id)) S.themes.push(x.o.id); S.theme = x.o.id; boardKey = ''; drawHouse(); }
}
function payBtn(k, o) { return `<button class="btn pay" data-pay="${k}:${o.id}">${esc(payPrice(k, o))}</button>`; }
const shown = (k, o) => o.pass ? hasIt({ k, o }) || (passNow() || {}).id === o.pass[0] && (o.pass[1] === 'f' || passVende(passNow())) : !isPremium(k, o) || onSale(k, o) || hasIt({ k, o }); // no aplicativo, item pago sem produto no Google Play não aparece
function coinPool() { // o que dá para ganhar com moedas e ainda não é seu: skins comuns e cenários
  return SKINS.filter(k => k.price > 0 && !k.lock && !k.custom && !isPremium('sk', k) && !S.owned.includes(k.id)).map(o => ({ k: 'sk', o }))
    .concat(THEMES.filter(t => t.price > 0 && !S.themes.includes(t.id)).map(o => ({ k: 'th', o })));
}
function todayOffers() { // três ofertas com moedas por dia, iguais o dia todo, com 30% a 40% de desconto
  const r = seeded([...dayKey()].reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 7));
  const all = SKINS.filter(k => k.price > 0 && !k.lock && !k.custom && !isPremium('sk', k)).map(o => ({ k: 'sk', o })).concat(THEMES.filter(t => t.price > 0).map(o => ({ k: 'th', o })));
  const out = []; while (all.length && out.length < 3) out.push(all.splice(Math.floor(r() * all.length), 1)[0]);
  return out.map(x => { const off = [0.3, 0.35, 0.4][Math.floor(r() * 3)]; return { ...x, off, price: Math.max(10, Math.round(x.o.custo * (1 - off) / 5) * 5) }; });
}
const DESC = {
  'sk-coral': 'Anéis vermelhos, amarelos e pretos, como a coral de verdade.', 'sk-abelha': 'Listrada de amarelo e preto, pronta para ferroar.', 'sk-tigre': 'Laranja com riscos escuros. Boa de caça.', 'sk-zebra': 'Preto no branco, impossível não notar.', 'sk-algodao': 'Rosa, lilás e azul, doce da cabeça ao rabo.',
  'sk-melancia': 'Casca verde listrada e cabeça vermelha de polpa.', 'sk-brasil': 'Verde, amarelo e azul para entrar em campo.', 'sk-chiclete': 'Rosa brilhante, com jeito de bola de chiclete.', 'sk-camuflada': 'Manchas de mata para sumir no gramado.', 'sk-neon': 'Azul elétrico com contorno rosa e luz em volta.', 'sk-lava': 'Pedra escura com rachaduras de fogo e faíscas.', 'sk-gelo': 'Congelada, brilhante e com aura fria.', 'sk-neonrosa': 'Rosa aceso com contorno azul de letreiro.', 'sk-arco': 'Todas as cores passando pelo corpo.',
  'sk-meianoite': 'Céu escuro com estrelas espalhadas pelo corpo.', 'sk-retro': 'Quadradinhos verdes, como nos celulares antigos.', 'sk-cobre': 'Metal quente e polido, com reflexo.', 'sk-ouro': 'Dourada e polida. Todo mundo vê chegando.',
  'sk-esmeralda': 'Pedra preciosa verde, lapidada e com brilho próprio.', 'sk-sombra': 'Corpo negro, cabeça roxa e uma aura que avisa: perigo.', 'sk-galaxia': 'Um pedaço do espaço: estrelas no corpo e luz roxa em volta.',
  'tr-brilho': 'Pontinhos de luz por onde você passa.', 'tr-folhas': 'Folhas verdes e de outono pelo caminho.', 'tr-bolhas': 'Bolhas que sobem devagar.', 'tr-neve': 'Flocos de neve caindo do rabo.', 'tr-coracoes': 'Corações subindo atrás da cobra.', 'tr-fogo': 'Chamas que sobem no seu caminho.', 'tr-estrelas': 'Uma trilha de estrelas douradas.', 'tr-raios': 'Raios amarelos estalando atrás de você.', 'tr-arcoiris': 'Seis cores acesas em cada movimento.',
  'th-noite': 'Escuro e tranquilo, bom para jogar à noite.', 'th-praia': 'Areia clara e fundo de mar.', 'th-lcd': 'A tela verde dos jogos antigos.', 'th-gelo': 'Chão congelado, branco e azul.', 'th-outono': 'Tons de laranja e terra.', 'th-doce': 'Tudo cor-de-rosa, como vitrine de doces.', 'th-deserto': 'Areia quente a perder de vista.', 'th-espaco': 'Jogue no meio do espaço.', 'th-mar': 'Azul profundo, embaixo da água.'
};
const descOf = x => x.o.pass ? chTxt(x.o) + '.' : DESC[x.k + '-' + x.o.id] || '';
let stabNow = 'hot';
function shopAct(x, price) {
  return hasIt(x) ? '<span class="btn leaf"><svg class="i"><use href="#i-check"/></svg>É seu</span>' : price === 'passe' ? '' : price === 'pay' ? payBtn(x.k, x.o)
    : `<button class="btn gold" data-sbuy="${x.k}:${x.o.id}:${price}"${S.coins < price ? ' data-short="1"' : ''}><i class="coin s"></i>${fmt(price)}</button>`;
}
function shopCard(x, price, extra) {
  const r = x.k === 'sk' ? rarOf(x.o.price) : 0;
  return `<div class="card r${r}"><canvas data-${x.k}="${x.o.id}" aria-hidden="true"></canvas><button class="look" data-look="${x.k}:${x.o.id}:${price}" aria-label="Ver ${esc(x.o.name)}"></button>${x.k === 'sk' ? rarTag(x.o.price) : ''}<span class="nm">${esc(x.o.name)}</span><span class="ds">${esc(descOf(x))}</span>${extra || ''}${shopAct(x, price)}</div>`;
}
function openItem(code) { // janela do item: prévia grande se mexendo, descrição e características
  const [k, id, pr] = code.split(':'), o = byKind(k, id); if (!o) return; const x = { k, o }, price = pr === 'pay' || pr === 'passe' ? pr : +pr;
  const cv = $('#mitcv'); delete cv.dataset.sk; delete cv.dataset.tr; delete cv.dataset.th; cv.dataset[k] = id;
  $('#mitt').textContent = o.name; $('#mitd').textContent = descOf(x);
  const tg = k === 'sk' ? [o.pass ? 'Só no passe' : RAR[rarOf(o.price)], o.glow && 'Luz em volta', o.stars && 'Estrelas', o.shine && 'Polida', o.ember && 'Faíscas', o.stripes && 'Listras', o.rainbow && 'Muda de cor', o.square && 'Pixelada'] : k === 'tr' ? ['Efeito', o.up && 'Sobe no ar', 'Combina com qualquer skin'] : ['Cenário', 'Todos os modos'];
  $('#mitg').innerHTML = tg.filter(Boolean).map(t => `<span>${t}</span>`).join('');
  $('#mitb').innerHTML = (hasIt(x) ? `<button class="btn gold" data-eq="${k}:${id}">Usar agora</button>` : shopAct(x, price)) + '<button class="btn ghost" data-x="1">Fechar</button>';
  openModal('mitem'); requestAnimationFrame(() => { drawCardPreview(cv); shopAnim(); });
}
function shopTab(t) {
  stabNow = t; for (const b of $$('#stabs button')) b.setAttribute('aria-pressed', b.dataset.s === t);
  for (const d of $$('#shop .stab[data-s]')) d.classList.toggle('on', d.dataset.s === t);
  requestAnimationFrame(() => { for (const cv of $$('#shop .stab.on canvas')) if (cv.id === 'chestcv') drawChestCanvas(cv); else if (cv.offsetWidth) drawCardPreview(cv); shopAnim(); });
}
function renderShop() {
  updateCoins(); buildSprites(L.cell);
  const prem = SKINS.filter(k => isPremium('sk', k) && shown('sk', k)).sort((a, b) => b.price - a.price).map(o => ({ k: 'sk', o }));
  $('#premst').textContent = APP ? 'A cobrança é feita pelo Google Play.' : lojaOn() ? 'Aceita Pix e cartão.' : 'A compra abre em breve.';
  const semVenda = (APP || DISC) && !Object.keys(PLAY.list).length; document.body.classList.toggle('semvenda', !!semVenda); if (semVenda && stabNow === 'tr') stabNow = 'hot';
  const RT = { 3: ['Lendárias', 'As mais chamativas do jogo, com luz ou brilho próprio.'], 2: ['Épicas', 'Metais, estrelas e pixels.'], 1: ['Raras', 'Cores fortes e estampas especiais.'] };
  $('#premsk').innerHTML = [3, 2, 1].filter(r => prem.some(x => rarOf(x.o.price) === r)).map(r => `<div class="sech"><h3>${RT[r][0]}</h3><p>${RT[r][1]}</p></div><div class="grid${r > 2 ? ' lgrid' : ''}">${prem.filter(x => rarOf(x.o.price) === r).map(x => shopCard(x, 'pay')).join('')}</div>`).join('');
  $('#premtr').innerHTML = TRAILS.filter(t => isPremium('tr', t) && shown('tr', t)).sort((a, b) => b.price - a.price).map(o => shopCard({ k: 'tr', o }, 'pay')).join('');
  $('#offers').innerHTML = todayOffers().map(x => shopCard(x, x.price, `<span class="old"><s>${fmt(x.o.custo)}</s> <b>−${Math.round(x.off * 100)}%</b></span>`)).join('');
  const now = new Date(), left = (24 - now.getHours()) * 60 - now.getMinutes();
  $('#offtime').textContent = 'novas em ' + Math.floor(left / 60) + 'h' + String(left % 60).padStart(2, '0');
  const leg0 = prem.filter(x => rarOf(x.o.price) >= 2), leg = leg0.length ? leg0 : prem, mine = leg.filter(x => !hasIt(x)), hl = mine.length ? mine : leg, h = hl[Math.floor(Date.now() / 864e5) % hl.length]; // destaque muda a cada dia
  $('#hero').innerHTML = !h ? '' : `<canvas data-sk="${h.o.id}" aria-hidden="true"></canvas><div class="tx">${rarTag(h.o.price)}<b class="t">${esc(h.o.name)}</b><p>${esc(descOf(h))}</p>${shopAct(h, 'pay')}</div>`;
  const pool = coinPool(), cb = $('#chestbuy');
  cb.innerHTML = pool.length ? `<i class="coin s"></i>${CHEST_PRICE}` : 'Você já tem tudo!'; cb.disabled = !pool.length; cb.toggleAttribute('data-short', S.coins < CHEST_PRICE);
  $('#shopth').innerHTML = THEMES.filter(t => t.price > 0).map(o => shopCard({ k: 'th', o }, o.custo)).join('');
  $('#shopgrid').innerHTML = SKINS.filter(k => k.price > 0 && !k.lock && !k.custom && !isPremium('sk', k)).map(o => shopCard({ k: 'sk', o }, o.custo)).join('');
  shopTab(stabNow);
}
function drawChestCanvas(cv) { const p = prepCanvas(cv); if (!p) return; const sp = SPR.chest; if (sp) p.c.drawImage(sp, 0, 0, p.w, p.h); }
function coinBuy(k, id, price) {
  const o = byKind(k, id), x = { k, o };
  if (!o || hasIt(x) || o.id !== id || !['sk', 'th'].includes(k) || ehPago(k, o) || o.lock || o.ch || o.custom || !(o.custo > 0)) return;
  { const of = todayOffers().find(y => y.k === k && y.o === o); if (!of || price !== of.price) price = o.custo; } // o preço é o da tabela, não o que está escrito no botão
  if (S.coins < price) { toast(faltam(price - S.coins) + '. Jogue para ganhar mais!', 'lock'); Snd.click(); return; }
  ask('Comprar ' + o.name + '?', `Custa ${fmt(price)} moedas. Você tem ${fmt(S.coins)}.`, 'Comprar', () => {
    if (S.coins < price || hasIt(x)) return;
    S.coins -= price; giveIt(x); save(); Snd.buy(); toast((k === 'sk' ? 'Skin ' + o.name + ' é sua!' : 'Cenário ' + o.name + ' é seu!'), 'palette'); checkAch();
    if (screen === 'shop') renderShop(); else renderVisual();
  });
}
function shopBuy(code) { const [k, id, pr] = code.split(':'); coinBuy(k, id, +pr); }
function themeBuy(id) { const t = themeById(id); if (t) coinBuy('th', id, t.custo); }
function openChest() {
  const pool = coinPool(); if (!pool.length) return;
  if (S.coins < CHEST_PRICE) { toast(faltam(CHEST_PRICE - S.coins) + ' para o baú.', 'lock'); Snd.click(); return; }
  ask('Abrir o baú surpresa?', `Custa ${CHEST_PRICE} moedas e dá uma skin comum ou um cenário que você ainda não tem.`, 'Abrir', () => {
    const pl = coinPool(); if (S.coins < CHEST_PRICE || !pl.length) return;
    S.coins -= CHEST_PRICE;
    const x = pl[Math.floor(Math.random() * pl.length)]; giveIt(x); save(); renderShop();
    const box = $('#chestbox'); box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake'); Snd.buy();
    setTimeout(() => G ? toast(x.o.name + ' saiu do baú!', 'palette') : showPrize(x, (x.k === 'sk' ? 'Skin nova' : 'Cenário novo') + ', que vale ' + fmt(x.o.custo) + ' moedas. Já está em uso.'), REDUCED ? 0 : 1000);
  });
}
function mostraItem(cv, x) { // desenho do item numa janela; do passe, mostra o prêmio final
  const y = x.k === 'ps' ? passItem(x.o.p[PASS_N - 1]) : x; for (const k of ['sk', 'tr', 'th']) delete cv.dataset[k]; cv.dataset[y.k] = y.o.id; requestAnimationFrame(() => drawCardPreview(cv));
}
function poeCod(el, code) { // código do pedido com botão de copiar
  el.hidden = !code; if (!code) return; const t = code.toUpperCase(); el.querySelector('b').textContent = t;
  el.querySelector('button').onclick = async () => { Snd.click(); try { if (!appDo('copiar', t)) await navigator.clipboard.writeText(t); toast('Código copiado!', 'check'); } catch (e) { toast('Não deu para copiar. Anote o código.', 'help'); } };
}
function meusCodigos() { // as compras deste aparelho, para quem fechou a janela sem anotar
  const box = $('#rscods'); box.textContent = '';
  for (const c of S.buys) {
    const m = /^((sk|tr|ps)-([a-z0-9]+))-[a-f0-9]{12}$/.exec(c), o = m && PAGO.has(m[1]) && byKind(m[2], m[3]); if (!o || o.id !== m[3]) continue;
    const el = $('#pgcode').cloneNode(true); el.removeAttribute('id'); el.querySelector('small').textContent = (m[2] === 'ps' ? 'Passe ' : '') + o.name; poeCod(el, c); if (!box.firstChild) box.innerHTML = '<h4>Compras deste aparelho</h4>'; box.append(el);
  }
}
function showPrize(x, text, title, code) {
  poeCod($('#pzcode'), code);
  $('#pztitle').textContent = title || (x.k === 'th' ? 'Cenário: ' : '') + x.o.name + '!';
  $('#pztext').textContent = text;
  $('#pzuse').onclick = () => { Snd.click(); closeModal('mprize'); };
  openModal('mprize'); mostraItem($('#pzcv'), x); confetti($('#mprize .box')); Snd.ach();
}
/* compra com dinheiro de verdade: o servidor cria o pagamento no Mercado Pago e depois confere se ele foi aprovado.
   O código do pedido é o comprovante: com ele a compra volta em qualquer aparelho */
const payOk = () => lojaOn() && location.protocol === 'https:' && !/claude/.test(location.hostname);
function info(t, x) { ask(t, x, 'Entendi', () => { }); }
function payStart(code) {
  const [k, id] = code.split(':'), o = byKind(k, id); if (!o || !isPremium(k, o) || DISC) return;
  if (APP) { if (onSale(k, o)) { Snd.click(); appDo('comprar', playId(k, o)); } return; } // o Google Play mostra o preço e pede a confirmação
  const price = brl(brlCents(k, o)), ps = k === 'ps' && passInfo(id), nome = ps ? 'Passe ' + o.name : o.name; Snd.click();
  if (ps && ps.acabou) { info('Temporada encerrada', 'O ' + nome + ' já terminou.'); return; }
  if (!lojaOn()) { info('Loja em preparação', `${nome} vai custar ${price}. O pagamento por Pix e cartão ainda está sendo ligado; logo dá para comprar.`); return; }
  if (noAntigo() && !instalado()) { ask('Compre no endereço novo', 'As compras são feitas em www.snakeon.com.br. Seu progresso vai junto.', 'Ir com meu progresso', levaProgresso); return; } // o pagamento volta para o endereço novo
  if (!payOk()) { info('Compre pelo site', `Compras com dinheiro só pelo site do jogo: ${PAY_SITE}. Depois use "Restaurar compra" aqui com o código do pedido.`); return; }
  if (S.pend && !S.buys.includes(S.pend) && Date.now() - S.pendT < 18e5 && S.pend.startsWith(k + '-' + id + '-') && S.pendU) { payEspera(nome, price); return; } // já tem um pedido aberto deste item: não cria outro, para ninguém pagar duas vezes
  ask('Comprar ' + nome + '?', (ps ? `Vale até ${ps.fim}. Os prêmios abrem conforme você sobe de nível jogando. ` : '') + `Custa ${price} no Pix ou cartão, pelo Mercado Pago. O pagamento abre em outra página e o item chega aqui sozinho.`, 'Pagar ' + price, async () => {
    let aba = null; if (!instalado()) try { aba = window.open('', '_blank'); if (aba) aba.document.write('<title>Snake.ON</title><body style="font:18px sans-serif;padding:40px;text-align:center">Abrindo o pagamento...'); } catch (e) { } // tem que abrir já no toque, senão o navegador bloqueia
    try {
      const r = await fetch(PAY_URL + '/comprar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ item: k + '-' + id }) });
      const d = await r.json(); if (!r.ok || !d.url || !d.pedido) throw 0;
      S.pend = d.pedido; S.pendT = Date.now(); S.pendU = /^https:\/\/([a-z]+\.)*mercadopago\.com(\.br)?\//.test(d.url) ? d.url : ''; save(); if (!S.pendU) throw 0;
      if (aba) { try { aba.location.href = d.url; } catch (e) { } } payEspera(nome, price, !!aba);
    } catch (e) { try { aba && aba.close(); } catch (x) { } toast('Não deu para abrir o pagamento agora. Tente de novo.', 'x'); }
  }, '', { k, o });
}
function payEspera(nome, price, abriu) { // o jogo fica aberto esperando: quem paga pelo celular recebe o item aqui, sem precisar voltar por link
  $('#pgtext').textContent = (abriu ? 'A página de pagamento abriu em outra aba. ' : 'Toque em "Abrir o pagamento". ') + `Assim que o Mercado Pago confirmar os ${price}, ${nome} aparece aqui sozinho. Com Pix leva poucos segundos.`;
  $('#pglink').href = S.pendU; $('#pglink').textContent = abriu ? 'Abrir de novo' : 'Abrir o pagamento'; poeCod($('#pgcode'), S.pend); $('#pgesp').classList.remove('fim'); openModal('mpaga');
}
let payUlt = 0; const PAY_VIVO = 18e5;
setInterval(() => { // pedido aberto nesta meia hora: confere a cada 5 segundos no começo, depois a cada 20
  if (!S || !S.pend || G || !lojaOn() || S.buys.includes(S.pend)) return; const i = Date.now() - S.pendT; if (i > PAY_VIVO && !$('#pgesp').classList.contains('fim')) { $('#pgesp').classList.add('fim'); $('#pgtext').textContent = 'Ainda não vi o pagamento. Se você pagou, toque em "Já paguei". Guarde o código: com ele o item chega depois.'; } if (i < 0 || i > PAY_VIVO || Date.now() - payUlt < (i < 6e5 ? 4500 : 2e4)) return;
  payUlt = Date.now(); payCheck(S.pend, 'mudo');
}, 1000);
addEventListener('storage', async e => { // outra aba do jogo gravou. Compra feita lá: esta aba também recebe, sem mexer no resto
  if (e.key !== SAVE_KEY || !e.newValue || !S) return; let n; try { n = JSON.parse(e.newValue); } catch (x) { return; } if (!n || typeof n !== 'object') return;
  const l = (v, re) => Array.isArray(v) ? v.filter(x => typeof x === 'string' && re.test(x)) : [], rec = l(n.recibos, /^(dono|mostra)\.[a-zA-Z0-9_.-]{100,170}$/).filter(t => !S.recibos.includes(t));
  if (rec.length) {
    S.recibos.push(...rec); S.buys = [...new Set([...S.buys, ...l(n.buys, /^[a-z]{2}-[a-z0-9]+-[a-f0-9]{12}$/)])]; await recibosLe().catch(() => { });
    if (S.pend && S.buys.includes(S.pend)) {
      S.pend = ''; S.pendU = ''; S.pendT = Date.now(); closeModal('mpaga'); toast('Compra confirmada!', 'check');
      if (!G) { if (hasIt({ k: 'sk', o: skinById(n.skin) })) S.skin = skinById(n.skin).id; if (hasIt({ k: 'tr', o: trailById(n.trail) })) S.trail = trailById(n.trail).id; }
    }
    if (!G && !$('.modal.on')) refreshAfterSync();
  }
  if (document.hidden && !G && num(n.stats && n.stats.games) > S.stats.games) { const v = [S.speed, S.mode]; loadLocal(); [S.speed, S.mode] = v; await recibosLe().catch(() => { }); fixSave(); if (!$('.modal.on')) refreshAfterSync(); } // jogou na outra aba com esta escondida: pega o progresso de lá, para não gravar o antigo por cima
});
/* recados do Google Play (aplicativo Android) */
const playItem = id => { const m = /^(skin|efeito|passe)_([a-z0-9]+)$/.exec(String(id)); if (!m) return null; const k = { skin: 'sk', efeito: 'tr', passe: 'ps' }[m[1]], o = (k === 'sk' ? SKINS : k === 'ps' ? PASSES : TRAILS).find(x => x.id === m[2]); return o && isPremium(k, o) ? { k, o } : null; };
const playAll = () => SKINS.filter(o => isPremium('sk', o)).map(o => playId('sk', o)).concat(TRAILS.filter(o => isPremium('tr', o)).map(o => playId('tr', o))).concat(passNow() ? [playId('ps', passNow())] : []);
function playMsg(e) {
  if (!e || typeof e !== 'object') return;
  const redo = () => { if (screen === 'pass') renderPass(); else if (screen === 'shop') renderShop(); else if (screen === 'skins') renderVisual(); };
  if (e.t === 'produtos') { const l = {}; for (const id in e.lista || {}) if (playItem(id)) l[id] = e.lista[id]; PLAY.list = l; redo(); }
  else if (e.t === 'seu') { // novo: acabou de comprar. Senão é compra antiga voltando com a conta Google (aparelho novo, jogo reinstalado)
    let n = 0, ult = null;
    if (!APP) return;
    for (const id of e.ids || []) { const x = playItem(id); if (!x) continue; if (!S.gp.includes(id)) S.gp.push(id); if (hasIt(x)) continue; n++; ult = x; PAGO.add(itemDe(x.k, x.o)); if (e.novo || x.k === 'ps') giveIt(x); }
    playProvas(e.provas);
    if (n) { save(); checkAch(); redo(); }
    if (e.novo && ult) showPrize(ult, (ult.k === 'ps' ? 'Trilha paga do Passe ' + ult.o.name + ' liberada! ' : 'Compra confirmada! Já está em uso. ') + 'A compra fica na sua conta Google e volta sozinha se você trocar de aparelho.', 'Obrigado!');
    else if (e.pedido) toast(n ? 'Compras restauradas!' : (e.ids || []).length ? 'Suas compras já estão aqui.' : 'Nenhuma compra nesta conta Google.', 'check');
  }
  else if (e.t === 'pendente') toast('Pagamento em análise. O item chega assim que o Google Play confirmar.', 'clock');
  else if (e.t === 'erro') toast(e.net ? 'Sem conexão com o Google Play. Tente de novo.' : 'Não deu para comprar agora. Tente de novo.', 'x');
}
let payIndo = '';
async function payCheck(code, quiet) {
  const c = String(code || '').trim().toLowerCase(); if (payIndo === c) return false; payIndo = c; // duas conferências ao mesmo tempo dariam o prêmio repetido
  try { return await payCheck2(code, quiet); } finally { payIndo = ''; }
}
async function payCheck2(code, quiet) {
  code = String(code || '').trim().toLowerCase();
  if (!/^[a-z]{2}-[a-z0-9]+-[a-f0-9]{12}$/.test(code)) { if (!quiet) toast('Código de pedido inválido.', 'x'); return false; }
  if (!lojaOn()) { if (!quiet) toast('A loja paga ainda não está ligada.', 'x'); return false; }
  try {
    const r = await fetch(PAY_URL + '/pedido/' + code), d = await r.json();
    if (d && d.ok) {
      const [k, id] = [code.slice(0, 2), code.slice(3, code.lastIndexOf('-'))], o = byKind(k, id); if (!o) return false;
      const x = { k, o }, novo = !hasIt(x); if (!await reciboNovo(d, k + '-' + id, code.slice(code.lastIndexOf('-') + 1))) { if (!quiet) toast('A loja respondeu sem um recibo válido. Tente de novo mais tarde.', 'x'); return false; }
      if (quiet === 'mudo' && G) return false; // começou uma partida enquanto conferia: entrega depois dela
      giveIt(x); if (S.pend === code) closeModal('mpaga');
      if (!S.buys.includes(code)) S.buys.push(code); if (S.pend === code) { S.pend = ''; S.pendU = ''; S.pendT = Date.now(); } save();
      if (screen === 'shop') renderShop(); else if (screen === 'skins') renderVisual(); else if (screen === 'pass') renderPass(); else if (k === 'ps' && !G) showScreen('pass');
      showPrize(x, (k === 'ps' ? 'Trilha paga do Passe ' + o.name + ' liberada. ' : '') + (novo ? 'Compra confirmada! ' : 'Compra restaurada! ') + 'Guarde o código: com ele a compra volta em outro aparelho.', 'Obrigado!', code);
      return true;
    }
    const st = d && d.status;
    if (!quiet || (st === 'pendente' && quiet !== 'mudo')) toast(st === 'pendente' ? 'Pagamento ainda não confirmado. Pix pode levar alguns minutos.' : st === 'recusado' || st === 'devolvido' ? 'O pagamento foi recusado ou devolvido.' : 'Ainda não há pagamento para esse pedido.', 'clock');
    if (st === 'devolvido' && S.pend === code) { S.pend = ''; // recusado não encerra: dá para tentar outro cartão ou Pix na mesma página
      S.pendT = Date.now(); save(); }
  } catch (e) { if (!quiet) toast('Sem conexão com a loja agora. Tente de novo.', 'x'); }
  return false;
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && screen !== 'game' && !G && S.pend && lojaOn()) payResume(); }); // voltou do app do banco depois do Pix
function payResume() {
  let code = '';
  try { const u = new URL(location.href); code = u.searchParams.get('pedido') || ''; if (code) { u.searchParams.delete('pedido'); for (const k of ['collection_id', 'collection_status', 'payment_id', 'status', 'external_reference', 'payment_type', 'merchant_order_id', 'preference_id', 'site_id', 'processing_mode', 'merchant_account_id']) u.searchParams.delete(k); history.replaceState(null, '', u.pathname + u.search + u.hash); } } catch (e) { }
  const back = !!code; if (!code && S.pend && !S.buys.includes(S.pend) && Date.now() - S.pendT < 3 * 864e5) code = S.pend; // sem voltar pela página, confere em silêncio um pedido que ficou aberto
  if (code && lojaOn()) payCheck(code, !back); else recibosConfere();
}
function onVisualClick(e) {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.pay) { payStart(b.dataset.pay); return; }
  if (b.dataset.thbuy) { themeBuy(b.dataset.thbuy); return; }
  const seu = (k, id) => { const o = byKind(k, id); return !!o && o.id === id && hasIt({ k, o }); };
  if (b.dataset.use) { if (!seu('sk', b.dataset.use)) return; S.skin = b.dataset.use; save(); Snd.click(); if (D) D.snakes[0].skin = S.skin; renderVisual(); }
  else if (b.dataset.theme) { if (!seu('th', b.dataset.theme)) return; S.theme = b.dataset.theme; save(); Snd.click(); boardKey = ''; drawHouse(); renderVisual(); }
  else if (b.dataset.skedit) { Snd.click(); openSkinEditor(); }
  else if (b.dataset.tuse) { if (!seu('tr', b.dataset.tuse)) return; S.trail = b.dataset.tuse; save(); Snd.click(); renderVisual(); }
  else if (b.dataset.tbuy) {
    const t = trailById(b.dataset.tbuy); if (ehPago('tr', t) || t.ch || !(t.price > 0)) return;
    if (S.coins < t.price) { toast(faltam(t.price - S.coins) + '. Jogue para ganhar mais!', 'lock'); Snd.click(); return; }
    ask('Liberar efeito ' + t.name + '?', `Custa ${fmt(t.price)} moedas. Você tem ${fmt(S.coins)}.`, 'Comprar', () => {
      if (S.coins < t.price || S.trails.includes(t.id)) return;
      S.coins -= t.price; S.trails.push(t.id); S.trail = t.id; save(); Snd.buy();
      toast('Efeito ' + t.name + ' liberado!', 'palette'); renderVisual();
    });
  }
  else if (b.dataset.buy) {
    const sk = skinById(b.dataset.buy); if (ehPago('sk', sk) || sk.lock || sk.custom || !(sk.custo > 0)) return;
    if (S.coins < sk.custo) { toast(faltam(sk.custo - S.coins) + '. Jogue para ganhar mais!', 'lock'); Snd.click(); return; }
    ask('Liberar ' + sk.name + '?', `Custa ${fmt(sk.custo)} moedas. Você tem ${fmt(S.coins)}.`, 'Comprar', () => {
      if (S.coins < sk.custo || S.owned.includes(sk.id)) return;
      S.coins -= sk.custo; S.owned.push(sk.id); S.skin = sk.id; save(); Snd.buy();
      if (D) D.snakes[0].skin = S.skin;
      toast('Skin ' + sk.name + ' liberada!', 'palette'); checkAch(); renderVisual();
    });
  }
}

/* ranking */
const dateStr = t => new Date(t).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
const posCls = p => p <= 3 ? 'pos m m' + p : 'pos';
function rankRow(pos, name, score, meta, me) {
  return `<li${me ? ' class="me"' : ''}><span class="${posCls(pos)}">${pos}</span><span><b class="nm">${esc(name)}</b><small class="meta">${esc(meta)}</small></span><span class="sc">${fmt(score)}</span></li>`;
}
function renderRank() {
  if (modeById(rmode).noRank || (rankOn() && modeById(rmode).zen)) rmode = 'livre';
  $('#rmodes').innerHTML = MODES.filter(m => !m.noRank && !(m.zen && rankOn())).map(m => `<button class="chip" data-rm="${m.id}" aria-pressed="${m.id === rmode}">${esc(m.name)}</button>`).join('');
  const nuvem = !!(window.claude && typeof window.claude.use === 'function'); const rko = rankOn(); if (rko && rscope === 'local') rscope = 'sem'; $('#rscope [data-s=local]').hidden = rko; $('#rscope').hidden = !nuvem && !rko; if (!nuvem && !rko) rscope = 'local'; $('#rscope [data-s=sem]').hidden = !rko; if (nuvem && rscope === 'sem') rscope = 'tudo';
  for (const b of $$('#rscope button')) b.setAttribute('aria-pressed', b.dataset.s === rscope);
  $('#rnick').textContent = S.nick; $('#rwho').hidden = rko && rscope !== 'local'; $('#rinfo').hidden = true;
  if (rscope !== 'local') { if (rko) rankDesenha(); else loadOnline(); return; }
  const list = S.scores[rmode] || [];
  $('#rlist').innerHTML = list.length
    ? list.map((e, i) => rankRow(i + 1, e.n, e.s, `Tamanho ${e.l}, ${(SPEEDS[e.d] || SPEEDS[1]).name.toLowerCase()}, ${dateStr(e.t)}`, false)).join('')
    : `<li class="empty"><canvas id="rcv" aria-hidden="true"></canvas>Seu primeiro recorde neste modo vai aparecer aqui.<button class="btn gold" id="rplay"><svg class="i"><use href="#i-play"/></svg>Jogar ${esc(modeById(rmode).name)}</button></li>`;
  if ($('#rcv')) requestAnimationFrame(() => { const p = $('#rcv') && prepCanvas($('#rcv')); if (p) drawCurvy(p.c, p.w, p.h, S.skin, 'x', 0, {}); });
  if ($('#rplay')) $('#rplay').onclick = () => { Snd.click(); S.mode = rmode; save(); startGame(rmode); };
}
async function loadOnline() {
  const ol = $('#rlist'), req = ++onlineReq;
  if (!Cloud.ready) { ol.innerHTML = '<li class="empty">O ranking online aparece quando o jogo está aberto no Claude com sua conta. Seus recordes continuam salvos neste aparelho.</li>'; return; }
  ol.innerHTML = '<li class="empty">Carregando ranking…</li>';
  try {
    const r = await Cloud.board(rmode);
    if (req !== onlineReq || rscope !== 'tudo' || screen !== 'rank') return;
    ol.innerHTML = r.rows.length
      ? r.rows.map((e, i) => rankRow(i + 1, e.n, e.s, `${(SPEEDS[e.d] || SPEEDS[1]).name} · tam. ${e.l}`, e.id === Cloud.uid)).join('') + (r.cached ? '<li class="empty">Pode estar desatualizado.</li>' : '')
      : '<li class="empty">Ninguém pontuou neste modo ainda. Faça o primeiro recorde!</li>';
    if (!Cloud.canWrite) ol.insertAdjacentHTML('beforeend', '<li class="empty">Seus pontos não entram no ranking online com este acesso, mas ficam salvos neste aparelho.</li>');
  } catch (e) { if (req === onlineReq) ol.innerHTML = '<li class="empty">Não deu para carregar o ranking online agora.</li>'; }
}

/* conquistas */
function checkAch(view) {
  let got = 0;
  for (const a of ACHS) if (!S.ach[a.id] && a.p(view || S.stats) >= a.goal) {
    S.ach[a.id] = Date.now(); S.coins += a.coins; got++;
    toast(`Conquista: ${a.name} (+${a.coins} moedas)`, 'star');
  }
  if (got) { Snd.ach(); save(); updateCoins(); }
}
/* missões do dia: três por dia, sorteadas pela data */
function dayKey() { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function ensureDaily() { const k = dayKey(); if (!S.daily || S.daily.day !== k) S.daily = { day: k, p: {}, got: [], modes: [] }; return S.daily; }
function todayMissions() {
  const k = ensureDaily().day; let h = 7; for (const ch of k) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const r = seeded(h), pool = MISSIONS.slice(), out = [];
  for (let i = 0; i < 5; i++) r();
  while (out.length < 3) out.push(pool.splice(Math.floor(r() * pool.length), 1)[0]);
  return out;
}
function dailyAfterGame(g, sc, secs) {
  const d = ensureDaily(), p = d.p, add = (k, v) => { p[k] = num(p[k]) + v; }, mx = (k, v) => { p[k] = Math.max(num(p[k]), v); };
  add('games', 1); add('fruits', g.fruits); add('kills', g.kills); add('time', secs); add('powers', g.powers); add('gems', g.gems); add('boss', g.bossKills || 0);
  mx('score', sc); mx('len', g.maxLen); mx('combo', g.maxCombo);
  if (!d.modes.includes(g.mode)) d.modes.push(g.mode); p.modes = d.modes.length;
  if (g.royale && g.place >= 1 && g.place <= 3) add('top3', 1);
  let coins = 0;
  for (const m of todayMissions()) if (!d.got.includes(m.id) && num(p[m.id]) >= m.goal) { d.got.push(m.id); coins += m.coins; S.coins += m.coins; toast(`Missão cumprida: ${m.txt} (+${m.coins} moedas)`, 'check'); passGain(PASS_MIS); }
  if (coins) Snd.ach();
  if (d.got.length >= 3 && S.streak.last !== d.day) { // as três do dia: a sequência cresce e o prêmio também
    const y = new Date(); y.setDate(y.getDate() - 1); const yk = y.getFullYear() + '-' + String(y.getMonth() + 1).padStart(2, '0') + '-' + String(y.getDate()).padStart(2, '0');
    S.streak = { n: S.streak.last === yk ? S.streak.n + 1 : 1, last: d.day };
    passGain(PASS_TRES); const bonus = Math.min(150, 20 * S.streak.n); S.coins += bonus; coins += bonus;
    setTimeout(() => toast(`Sequência de ${S.streak.n} ${S.streak.n === 1 ? 'dia' : 'dias'}! +${bonus} moedas`, 'crown'), 1400);
  }
  return coins;
}
function openSkinEditor() {
  const draw = () => {
    for (const k of ['a', 'b', 'o']) $('#sk-' + k).innerHTML = SWATCH.map(c => `<button style="background:${c}" data-c="${c}" aria-label="Cor ${c}" aria-pressed="${S.custom[k] === c}"></button>`).join('');
    for (const b of $$('#sk-p button')) b.setAttribute('aria-pressed', +b.dataset.v === (S.custom.p | 0));
    applyCustom(); boardKey = ''; const cv = $('#skprev'); cv.width = 0; drawCardPreview(cv);
  };
  for (const k of ['a', 'b', 'o']) $('#sk-' + k).onclick = e => { const b = e.target.closest('button'); if (!b) return; S.custom[k] = b.dataset.c; Snd.click(); save(); draw(); };
  $('#sk-p').onclick = e => { const b = e.target.closest('button'); if (!b) return; S.custom.p = +b.dataset.v; Snd.click(); save(); draw(); };
  $('#skok').onclick = () => { Snd.click(); closeModal('mskin'); renderVisual(); };
  draw(); openModal('mskin');
}
function renderAch() {
  const dd = ensureDaily();
  const st = S.stats, hm = Math.floor(st.time / 3600) + 'h ' + Math.floor(st.time % 3600 / 60) + 'min';
  $('#astats').innerHTML = [['Tempo jogado', hm], ['Maior cobra', Math.max(num(st.maxLen), num(st.maxFree))], ['Maior pontuação', fmt(num(st.maxScore))], ['Cobras derrotadas', fmt(num(st.kills))], ['Vitórias na Zona', num(st.wins)], ['Chefões derrotados', num(st.bosses)], ['Baús', num(st.chests)], ['Partidas online', num(st.online)], ['Maior combo', '×' + Math.max(1, num(st.maxCombo))]].map(([a, b]) => `<div><b>${esc(String(b))}</b><span>${a}</span></div>`).join('');
  const stN = S.streak.last === dd.day || S.streak.last === (() => { const y = new Date(); y.setDate(y.getDate() - 1); return y.getFullYear() + '-' + String(y.getMonth() + 1).padStart(2, '0') + '-' + String(y.getDate()).padStart(2, '0'); })() ? S.streak.n : 0;
  $('#adaily').innerHTML = `<h3 class="dh">Missões de hoje${stN ? ` · sequência de ${stN} ${stN === 1 ? 'dia' : 'dias'}` : ''}</h3><p class="note" style="margin:0 4px 8px">Cumpra as três no mesmo dia para ganhar um bônus que cresce a cada dia seguido.</p>` + todayMissions().map(m => {
    const v = Math.min(m.goal, num(dd.p[m.id])), ok = dd.got.includes(m.id), f = m.f || fmt;
    return `<div class="ach${ok ? ' done' : ''}"><span class="bd"><svg class="i"><use href="#i-${ok ? 'check' : 'clock'}"/></svg></span><span><b>${esc(m.txt)}</b>${ok ? '<p>Cumprida! Amanhã tem mais.</p>' : `<div class="bar"><i style="width:${Math.round(v / m.goal * 100)}%"></i></div><p>${f(v)} de ${f(m.goal)}</p>`}</span><span class="rw"><i class="coin s"></i>${m.coins}</span></div>`;
  }).join('') + '<h3 class="dh">Conquistas</h3>';
  const done = ACHS.filter(a => S.ach[a.id]).length;
  $('#asum').innerHTML = `<div><b>${done}/${ACHS.length}</b><span>conquistas</span></div><div><b>${fmt(S.stats.games)}</b><span>partidas</span></div><div><b>${fmt(S.stats.fruits)}</b><span>frutas</span></div>`;
  $('#alist').innerHTML = ACHS.map(a => {
    const v = Math.min(a.goal, a.p(S.stats)), ok = !!S.ach[a.id], f = a.f || fmt;
    return `<div class="ach${ok ? ' done' : ''}"><span class="bd"><svg class="i"><use href="#i-${ok ? 'star' : 'lock'}"/></svg></span><span><b>${esc(a.name)}</b><p>${esc(a.desc)}</p>${ok ? '' : `<div class="bar"><i style="width:${Math.round(v / a.goal * 100)}%"></i></div><p>${f(v)} de ${f(a.goal)}</p>`}</span><span class="rw">${ok ? '<svg class="i"><use href="#i-check"/></svg>' : '<i class="coin s"></i>+' + a.coins}</span></div>`;
  }).join('');
}

/* ajustes */
function renderSettings() {
  if (document.activeElement !== $('#nick')) $('#nick').value = S.nick; $('#rkrow').hidden = !rankOn(); $('#rksw').setAttribute('aria-pressed', S.rkon !== 2);
  for (const k of ['sfx', 'music', 'vib', 'grid']) $('#t-' + k).setAttribute('aria-pressed', !!S.set[k]);
  for (const b of $$('#ctrl button')) b.setAttribute('aria-pressed', b.dataset.c === S.set.ctrl);
  $('#ctrlnote').textContent = ctrlNote(S.set.ctrl);
  $('#orientnote').textContent = noPC() ? { port: 'O jogo fica em pé, no meio da janela.', land: 'O jogo fica sempre deitado.' }[S.set.orient] || 'O jogo usa a janela inteira.' : ORIENT_NOTE[S.set.orient] || ORIENT_NOTE.auto;
  for (const b of $$('#joyfix button')) b.setAttribute('aria-pressed', (b.dataset.v === '1') === !!S.set.joyfix);
  $('#joyfixnote').textContent = S.set.joyfix ? 'O joystick fica parado no canto da tela: é só arrastar a bolinha.' : 'O joystick aparece onde você encostar o dedo.';
  $('#bjedit').hidden = !S.set.joyfix;
  $('#osidebox').hidden = !!APP || S.set.orient !== 'land';
  for (const [id, key] of [['sens', 'sens'], ['fctl', 'fctl'], ['hand', 'hand'], ['orient', 'orient'], ['oside', 'oside'], ['jsens', 'jsens'], ['bots', 'bots']]) for (const b of $$('#' + id + ' button')) b.setAttribute('aria-pressed', b.dataset.v === S.set[key]);
  $('#t-onehand').setAttribute('aria-pressed', !!S.set.onehand);
  $('#t-bigboard').setAttribute('aria-pressed', !!S.set.bigboard);
  $('#t-qturn').setAttribute('aria-pressed', !!S.set.qturn); $('#t-edget').setAttribute('aria-pressed', !!S.set.edget); $('#t-eco').setAttribute('aria-pressed', !!S.set.eco); $('#t-cb').setAttribute('aria-pressed', !!S.set.cb);
  $('#vsfx').value = Math.round(S.set.vsfx * 100); $('#vmus').value = Math.round(S.set.vmus * 100);
  $('#fctlnote').textContent = S.set.fctl === 'follow' ? 'A cobra vai na direção do seu dedo. Toque duas vezes e segure para o turbo.' : S.set.edget ? 'Arraste para virar. Empurre até o anel de fora para o turbo.' : 'Arraste para virar. Para correr, segure o botão Turbo.';
  $('#cloudnote').textContent = Cloud.ready && Cloud.loaded && Cloud.canWrite ? 'Seu progresso fica salvo na sua conta e neste aparelho.' : 'Seu progresso fica salvo neste aparelho.' + (APP ? ' Versão do aplicativo: ' + (appDo('versao') || '1') + '.' : '');
}
function syncQuick() { for (const k of ['sfx', 'music', 'vib']) $('#q-' + k).setAttribute('aria-pressed', !!S.set[k]); }
// código de progresso: o salvamento inteiro (menos os ajustes do aparelho), comprimido quando o navegador sabe
const b64 = { enc: u8 => { let s = ''; for (const c of u8) s += String.fromCharCode(c); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }, dec: t => { const s = atob(t.replace(/-/g, '+').replace(/_/g, '/')); const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; } };
async function progPipe(u8, stream) { const w = stream.writable.getWriter(); w.write(u8); w.close(); return new Uint8Array(await new Response(stream.readable).arrayBuffer()); }
// conferência do código: uma soma calculada sobre o conteúdo. Não é um cofre (o segredo está no próprio jogo), mas um código editado à mão deixa de valer
function progSum(t) { const h = seed => { let a = 0xdeadbeef ^ seed, b = 0x41c6ce57 ^ seed; for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return ((b >>> 0).toString(36) + (a >>> 0).toString(36)); }; return h(0x534e4b) + h(t.length * 7919 + 0x4f4e); }
async function progCode() {
  const o = JSON.parse(JSON.stringify(S)); delete o.set; delete o.srvCode; delete o.gp;
  const raw = new TextEncoder().encode(JSON.stringify(o)); let body = '';
  try { if (typeof CompressionStream === 'function') body = 'z' + b64.enc(await progPipe(raw, new CompressionStream('deflate-raw'))); } catch (e) { }
  if (!body) body = 'j' + b64.enc(raw);
  return 'COBRA2' + body + '.' + progSum(body);
}
async function progLoad(txt) {
  try {
    const t0 = String(txt || '').replace(/\s+/g, ''), cut = t0.lastIndexOf('.'); if (cut < 0 || !/^COBRA2[zj][A-Za-z0-9_-]{20,200000}$/.test(t0.slice(0, cut))) return false;
    const t = t0.slice(0, cut); if (progSum(t.slice(6)) !== t0.slice(cut + 1)) return false;
    let u8 = b64.dec(t.slice(7)); if (t[6] === 'z') u8 = await progPipe(u8, new DecompressionStream('deflate-raw'));
    if (u8.length > 400000) return false;
    const o = JSON.parse(new TextDecoder().decode(u8));
    if (!o || typeof o !== 'object' || Array.isArray(o) || typeof o.coins !== 'number' || !Array.isArray(o.owned)) return false;
    const keep = S.set, sala = S.srvCode, velho = S; delete o.set; delete o.gp; o.updated = Date.now();
    S = mergeSave(defaultSave(), o); S.set = keep; if (sala) S.srvCode = sala; voltaPagos(velho); await recibosLe(); fixSave(); save(); refreshAfterSync();
    return true;
  } catch (e) { return false; }
}
// o que foi pago com dinheiro continua valendo mesmo apagando o progresso ou trazendo o de outro aparelho
function voltaPagos(v) { S.recibos = [...new Set([...v.recibos, ...S.recibos])]; S.gp = v.gp.slice(); S.buys = [...new Set([...v.buys, ...S.buys])]; S.comp = 1; if (!S.rk) { S.rk = v.rk; S.rkon = v.rkon; } }
/* mudança para www.snakeon.com.br: o endereço antigo continua abrindo o jogo, e o progresso vai junto no link */
const noAntigo = () => !APP && location.hostname === CASA_VELHA;
const instalado = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches || (matchMedia('(display-mode: fullscreen)').matches && matchMedia('(pointer: coarse)').matches);
const jaJogou = () => num(S.stats && S.stats.games) > 0 || S.coins > 50;
async function levaProgresso() { const c = await progCode(); location.href = PAY_SITE + '#progresso=' + c; }
function avisoCasaNova() { // uma vez só, no menu, para quem tem progresso no endereço antigo
  if (!noAntigo() || G || screen !== 'menu' || !jaJogou() || $('.modal.on')) return;
  try { if (localStorage.getItem('snakeon-casa')) return; localStorage.setItem('snakeon-casa', '1'); } catch (e) { return; }
  if (instalado()) info('O Snake.ON tem endereço novo', 'Agora o jogo mora em www.snakeon.com.br. Este ícone continua funcionando e recebendo as novidades, com o seu progresso.');
  else ask('O Snake.ON tem endereço novo', 'Agora o jogo mora em www.snakeon.com.br. Suas moedas, skins e recordes vão junto.', 'Ir com meu progresso', levaProgresso, 'Agora não');
}
function progFromLink() { // chegou do endereço antigo com o progresso no link, ou o site antigo pediu para levar
  const m = /^#progresso=(COBRA2[A-Za-z0-9_.-]+)$/.exec(location.hash || '');
  if (!m) { if (noAntigo() && /[?&]levar=1/.test(location.search)) { levaProgresso(); return true; } return false; }
  try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { }
  const traz = async () => { const ok = await progLoad(m[1]); toast(ok ? 'Progresso trazido! Você tem ' + fmt(S.coins) + ' moedas.' : 'Não deu para ler o progresso que veio no link.', ok ? 'check' : 'x'); };
  if (jaJogou()) ask('Trazer o progresso do endereço antigo?', `Ele entra no lugar do que está aqui: ${fmt(S.coins)} moedas e ${fmt(num(S.stats.games))} partidas.`, 'Trazer', traz); else traz();
  return true;
}
function toggleSet(k) {
  Snd.init();
  S.set[k] = !S.set[k]; save();
  if (k === 'music') Snd.music(S.set.music);
  if (k === 'grid') boardKey = '';
  if (k === 'onehand' || k === 'bigboard') applyPrefs();
  if (k === 'vib' && S.set.vib) Hap.buzz(20);
  if (k === 'sfx' && S.set.sfx) Snd.click();
  renderSettings(); syncQuick();
}
function setNick(v) {
  v = String(v || '').replace(/\s+/g, ' ').trim().slice(0, 16) || 'Jogador';
  if (v === S.nick) return;
  S.nick = v; save(); Cloud.rename();
  $('#rnick').textContent = v;
}
const noPC = () => matchMedia('(hover:hover) and (pointer:fine)').matches; // computador com mouse
function openHelp() {
  const items = ['fruit', 'gem', 'slow', 'magnet', 'ghost', 'double', 'shield', 'freeze', 'dash', 'bomb', 'shrink', 'clock'];
  $('#hitems').innerHTML = `<div><p><b>Objetivo:</b> coma para crescer e fazer pontos sem bater na parede, nos muros, em outras cobras ou no próprio rabo.</p></div>`
    + (noPC() ? '<div><p><b>Controles:</b> nos modos de 360°, a cobra vai para onde o mouse aponta. Segure o clique ou a barra de espaço para o turbo. Também dá para usar as setas ou W\u00a0A\u00a0S\u00a0D, e no Clássico são elas que viram a cobra. Esc pausa.</p></div>'
      : `<div><p><b>Controles:</b> ${esc(ctrlNote(S.set.ctrl))}</p></div>`
      + '<div><p><b>Em pé ou deitado:</b> vire o celular de lado para jogar deitado. Se a rotação estiver travada, toque no botão de girar no menu. Em Ajustes dá para deixar a tela sempre em pé ou sempre deitada.</p></div>')
    + items.map(t => `<div><canvas data-it="${t}" aria-hidden="true"></canvas><span><b>${esc(ITEM_INFO[t].name)}</b><span>${esc(ITEM_INFO[t].txt)}</span></span></div>`).join('')
    + '<div><p><b>Livre 360°:</b> ' + (noPC() ? '' : 'arraste a bolinha do joystick para virar para qualquer lado. Para acelerar, segure o botão Turbo (nos Ajustes dá para ligar o turbo também na borda do joystick). ') + 'O turbo gasta um pouco do seu tamanho, que fica no chão como comida, e só funciona com tamanho acima de 6. Quanto maior a cobra, mais devagar ela anda: aí o turbo é o jeito de correr. Lá você não bate no próprio corpo, só nas outras cobras e na borda.</p></div>'
    + '<div><p><b>Combo:</b> coma uma coisa atrás da outra, rapidinho, para multiplicar os pontos até ×5.</p></div>'
    + '<div><p><b>Velocidade:</b> Lenta vale ×1, Normal ×2 e Rápida ×3 nos pontos.</p></div>'
    + '<div><p><b>Moedas:</b> cada partida rende moedas pelos pontos feitos. Use em Visual para liberar skins novas.</p></div>';
  openModal('mhelp');
  buildSprites(L.cell);
  for (const cvs of $$('#hitems canvas')) {
    const s = 44; cvs.width = cvs.height = Math.round(s * DPR);
    const c = cvs.getContext('2d'); c.setTransform(DPR, 0, 0, DPR, 0, 0);
    const spr = cvs.dataset.it === 'fruit' ? SPR.fruit0 : SPR[cvs.dataset.it];
    if (spr) c.drawImage(spr, 0, 0, s, s);
  }
}
function buildUI() {
  buildMenu();
  $('#vgrid').addEventListener('click', onVisualClick);
  $('#stabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { Snd.click(); shopTab(b.dataset.s); $('#shop .pane').scrollTop = 0; } });
  $('#mitem').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; closeModal('mitem'); if (b.dataset.pay) payStart(b.dataset.pay); else if (b.dataset.sbuy) shopBuy(b.dataset.sbuy); else { Snd.click(); if (b.dataset.eq) { const [k, id] = b.dataset.eq.split(':'); giveIt({ k, o: byKind(k, id) }); save(); renderShop(); toast('Em uso!', 'check'); } } });
  $('#shop').addEventListener('click', e => { const b = e.target.closest('button[data-sbuy],button[data-pay],button[data-look]'); if (!b) return; if (b.dataset.look) { Snd.click(); openItem(b.dataset.look); return; } if (b.dataset.pay) payStart(b.dataset.pay); else shopBuy(b.dataset.sbuy); });
  $('#payrest').addEventListener('click', () => { Snd.click(); if (APP) { appDo('restaurar'); return; } $('#rscode').value = ''; meusCodigos(); openModal('mrest'); });
  $('#pass').addEventListener('click', onPassClick);
  $('#pgok').addEventListener('click', () => { Snd.click(); if (S.pend) payCheck(S.pend); });
  $('#rsok').addEventListener('click', async () => { Snd.click(); const ok = await payCheck($('#rscode').value); if (ok) closeModal('mrest'); });
  $('#chestbuy').addEventListener('click', openChest);
  for (const b of $$('#vtabs button')) b.addEventListener('click', () => { vtab = b.dataset.t; Snd.click(); renderVisual(); });
  $('#rmodes').addEventListener('click', e => { const b = e.target.closest('[data-rm]'); if (b) { rmode = b.dataset.rm; Snd.click(); renderRank(); } });
  for (const b of $$('#rscope button')) b.addEventListener('click', () => { rscope = b.dataset.s; Snd.click(); renderRank(); });
  $('#rnickedit').onclick = () => { showScreen('set'); setTimeout(() => $('#nick').focus(), 250); };
  for (const k of ['sfx', 'music', 'vib', 'grid']) $('#t-' + k).addEventListener('click', () => toggleSet(k));
  for (const k of ['sfx', 'music', 'vib']) $('#q-' + k).addEventListener('click', () => toggleSet(k));
  for (const b of $$('#ctrl button')) b.addEventListener('click', () => { S.set.ctrl = b.dataset.c; save(); Snd.click(); renderSettings(); });
  for (const id of ['sens', 'fctl', 'hand', 'orient', 'oside', 'jsens', 'bots']) for (const b of $$('#' + id + ' button')) b.addEventListener('click', () => { S.set[id] = b.dataset.v; save(); Snd.click(); applyPrefs(); renderSettings(); });
  $('#t-onehand').addEventListener('click', () => toggleSet('onehand'));
  $('#t-bigboard').addEventListener('click', () => toggleSet('bigboard'));
  $('#t-eco').addEventListener('click', () => { toggleSet('eco'); resize(); });
  $('#t-qturn').addEventListener('click', () => toggleSet('qturn'));
  $('#prcopy').addEventListener('click', async () => {
    Snd.click(); const code = await progCode();
    try { if (!appDo('copiar', code)) await navigator.clipboard.writeText(code); toast('Código copiado! Cole no outro aparelho em Ajustes, Trazer código.', 'check'); }
    catch (e) { $('#prcode').value = code; $('#prmsg').textContent = 'Não deu para copiar sozinho: selecione o texto acima e copie.'; openModal('mprog'); }
  });
  $('#prpaste').addEventListener('click', () => { Snd.click(); $('#prcode').value = ''; $('#prmsg').textContent = ''; openModal('mprog'); });
  $('#prok').addEventListener('click', async () => {
    Snd.click(); const ok = await progLoad($('#prcode').value);
    if (!ok) { $('#prmsg').textContent = 'Esse código não é válido. Copie de novo no outro aparelho.'; return; }
    closeModal('mprog'); toast('Progresso trazido! Você tem ' + fmt(S.coins) + ' moedas.', 'check');
  });
  $('#t-edget').addEventListener('click', () => toggleSet('edget'));
  $('#t-cb').addEventListener('click', () => toggleSet('cb'));
  for (const k of ['vsfx', 'vmus']) $('#' + k).addEventListener('input', e => { Snd.init(); S.set[k] = clamp(+e.target.value / 100, 0, 1); save(); Snd.vol(); if (k === 'vsfx') Snd.click(); });
  $('#tutprog').onclick = () => { Snd.click(); closeModal('mtut'); $('#prcode').value = ''; $('#prmsg').textContent = ''; openModal('mprog'); };
  $('#tutok').onclick = () => { Snd.init(); Snd.click(); S.tut = true; save(); closeModal('mtut'); wantFull(); startGame(S.mode); };
  for (const b of $$('#joyfix button')) b.addEventListener('click', () => { S.set.joyfix = b.dataset.v === '1'; save(); Snd.click(); applyPrefs(); renderSettings(); });
  $('#bjedit').onclick = () => { // abre o jogo parado, com o joystick pronto para arrastar
    Snd.init(); Snd.click();
    const prev = S.mode, tut = S.tut, m0 = modeById(prev), base = m0.net || m0.duel ? 'livre' : prev, m = stickWanted(!!modeById(base).free) ? base : 'classico'; // o online abriria a sala, e o Duelo tem dois joysticks
    S.tut = true; startGame(m); S.tut = tut; S.mode = prev; save();
    if (G) { G.state = 'paused'; G.pausedFrom = 'ready'; openStickEditor('set'); }
  };
  $('#rksw').addEventListener('click', () => { Snd.click(); if (S.rkon !== 2) rankSai(); else rankEntra(); });
  const nk = $('#nick');
  nk.addEventListener('change', () => setNick(nk.value));
  nk.addEventListener('blur', () => setNick(nk.value));
  nk.addEventListener('keydown', e => { if (e.key === 'Enter') nk.blur(); });
  buildNet();
  $('#bhelp').onclick = () => { Snd.init(); Snd.click(); openHelp(); };
  $('#borient').onclick = () => { Snd.init(); Snd.click(); flipOrient(); };
  $('#bhelp2').onclick = () => { Snd.click(); openHelp(); };
  $('#breset').onclick = () => ask('Apagar progresso?', 'Moedas, skins, recordes e conquistas voltam ao começo. O que foi comprado com dinheiro continua seu. Não dá para desfazer.', 'Apagar tudo', () => {
    const sala = S.srvCode, velho = S; S = defaultSave(); if (sala) S.srvCode = sala; voltaPagos(velho); fixSave(); save(); Cloud.push(true);
    refreshAfterSync(); syncQuick(); if (APP) appDo('loja', JSON.stringify(playAll())); toast('Progresso apagado.', 'trash');
  });
  $('#ayes').onclick = () => { closeModal('mask'); const f = askFn; askFn = null; if (f) f(); };
  for (const b of $$('[data-close]')) b.addEventListener('click', () => { Snd.click(); b.closest('.modal').classList.remove('on'); });
}

/* ---------- passe da temporada: 20 níveis, trilha grátis e trilha paga. Os pontos vêm só de jogar ---------- */
function passInfo(id) { // sem id: a temporada de hoje. Vai pelo calendário do aparelho
  const d = new Date(), dia = Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - PASS_INI) / 864e5), n = id ? +id.slice(1) : Math.max(1, Math.floor(dia / PASS_DIAS) + 1), t = PASSES[n - 1];
  if (!t) return null;
  const fim = new Date(PASS_INI + (n * PASS_DIAS - 1) * 864e5);
  return Object.assign({ n, fim: String(fim.getUTCDate()).padStart(2, '0') + '/' + String(fim.getUTCMonth() + 1).padStart(2, '0'), resta: n * PASS_DIAS - Math.max(0, dia), acabou: dia >= n * PASS_DIAS }, t);
}
const passNow = () => passInfo();
const passLvl = p => Math.min(PASS_N, Math.floor(num(p) / PASS_LV));
const passPago = id => PAGO.has('ps-' + id);
const passVende = t => passPago(t.id) || onSale('ps', t); // no aplicativo, a trilha paga só aparece se o produto existir no Google Play
const passItem = r => typeof r === 'string' ? { k: r.slice(0, 2), o: byKind(r.slice(0, 2), r.slice(3)) } : null;
function passDa(r) { // entrega um prêmio: moedas ou item (sem trocar o que está em uso)
  if (typeof r === 'number') { S.coins += r; return r + ' moedas'; }
  const { k, o } = passItem(r), l = k === 'sk' ? S.owned : k === 'tr' ? S.trails : S.unl; if (!l.includes(o.id)) l.push(o.id);
  return { sk: 'Skin ', tr: 'Efeito ', th: 'Cenário ' }[k] + o.name;
}
function passPronto(t, p, got) { // o que já dá para pegar: [chave, prêmio]
  const out = []; for (let n = 1; n <= passLvl(p); n++) { if (t.f[n] !== undefined && !got.includes('f' + n)) out.push(['f' + n, t.f[n]]); if (passPago(t.id) && !got.includes('p' + n)) out.push(['p' + n, t.p[n - 1]]); }
  return out;
}
function passSync() { // virou a temporada: o que ficou sem pegar é entregue, e a nova começa do zero
  const P = S.passe, now = passNow(), id = now ? now.id : ''; if (P.t === id) return now;
  const velha = P.t && passInfo(P.t); let n = 0;
  if (velha && !velha.acabou) return velha; // relógio do aparelho voltou no tempo: a temporada guardada continua
  if (velha) { for (const [, r] of passPronto(velha, P.p, P.got)) { passDa(r); n++; } P.h[P.t] = num(P.p); }
  P.t = id; P.p = 0; P.got = []; save();
  if (n) setTimeout(() => toast(`O passe ${velha.name} acabou. ${n === 1 ? 'O prêmio que faltava foi entregue.' : 'Os ' + n + ' prêmios que faltavam foram entregues.'}`, 'crown'), 800);
  return now;
}
function passGain(n) {
  const t = passSync(); if (!t || t.acabou || !(n > 0)) return;
  const a = passLvl(S.passe.p); S.passe.p = Math.min(PASS_LV * PASS_N, num(S.passe.p) + Math.round(n)); const b = passLvl(S.passe.p);
  if (b > a) setTimeout(() => { toast(`Passe: nível ${b}! ${passPronto(t, S.passe.p, S.passe.got).length ? 'Tem prêmio para pegar.' : ''}`, 'crown'); }, 2100);
}
function passCompra(id) { // pagou: a trilha abre na hora, com tudo dos níveis já alcançados
  if (!passPago(id)) return;
  const now = passSync(), t = passInfo(id);
  if (t && (!now || now.id !== id)) for (let n = 1; n <= passLvl(S.passe.h[id]); n++) passDa(t.p[n - 1]); // o Pix caiu depois do fim: entrega o que a pessoa alcançou
}
function passPega(q) {
  const t = passSync(); if (!t) return; const l = passPronto(t, S.passe.p, S.passe.got).filter(x => !q || x[0] === q); if (!l.length) return;
  const nomes = []; let moedas = 0; for (const [k, r] of l) { S.passe.got.push(k); const s = passDa(r); if (typeof r === 'number') moedas += r; else nomes.push(s); }
  if (moedas) nomes.push(fmt(moedas) + ' moedas'); save(); updateCoins(); Snd.ach(); checkAch();
  toast(nomes.length > 3 ? `Você pegou ${l.length} prêmios!` : 'Você pegou: ' + nomes.join(', ').replace(/, ([^,]*)$/, ' e $1') + '.', 'check'); renderPass();
}
function passCel(t, tipo, n) {
  const r = tipo === 'f' ? t.f[n] : t.p[n - 1], pago = tipo === 'p'; if (r === undefined) return '<div class="pc vz"></div>';
  const got = S.passe.got.includes(tipo + n), la = passLvl(S.passe.p) >= n, tem = !pago || passPago(t.id), x = passItem(r), nome = x ? x.o.name : fmt(r) + ' moedas', tp = x ? { sk: 'Skin', tr: 'Efeito', th: 'Cenário' }[x.k] : '';
  const uso = x && got && (x.k === 'sk' ? S.skin : x.k === 'tr' ? S.trail : S.theme) === x.o.id;
  const pe = got ? (x && !uso ? `<button class="btn mini" data-pu="${x.k}:${x.o.id}">Usar</button>` : `<span class="ok"><svg class="i"><use href="#i-check"/></svg>${uso ? 'Em uso' : 'Pego'}</span>`)
    : la && tem ? `<button class="btn gold mini" data-pg="${tipo + n}">Pegar</button>` : `<span class="tr"><svg class="i"><use href="#i-lock"/></svg>${la ? 'Trilha paga' : 'Nível ' + n}</span>`;
  return `<div class="pc${pago ? ' pg' : ''}${got ? ' got' : la && tem ? ' da' : ''}">${x ? `<canvas data-${x.k}="${x.o.id}" aria-hidden="true"></canvas><button class="look" data-pv="${x.k}:${x.o.id}" aria-label="Ver ${esc(tp + ' ' + nome)}"></button>` : `<span class="mo"><i class="coin"></i></span>`}<b>${esc(nome)}</b>${tp ? `<small>${tp}</small>` : ''}${pe}</div>`;
}
function renderPass() {
  updateCoins(); const t = passSync(), box = $('#passbox');
  if (!t) { $('#passt').textContent = 'Passe'; box.innerHTML = '<p class="why" style="margin:30px 10px">A próxima temporada está sendo preparada. Seus itens continuam com você.</p>'; return; }
  buildSprites(L.cell); $('#passt').textContent = 'Passe ' + t.name;
  const p = num(S.passe.p), l = passLvl(p), cheio = l >= PASS_N, cur = p - l * PASS_LV, vende = passVende(t), pago = passPago(t.id), pr = passPronto(t, p, S.passe.got).length;
  const it = t.p.filter(r => typeof r === 'string').length, mo = t.p.reduce((a, r) => a + (typeof r === 'number' ? r : 0), 0), top = passItem(t.p[PASS_N - 1]);
  box.innerHTML = `<div class="ptop"><div class="pbar"><b>Nível ${l}</b><span>${cheio ? 'Completo!' : `${cur} de ${PASS_LV} pontos`}</span><div class="bar"><i style="width:${cheio ? 100 : Math.round(cur / PASS_LV * 100)}%"></i></div></div>
    <p>${t.resta === 1 ? 'Último dia!' : `Faltam ${t.resta} dias.`} Termina em ${t.fim}, à meia-noite.</p>
    ${pr ? `<button class="btn gold" data-pg="">Pegar ${pr === 1 ? 'prêmio' : pr + ' prêmios'}</button>` : ''}
    ${vende && !pago ? `<div class="pcta"><canvas data-${top.k}="${top.o.id}" aria-hidden="true"></canvas><div><b>Trilha paga</b><p>${it} itens que não entram na loja e ${fmt(mo)} moedas. Cada prêmio abre quando você chega ao nível.${t.resta <= 10 ? ` <b class="av">Restam só ${t.resta === 1 ? 'hoje' : t.resta + ' dias'} para subir de nível.</b>` : ''}</p><button class="btn pay" data-pay="ps:${t.id}">Liberar por ${esc(payPrice('ps', t))}</button></div></div>` : ''}</div>
    <div class="ptr${vende ? '' : ' so'}"><div class="ph"><span>Grátis</span><i></i>${vende ? `<span>${pago ? 'Paga (liberada)' : 'Paga'}</span>` : ''}</div>${Array.from({ length: PASS_N }, (_, i) => i + 1).filter(n => vende || t.f[n] !== undefined).map(n => `<div class="pr${l >= n ? ' ok' : ''}" data-n="${n}">${passCel(t, 'f', n)}<i class="nv">${n}</i>${vende ? passCel(t, 'p', n) : ''}</div>`).join('')}</div>
    <div class="how"><span><b>Como subir:</b> cada partida dá até ${PASS_MAX} pontos, cada missão do dia dá ${PASS_MIS} e cumprir as três dá mais ${PASS_TRES}.</span><span><b>Só visual:</b> nada aqui deixa a cobra mais forte.</span><span><b>Fim da temporada:</b> o que você já alcançou é seu para sempre. O que ficou para trás não abre mais.</span></div>`;
  requestAnimationFrame(() => { if (screen === 'pass') for (const c of $$('#passbox canvas')) if (c.offsetWidth) drawCardPreview(c); });
}
function onPassClick(e) {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.pg !== undefined) { passPega(d.pg); return; }
  if (d.pay) { payStart(d.pay); return; }
  if (d.pv) { Snd.click(); openItem(d.pv + ':passe'); return; }
  if (d.pu) { Snd.click(); const [k, id] = d.pu.split(':'); { const x = { k, o: byKind(k, id) }; if (!x.o || !hasIt(x)) return; giveIt(x); } save(); renderPass(); }
}

/* ---------- recibos: item pago só vale com um recibo assinado pelo servidor de pagamento ----------
   O servidor assina com a chave privada, que só ele tem; aqui fica a pública, que só serve para conferir. Nada escrito no salvo dá item pago.
   dono.ITEM.PEDIDO.DIA.ASSINATURA: libera neste aparelho. mostra.ITEM.NUMERO.DIA.ASSINATURA: só para provar aos outros no online; quem recebe não consegue usar para si */
const PAGO = new Set(), PROVA = new Map(); // o que os recibos conferidos liberam agora (nunca vai para o salvo) e a prova de cada item
const ehPago = (k, o) => isPremium(k, o) || !!(o.pass && o.pass[1] === 'p');
const itemDe = (k, o) => o.pass ? 'ps-' + o.pass[0] : k + '-' + o.id;
const pagoOk = (k, o) => PAGO.has(itemDe(k, o));
const lojaOn = () => !!PAY_URL && !!RECIBO_PUB;
let pubKey = null;
async function reciboLe(txt, tipo) {
  const m = /^((dono|mostra)\.((?:sk|tr|ps)-[a-z0-9]{1,20})\.([a-f0-9]{12,16})\.(\d{8}))\.([A-Za-z0-9_-]{86})$/.exec(typeof txt === 'string' ? txt : '');
  if (!m || m[2] !== tipo || !RECIBO_PUB) return null;
  try {
    if (!pubKey) { const [x, y] = RECIBO_PUB.split('.'); pubKey = await crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', x, y }, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']); }
    return await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, pubKey, b64.dec(m[6]), new TextEncoder().encode('snakeon.' + m[1])) ? { item: m[3], id: m[4], dia: m[5] } : null;
  } catch (e) { return null; }
}
async function recibosLe() { // refaz do zero o que está liberado
  const ok = new Set(), pr = new Map();
  for (const t of S.recibos) { const a = await reciboLe(t, 'dono'); if (a) ok.add(a.item); else { const b = await reciboLe(t, 'mostra'); if (b) pr.set(b.item, t); } }
  if (APP) for (const id of S.gp) { const x = playItem(id); if (x) ok.add(itemDe(x.k, x.o)); } // no aplicativo quem garante é o Google Play, que confere de novo a cada abertura
  PAGO.clear(); for (const i of ok) PAGO.add(i); PROVA.clear(); for (const [i, t] of pr) PROVA.set(i, t);
}
async function reciboNovo(d, item, pedido) { // resposta do servidor: só entra se a assinatura e o item baterem
  const r = d && await reciboLe(d.recibo, 'dono'); if (!r || r.item !== item || (pedido && r.id !== pedido)) return false;
  const m = await reciboLe(d.mostra, 'mostra'); S.recibos = S.recibos.filter(t => !t.startsWith('dono.' + item + '.' + r.id + '.') && !(m && t.startsWith('mostra.' + item + '.')));
  S.recibos.push(d.recibo); if (m && m.item === item) { S.recibos.push(d.mostra); PROVA.set(item, d.mostra); }
  PAGO.add(item); return true;
}
async function recibosConfere() { // uma vez por semana, com internet: compra devolvida deixa de valer. Sem resposta, nada muda
  if (!lojaOn() || !S.recibos.length || Date.now() - num(S.recT) < 7 * 864e5) return;
  S.recT = Date.now(); let saiu = false;
  for (const t of S.recibos.filter(t => t.startsWith('dono.'))) {
    const [, item, id] = t.split('.');
    try { const d = await (await fetch(PAY_URL + '/pedido/' + item + '-' + id)).json(); if (d && d.ok === false && d.status === 'devolvido') { S.recibos = S.recibos.filter(x => x !== t && !x.startsWith('mostra.' + item + '.')); saiu = true; } } catch (e) { return; }
  }
  if (saiu) { await recibosLe(); fixSave(); refreshAfterSync(); } save();
}
async function playProvas(l) { // compra do Google Play: o servidor confere a assinatura do Google e devolve o recibo do jogo, que vale no online e em outro aparelho
  if (!APP || !lojaOn() || !Array.isArray(l)) return;
  for (const p of l.slice(0, 40)) {
    const x = p && playItem(p.id); if (!x || PROVA.has(itemDe(x.k, x.o))) continue;
    try { const d = await (await fetch(PAY_URL + '/play', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ json: p.json, sig: p.sig }) })).json(); if (d && d.ok && await reciboNovo(d, itemDe(x.k, x.o))) save(); } catch (e) { return; }
  }
}
function semRecibo() { // skins e efeitos pagos escritos no salvo não valem mais nada. Quem comprou com moedas, antes de virarem pagos, recebe moedas uma vez
  const soma = [...S.owned.map(id => SKINS.find(o => o.id === id && isPremium('sk', o))), ...S.trails.map(id => TRAILS.find(o => o.id === id && isPremium('tr', o)))].filter(Boolean);
  if (!soma.length) return;
  S.owned = S.owned.filter(id => !SKINS.some(o => o.id === id && isPremium('sk', o))); S.trails = S.trails.filter(id => !TRAILS.some(o => o.id === id && isPremium('tr', o)));
  if (S.comp) return; S.comp = 1; const n = Math.min(COMP_MAX, soma.reduce((a, o) => a + o.price * COIN_X, 0)); S.coins += n;
  setTimeout(() => toast(`Skins e efeitos antigos agora são da loja paga. Você recebeu ${fmt(n)} moedas no lugar.`, 'bag'), 1500);
}
/* moedas: o salvo leva um selo. Não é um cofre (o segredo está no próprio jogo), mas mudar o número à mão deixa de funcionar */
const COIN_MAX = 99999, COMP_MAX = 3000;
function gravaSelado() { try { const t = JSON.stringify(S); localStorage.setItem(SAVE_KEY, t.slice(0, -1) + ',"selo":"' + selar(t) + '"}'); if (!localStorage.getItem(SAVE_KEY + '_s')) localStorage.setItem(SAVE_KEY + '_s', '1'); } catch (e) { } }
const selar = t => progSum('moeda' + t.length + t + 'sn4k3');
function conferidas(coins, certo, tinha, jogos) { // selo errado: volta ao que dá para ter com as partidas jogadas. Salvo antigo, ainda sem selo: vale, dentro do possível
  return Math.min(COIN_MAX, Math.max(0, Math.floor(num(coins))), certo ? COIN_MAX : tinha ? 50 + num(jogos) * 20 : 3000 + num(jogos) * 300);
}

/* ---------- modo Livre 360°: movimento contínuo em qualquer direção, mapa grande e câmera ---------- */
let FW = 56, FH = 96; // o mapa segue o formato da tela: em pé ou deitado
const FSEG = 0.2;
const FSPEED = [4.6, 6.0, 7.4];
const fang = d => ((d + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
let FT = { key: '', pat: null };

function fSnake(id, bot, name, skin) {
  const s = makeSnake(id, bot, name, skin);
  s.free = true; s.pts = []; s.len = 5; s.x = 0; s.y = 0; s.tgt = 0; s.boost = false; s.dropT = 0; s.bb = [0, 0, 0, 0];
  return s;
}
function fSync(s) {
  s.body.length = Math.max(2, Math.round(s.len));
  s.dir = ((Math.round(s.ang / (Math.PI / 2)) % 4) + 5) % 4;
  let x0 = s.x, x1 = s.x, y0 = s.y, y1 = s.y;
  const p = s.pts;
  for (let i = 0; i < p.length; i += 2) { const x = p[i], y = p[i + 1]; if (x < x0) x0 = x; else if (x > x1) x1 = x; if (y < y0) y0 = y; else if (y > y1) y1 = y; }
  if (s.old) { const q = s.old.pts; for (let i = 0; i < q.length; i += 2) { const x = q[i], y = q[i + 1]; if (x < x0) x0 = x; else if (x > x1) x1 = x; if (y < y0) y0 = y; else if (y > y1) y1 = y; } } // o pedaço que ainda está saindo também conta
  s.bb[0] = x0; s.bb[1] = x1; s.bb[2] = y0; s.bb[3] = y1;
}
function fPlace(s, x, y, ang, len) {
  s.x = x; s.y = y; s.ang = ang; s.tgt = ang; s.len = len; s.alive = true; s.boost = false; s.ghost = 0; s.lumps = []; s.dies = null; s.old = null;
  s.pts = [];
  const n = Math.ceil(len / FSEG) + 3, ca = Math.cos(ang), sa = Math.sin(ang), am = len >= 4 ? (s.id % 2 ? 0.42 : -0.42) : 0; // nasce ondulada, e não reta como um palito
  for (let i = 0; i < n; i++) { const d = i * FSEG * 0.95, w = am * Math.sin(d * 1.15) * Math.min(1, d / 1.6); s.pts.push(x - ca * d - sa * w, y - sa * d + ca * w); }
  fSync(s);
}
function fClear(g, x, y, r, skip) {
  if (rockAt(g, x, y, r)) return false;
  for (const o of g.snakes) {
    if (o === skip || !o.alive || !o.pts.length) continue;
    if (x < o.bb[0] - r || x > o.bb[1] + r || y < o.bb[2] - r || y > o.bb[3] + r) continue;
    const p = o.pts;
    for (let i = 0; i < p.length; i += 4) if ((p[i] - x) ** 2 + (p[i + 1] - y) ** 2 < r * r) return false;
  }
  return true;
}
function fRespawn(g, s, first) {
  const p = g.snakes[0];
  for (let k = 0; k < 40; k++) {
    const x = rnd(g.z[0] + 5, g.z[2] - 5), y = rnd(g.z[1] + 5, g.z[3] - 5);
    if (p !== s && p.alive && (p.x - x) ** 2 + (p.y - y) ** 2 < (first ? 230 : 150)) continue;
    if (!fClear(g, x, y, k < 30 ? 6 : 4, s)) continue; // primeiro tenta lugares bem livres
    if (k < 30 && g.snakes.some(o => o !== s && o.alive && (o.x - x) ** 2 + (o.y - y) ** 2 < 100)) continue; // e longe da cabeça das outras
    let ang = Math.atan2(FH / 2 - y, FW / 2 - x) + rnd(-0.8, 0.8), bv = -1; s.x = x; s.y = y;
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, v = fRay(g, s, a) - Math.abs(fang(a - ang)) * 0.3; if (v > bv) { bv = v; if (fRay(g, s, a) >= 4) ang = a; } } // nasce virada para o lado com mais espaço
    fPlace(s, x, y, ang, first ? rnd(6, 15) : 6); s.cap = Math.round(rnd(28, 64));
    s.ghost = first ? 0 : 1600;
    return;
  }
  s.alive = false; s.respawn = g.time + 800; // sem lugar livre agora: tenta de novo daqui a pouco
}
// a cobra engorda conforme come: do tamanho 5 ao 65 vai de 1 a quase 2 vezes a largura
function fThick(s) { return s.boss ? (s.thick || 1.5) : 1 + Math.min(0.9, Math.max(0, s.len - 5) / 66); }
function wallAt(g, x, y, m) { const R = g.walls; if (!R) return false; for (const k of R) { const dx = Math.max(k[0] - x, 0, x - k[0] - k[2]), dy = Math.max(k[1] - y, 0, y - k[1] - k[3]); if (dx * dx + dy * dy < m * m) return true; } return false; }
function rockAt(g, x, y, m) { if (wallAt(g, x, y, m)) return true; const R = g.rocks; if (!R) return false; for (const k of R) { const dx = x - k[0], dy = y - k[1], rr = k[2] + m; if (dx * dx + dy * dy < rr * rr) return true; } return false; }
// quanto espaço livre há numa direção (em passos de 1,2 casa): os robôs usam para não entrar em canto apertado
function fRay(g, s, a) {
  const ca = Math.cos(a), sa = Math.sin(a);
  for (let n = 1; n <= 7; n++) {
    const px = s.x + ca * n * 1.2, py = s.y + sa * n * 1.2;
    if ((!g.wrap && (px < g.z[0] + 0.6 || py < g.z[1] + 0.6 || px > g.z[2] - 0.6 || py > g.z[3] - 0.6)) || rockAt(g, px, py, 0.5)) return n - 1;
    for (const o of g.snakes) {
      if (!o.alive || o.ghost > 0 || px < o.bb[0] - 1 || px > o.bb[1] + 1 || py < o.bb[2] - 1 || py > o.bb[3] + 1) continue;
      const p = o.old ? o.pts.concat(o.old.pts) : o.pts, rk = (0.37 * fThick(o) + 0.52) ** 2;
      for (let i = o === s ? 24 : 0; i < p.length; i += 4) if ((p[i] - px) ** 2 + (p[i + 1] - py) ** 2 < rk) return n - 1;
    }
  }
  return 7;
}
function fAddFood(g, t, extra) {
  extra = extra || {};
  let x = extra.x, y = extra.y;
  const p = g.snakes[0];
  if (x === undefined) {
    for (let k = 0; k < 30; k++) {
      if (extra.near && p && p.alive) { const a = rnd(6.283), r = rnd(4, 8); x = p.x + Math.cos(a) * r; y = p.y + Math.sin(a) * r; }
      else { x = rnd(g.z[0] + 1.2, g.z[2] - 1.2); y = rnd(g.z[1] + 1.2, g.z[3] - 1.2); }
      x = clamp(x, g.z[0] + 1.2, g.z[2] - 1.2); y = clamp(y, g.z[1] + 1.2, g.z[3] - 1.2);
      if (rockAt(g, x, y, 0.7) || (g.ports && g.ports.some(q => (q[0] - x) ** 2 + (q[1] - y) ** 2 < 4))) continue;
      if (!p || !p.alive || (p.x - x) ** 2 + (p.y - y) ** 2 > 6) break;
    }
  }
  const em = g.wrap ? 0.6 : 1.25; // longe da parede: ninguém precisa raspar nela para comer
  const f = { x: clamp(x, em, FW - em), y: clamp(y, em, FH - em), t, born: g.time, ttl: extra.ttl || 0, v: rndi(0, 4), ph: rnd(0, 6.28), id: g.uid++, col: extra.col, small: !!extra.small, rest: !!extra.rest };
  g.foods.push(f);
  return f;
}
function createFreeGame(speed, modeId) {
  const m = modeById(modeId || 'livre'), F = fugAtual();
  if (LAND) { FW = 96; FH = 56; } else { FW = 56; FH = 96; }
  if (m.size) { FW = m.size[LAND ? 1 : 0]; FH = m.size[LAND ? 0 : 1]; }
  if (m.fit) { const a = m.duel ? gameArea() : fitRect(), c = clamp(Math.min(a.w, a.h) / (m.duel ? 24 : 19), 13, 26); FW = clamp(Math.floor(a.w / c), 14, 64); FH = clamp(Math.floor(a.h / c), 14, 64); }
  const g = {
    mode: m.id, free: true, royale: !!m.royale, net: m.net ? NET.role : null, speed, cols: FW, rows: FH, wrap: !!m.wrap, zen: !!m.zen, demo: false,
    fug: m.fug ? F : null, inv: { dash: 1, freeze: 1, bomb: 1 }, nextHunter: F.gap * 1000, fugT: 0,
    fit: !!m.fit, nopow: !!(m.zen || m.duel), fruitN: m.fit ? Math.max(8, Math.round(FW * FH / 55)) : m.fruits, nextClock: m.timer ? rnd(6000, 9000) : 1e15,
    obst: [], maze: -1, snakes: [], foods: [],
    score: 0, combo: 1, lastEat: -1e9, maxCombo: 1, fruits: 0, gems: 0, kills: 0, powers: 0, pellets: 0,
    time: 0, acc: 0, tickN: 0, cd: 0, state: 'ready', timeLeft: 0,
    fx: { slow: 0, magnet: 0, ghost: 0, double: 0, shield: 0, freeze: 0, dash: 0 },
    nextPower: rnd(6000, 10000), deathT: 0, cause: '', killerName: '', maxLen: 5, uid: 1,
    level: 1, prevBest: S.best[m.id] || 0, recShown: false, hit: null, cam: { x: FW / 2, y: FH / 2 + 4 }, ai: 0,
    rocks: [], walls: [], lakes: [], ports: [], rec: [], recT: 0, nextChest: m.treasure ? 6000 : 1e15, chests: 0, limit: m.fug ? F.t * 1000 : m.treasure ? 120000 : m.timer ? m.timer * 1000 : 0,
    z: [0, 0, FW, FH], nextBoss: m.boss ? rnd(35000, 45000) : 1e15, place: 0
  };
  const p = fSnake(0, false, 'Você', S.skin);
  g.snakes.push(p); fPlace(p, FW / 2, FH / 2 + 4, -Math.PI / 2, 5);
  g.timeLeft = g.limit;
  if (m.duel) { // dois jogadores: cada um do seu lado, sem vir de frente
    g.duel = true; g.losers = []; p.name = 'Jogador 1';
    const q = fSnake(1, false, 'Jogador 2', p.skin === 'coral' ? 'oceano' : 'coral'); g.snakes.push(q);
    if (LAND) { fPlace(p, FW * 0.16, FH * 0.6, -Math.PI / 2, 5); fPlace(q, FW * 0.84, FH * 0.4, Math.PI / 2, 5); }
    else { fPlace(p, FW * 0.28, FH * 0.8, 0, 5); fPlace(q, FW * 0.72, FH * 0.2, Math.PI, 5); }
  }
  if (m.mazeF) { // muros: fileiras de pedras, longe do começo e umas das outras; mais dois pares de portais
    const cx = FW / 2, cy = FH / 2 + 4; let walls = 0;
    const hits = (r, pad) => (cx > r[0] - 8 && cx < r[0] + r[2] + 8 && cy > r[1] - 8 && cy < r[1] + r[3] + 8) || r[0] < 4 || r[1] < 4 || r[0] + r[2] > FW - 4 || r[1] + r[3] > FH - 4 || g.walls.some(o => r[0] < o[0] + o[2] + pad && r[0] + r[2] > o[0] - pad && r[1] < o[1] + o[3] + pad && r[1] + r[3] > o[1] - pad);
    for (let k = 0; k < 400 && walls < 15; k++) { // muros retos; alguns fazem um cotovelo
      const hor = Math.random() < 0.5, n = r2(rnd(6, 13)), x = r2(rnd(4, FW - 4)), y = r2(rnd(4, FH - 4)), a = hor ? [x, y, n, 1.1] : [x, y, 1.1, n];
      if (hits(a, 4.6)) continue;
      const add = [a];
      if (Math.random() < 0.4) { const m2 = r2(rnd(4, 8)), end = Math.random() < 0.5, b = hor ? [end ? x + n - 1.1 : x, Math.random() < 0.5 ? y - m2 : y + 1.1, 1.1, m2] : [Math.random() < 0.5 ? x - m2 : x + 1.1, end ? y + n - 1.1 : y, m2, 1.1]; if (!hits(b, 4.6)) add.push(b); }
      g.walls.push(...add); walls++;
    }
    for (let k = 0; k < 200 && g.ports.length < 4; k++) { const x = rnd(6, FW - 6), y = rnd(6, FH - 6); if ((x - cx) ** 2 + (y - cy) ** 2 > 110 && !wallAt(g, x, y, 3.2) && !g.ports.some(q => (q[0] - x) ** 2 + (q[1] - y) ** 2 < 60)) g.ports.push([r2(x), r2(y), 1.2]); }
    if (g.ports.length % 2) g.ports.pop();
    g.map = 'Labirinto';
  } else if (!m.royale && !m.fit && !m.timer && NET.role !== 'client') { // sorteia o mapa: campo aberto, pedreira, lagoa ou portais
    const kind = pick(['aberto', 'pedreira', 'pedreira', 'lagoa', 'lagoa', 'portais', 'portais']), cx = FW / 2, cy = FH / 2 + 4;
    const free = (x, y, r) => (x - cx) ** 2 + (y - cy) ** 2 > 110 && !g.rocks.concat(g.lakes, g.ports).some(q => (q[0] - x) ** 2 + (q[1] - y) ** 2 < (q[2] + r + 3) ** 2);
    const put = (arr, n, r0, r1) => { for (let k = 0; k < 80 && arr.length < n; k++) { const r = rnd(r0, r1), x = rnd(6, FW - 6), y = rnd(6, FH - 6); if (free(x, y, r)) arr.push([r2(x), r2(y), r2(r)]); } };
    if (kind === 'lagoa') put(g.lakes, 9, 2.6, 4.6);
    if (kind === 'portais') { put(g.ports, 4, 1.2, 1.2); if (g.ports.length % 2) g.ports.pop(); }
    put(g.rocks, kind === 'pedreira' ? 18 : kind === 'aberto' ? 0 : 7, 1.1, 2.4);
    g.map = { aberto: 'Campo aberto', pedreira: 'Pedreira', lagoa: 'Lagoa', portais: 'Portais' }[kind];
  }
  if ((m.treasure || m.fug) && NET.role !== 'client') { // estes modos sempre têm dois pares de portais
    const cx = FW / 2, cy = FH / 2 + 4;
    for (let k = 0; k < 400 && g.ports.length < 4; k++) { const x = rnd(6, FW - 6), y = rnd(6, FH - 6); if ((x - cx) ** 2 + (y - cy) ** 2 > 110 && !rockAt(g, x, y, 3.2) && !inLake(g, x, y) && !g.ports.some(q => (q[0] - x) ** 2 + (q[1] - y) ** 2 < 120)) g.ports.push([r2(x), r2(y), 1.2]); }
    if (g.ports.length % 2) g.ports.pop();
  }
  const names = FREE_NAMES.slice().sort(() => Math.random() - 0.5), used = new Set([p.skin]);
  for (let i = 0; i < (m.fug ? F.bots : m.bots === 0 ? 0 : m.bots || 4); i++) {
    const sk = pick(SKINS.filter(s => !used.has(s.id) && !s.square && !s.lock && !s.custom)) || pick(SKINS.filter(s => !s.square && !s.lock && !s.custom)); used.add(sk.id);
    const b = fSnake(i + 1, true, names[i], sk.id);
    if (m.fug) b.flank = rnd(-3.5, 3.5); // cada caçadora vem por um lado
    b.agg = Math.random(); // cada robô tem um jeito: uns só comem, outros caçam
    g.snakes.push(b); fRespawn(g, b, true);
  }
  for (let i = 0; i < g.fruitN; i++) fAddFood(g, 'fruit');
  return g;
}
function inLake(g, x, y) { const R = g.lakes; if (!R || !R.length) return false; for (const k of R) { const dx = x - k[0], dy = y - k[1]; if (dx * dx + dy * dy < k[2] * k[2]) return true; } return false; }
// quanto maior a cobra, mais devagar: do tamanho 8 ao 80 ela perde até 40% da velocidade (o chefão tem a velocidade dele).
// O turbo sente só metade disso, então cobra grande usa o turbo para correr (e o turbo gasta tamanho, o que deixa ela mais leve)
// crescer fica mais lento conforme a cobra aumenta: no tamanho 10 cada comida vale 55%, no 30 vale 23%, no 60 vale 13%
// (os robôs já têm o tamanho máximo deles)
function fGrow(s) { return s.bot && !s.net ? 1 : 0.55 / (1 + Math.max(0, s.len - 10) / 15); }
function fSizeMul(s) { return s.boss ? 1 : 1 - 0.4 * clamp((s.len - 8) / 72, 0, 1); }
function fSpeedAt(g, s, boost) { const sm = fSizeMul(s); return (inLake(g, s.x, s.y) ? 0.62 : 1) * (s.vmul || 1) * FSPEED[g.speed] * (boost && s.len > 6 ? 1.8 * Math.sqrt(sm) : sm) * (s.bot && g.fx.slow > 0 ? 0.6 : 1) * (!s.bot && g.fx.dash > 0 ? 2 : 1); }
function fSpeed(g, s) { return fSpeedAt(g, s, s.boost); }
function fMove(g, s, sec) {
  const boosting = s.boost && s.len > 6, gh = s.ghost > 0 || (!s.bot && g.fx.ghost > 0);
  const turn = (s.net ? 5.6 : s.bot ? 4.4 : (JSENS[S.set.jsens] || JSENS.media).turn * (S.set.qturn ? 1.4 : 1)) * (boosting ? 0.85 : 1) * sec;
  s.ang = fang(s.ang + clamp(fang(s.tgt - s.ang), -turn, turn));
  const v = fSpeed(g, s) * sec;
  s.x += Math.cos(s.ang) * v; s.y += Math.sin(s.ang) * v;
  if (gh && !g.wrap) {
    if (s.x < g.z[0] + 0.5 || s.x > g.z[2] - 0.5) { s.x = clamp(s.x, g.z[0] + 0.5, g.z[2] - 0.5); s.ang = fang(Math.PI - s.ang); s.tgt = s.ang; }
    if (s.y < g.z[1] + 0.5 || s.y > g.z[3] - 0.5) { s.y = clamp(s.y, g.z[1] + 0.5, g.z[3] - 0.5); s.ang = fang(-s.ang); s.tgt = s.ang; }
  }
  let ax = s.pts[0], ay = s.pts[1], d = Math.hypot(s.x - ax, s.y - ay);
  while (d >= FSEG) { const k = FSEG / d; ax += (s.x - ax) * k; ay += (s.y - ay) * k; s.pts.unshift(ax, ay); d -= FSEG; }
  if (boosting) {
    const l0 = Math.round(s.len);
    s.len = Math.max(6, s.len - 0.9 * sec); // turbo gasta tamanho: 0,9 por segundo, e é isso que cai no chão
    if (!s.bot && Math.round(s.len) < l0) bump('hlen');
    s.dropT += sec;
    if (s.dropT > 0.28 && g.foods.length < 400 && g.net !== 'client' && !g.rep) { s.dropT = 0; const q = s.old && s.old.pts.length > 1 ? s.old.pts : s.pts, n = q.length; fAddFood(g, 'pellet', { x: q[n - 2] + rnd(-0.2, 0.2), y: q[n - 1] + rnd(-0.2, 0.2), ttl: 9000, col: skinById(s.skin).body[0], small: true }); }
  }
  const need = (Math.ceil(s.len / FSEG) + 2) * 2;
  if (s.pts.length > need) s.pts.length = need;
  if (s.old) { const left = Math.max(0, need - s.pts.length); if (s.old.pts.length > left) s.old.pts.length = left; if (left < 4) s.old = null; } // o rabo vai sendo puxado para dentro do portal
  fSync(s);
}
function fDanger(g, s, a) {
  const zm = g.royale ? 2 : 1.4; // margem da parede (a zona anda, então lá é maior)
  const far = s.boost && s.len > 6 ? 1.9 : 1; // no turbo a curva é mais aberta: olha mais longe
  for (const dd of [0.8, 1.6, 2.4, 3.3]) {
    const px = s.x + Math.cos(a) * dd * far, py = s.y + Math.sin(a) * dd * far;
    if ((!g.wrap && (px < g.z[0] + zm || py < g.z[1] + zm || px > g.z[2] - zm || py > g.z[3] - zm)) || rockAt(g, px, py, 0.75)) return (4.2 - dd) / 3.2;
    // para onde as outras cabeças vão estar: não cruza na frente de quem vem vindo (só de quem ele está caçando)
    if (s.bot) for (const o of g.snakes) {
      if (o === s || !o.alive || o.ghost > 0 || o.id === s.prey) continue;
      const ob = o.boost && o.len > 6 ? 1.8 : 1, hx = o.x + Math.cos(o.ang) * dd * 0.9 * ob, hy = o.y + Math.sin(o.ang) * dd * 0.9 * ob;
      if ((hx - px) ** 2 + (hy - py) ** 2 < 1.5) return 0.8 * (4.2 - dd) / 3.2;
    }
    for (const o of g.snakes) {
      if (o === s || !o.alive || o.ghost > 0) continue;
      if (px < o.bb[0] - 1 || px > o.bb[1] + 1 || py < o.bb[2] - 1 || py > o.bb[3] + 1) continue;
      const p = o.old ? o.pts.concat(o.old.pts) : o.pts, rk = (0.37 * fThick(o) + 0.55) ** 2; // cobra gorda ocupa mais espaço
      for (let i = 0; i < p.length; i += 4) { const dx = p[i] - px, dy = p[i + 1] - py; if (dx * dx + dy * dy < rk) return (4.2 - dd) / 3.2; }
    }
  }
  return 0;
}
// ---- olhos das cobras robôs ----
// Duas grades com os pedaços de corpo de todas as cobras, refeitas a cada rodada de decisão: uma para medir a folga até o corpo
// mais perto (casas de 2), outra para medir quanto espaço livre tem num lugar (casas de 1).
const AI_OFF = [0, -0.3, 0.3, -0.62, 0.62, -0.95, 0.95, -1.35, 1.35, -1.85, 1.85, -2.45, 2.45, Math.PI];
const AIG = { g: null, t: -1, qw: 0, qh: 0, head: null, next: null, px: null, py: null, own: null, rad: new Float32Array(64), fw: 0, fh: 0, occ: null, stat: null, statFor: null, rocky: false };
const AIS = { t: 0, c: 0, w: 0, x: 0, y: 0 }, AIH = { n: 0, x: new Float32Array(64), y: new Float32Array(64), vx: new Float32Array(64), vy: new Float32Array(64), r: new Float32Array(64) }, AIF = { q: null, seen: null, st: 0 };
function aiQ(x, y) { return clamp(Math.floor(x / 2) + 1, 0, AIG.qw - 1) + clamp(Math.floor(y / 2) + 1, 0, AIG.qh - 1) * AIG.qw; }
function aiF(x, y) { return clamp(Math.floor(x), 0, AIG.fw - 1) + clamp(Math.floor(y), 0, AIG.fh - 1) * AIG.fw; }
function aiBuild(g) {
  const qw = Math.ceil(FW / 2) + 2, qh = Math.ceil(FH / 2) + 2, fw = Math.ceil(FW), fh = Math.ceil(FH);
  if (AIG.qw !== qw || AIG.qh !== qh) { AIG.qw = qw; AIG.qh = qh; AIG.head = new Int32Array(qw * qh); }
  if (AIG.fw !== fw || AIG.fh !== fh) { AIG.fw = fw; AIG.fh = fh; AIG.occ = new Uint32Array(fw * fh); AIG.statFor = null; }
  AIG.head.fill(-1); AIG.occ.fill(0);
  let cap = 0;
  for (const o of g.snakes) if (o.alive) cap += (o.pts.length >> 2) + (o.old ? o.old.pts.length >> 2 : 0) + 2;
  if (!AIG.next || AIG.next.length < cap) { const c = Math.max(4096, cap * 2); AIG.next = new Int32Array(c); AIG.px = new Float32Array(c); AIG.py = new Float32Array(c); AIG.own = new Uint8Array(c); }
  let n = 0;
  for (let oi = 0; oi < g.snakes.length && oi < 64; oi++) {
    const o = g.snakes[oi]; if (!o.alive) continue;
    AIG.rad[oi] = o.boss ? 0.68 * (o.thick || 1.5) : 0.37 * fThick(o) + 0.34; // mesma distância que derruba em fCollide
    const bit = 1 << (oi & 31);
    for (const p of o.old ? [o.pts, o.old.pts] : [o.pts]) for (let i = 0; i + 1 < p.length; i += 4) {
      const x = p[i], y = p[i + 1], c = aiQ(x, y);
      AIG.px[n] = x; AIG.py[n] = y; AIG.own[n] = oi; AIG.next[n] = AIG.head[c]; AIG.head[c] = n; n++;
      AIG.occ[aiF(x, y)] |= bit;
    }
  }
  if (AIG.statFor !== g) { // pedras e muros não mudam: marca uma vez por partida (3 = não passa, 2 = perto de pedra)
    const st = new Uint8Array(fw * fh); AIG.rocky = !!((g.rocks && g.rocks.length) || (g.walls && g.walls.length));
    if (AIG.rocky) for (let iy = 0; iy < fh; iy++) for (let ix = 0; ix < fw; ix++) { const x = ix + 0.5, y = iy + 0.5; if (rockAt(g, x, y, 0.55)) st[ix + iy * fw] = 3; else if (rockAt(g, x, y, 1.6)) st[ix + iy * fw] = 2; }
    AIG.stat = st; AIG.statFor = g;
  }
  AIG.g = g; AIG.t = g.time;
}
// folga entre um ponto e o corpo mais perto que não seja o da própria cobra (negativo = encostou)
function aiClear(x, y, si, lim) {
  let best = lim; const cx = clamp(Math.floor(x / 2) + 1, 0, AIG.qw - 1), cy = clamp(Math.floor(y / 2) + 1, 0, AIG.qh - 1);
  for (let yy = Math.max(0, cy - 1); yy <= Math.min(AIG.qh - 1, cy + 1); yy++) for (let xx = Math.max(0, cx - 1); xx <= Math.min(AIG.qw - 1, cx + 1); xx++)
    for (let k = AIG.head[xx + yy * AIG.qw]; k >= 0; k = AIG.next[k]) {
      const o = AIG.own[k]; if (o === si) continue;
      const dx = AIG.px[k] - x, dy = AIG.py[k] - y, r = AIG.rad[o], m = best + r;
      if (dx * dx + dy * dy < m * m) best = Math.sqrt(dx * dx + dy * dy) - r;
    }
  return best;
}
// cabeças por perto e para onde vão: o caminho que elas vão fazer vira corpo, então também é perigo
function aiHeads(g, s, si) {
  let n = 0; const hunt = s.prey !== undefined && g.time < (s.huntUntil || 0);
  for (let oi = 0; oi < g.snakes.length && n < 64; oi++) {
    const o = g.snakes[oi]; if (oi === si || !o.alive || (hunt && o.id === s.prey) || (g.teams && s.team && o.team === s.team)) continue;
    const dx = o.x - s.x, dy = o.y - s.y; if (dx * dx + dy * dy > 196) continue;
    const v = g.fx.freeze > 0 && o.bot && !o.net ? 0 : fSpeed(g, o);
    AIH.x[n] = o.x; AIH.y[n] = o.y; AIH.vx[n] = Math.cos(o.ang) * v; AIH.vy[n] = Math.sin(o.ang) * v; AIH.r[n] = AIG.rad[oi] + 0.1; n++;
  }
  AIH.n = n;
}
// imagina a cobra virando para a direção a (com o limite de curva dela) e seguindo reto; guarda quando bate e a menor folga
// com tg (comida e alcance da boca): se o caminho passa pela comida, dali em diante ela vira ao longo da parede, e a parede ao lado não conta como aperto
function aiSim(g, s, si, a, boost, H, tg) {
  let x = s.x, y = s.y, ang = s.ang, minC = 9, minS = 9, got = false, t = 0;
  const bo = boost && s.len > 6, v = fSpeedAt(g, s, boost), dt = 0.06, om = 4.4 * (bo ? 0.85 : 1) * dt, z = g.z, zm = g.royale ? 1.2 : 0.4;
  while (t < H - 1e-6) {
    t += dt;
    ang = fang(ang + clamp(fang(a - ang), -om, om));
    x += Math.cos(ang) * v * dt; y += Math.sin(ang) * v * dt;
    if (g.wrap) { if (x < 0) x += FW; else if (x >= FW) x -= FW; if (y < 0) y += FH; else if (y >= FH) y -= FH; }
    let c = g.wrap ? 9 : Math.min(x - z[0], y - z[1], z[2] - x, z[3] - y) - zm;
    if (AIG.rocky && c > 0 && AIG.stat[aiF(x, y)] >= 2) { if (rockAt(g, x, y, tg ? 0.5 : 0.32)) c = -1; else if (rockAt(g, x, y, 0.9)) c = Math.min(c, 0.3); }
    if (tg && !got && (x - tg[0]) ** 2 + (y - tg[1]) ** 2 < tg[2]) { got = true; if (tg[3]) { const h = Math.min(x - z[0], z[2] - x) < Math.min(y - z[1], z[3] - y); a = h ? (Math.sin(ang) >= 0 ? Math.PI / 2 : -Math.PI / 2) : Math.cos(ang) >= 0 ? 0 : Math.PI; } }
    const cw = got ? c - 0.25 : c; // depois de comer, um pouco mais de folga da parede
    c = cw > 0.12 ? aiClear(x, y, si, 0.9) : cw;
    for (let k = 0; k < AIH.n && c > 0.12; k++) {
      const ex = AIH.vx[k] * t, ey = AIH.vy[k] * t, px = x - AIH.x[k], py = y - AIH.y[k], L2 = ex * ex + ey * ey;
      const u = L2 > 1e-6 ? clamp((px * ex + py * ey) / L2, 0, 1) : 0, dx = px - ex * u, dy = py - ey * u, cc = Math.sqrt(dx * dx + dy * dy) - AIH.r[k];
      if (cc < c) c = cc;
    }
    if (c < 0.12) { AIS.t = Math.min(t - dt, H - 0.001); AIS.c = AIS.w = Math.min(minC, c, cw); AIS.x = x; AIS.y = y; return; }
    if (c < minS) minS = c; c = Math.min(c, cw); if (c < minC) minC = c;
  }
  AIS.t = H; AIS.c = got ? minS : minC; AIS.w = minC; AIS.x = x; AIS.y = y;
}
// quanto espaço livre dá para alcançar a partir de um lugar (em casas, até cap): evita se meter num bolsão fechado
function aiSpace(g, x, y, bit, cap) {
  const w = AIG.fw, h = AIG.fh, N = w * h;
  if (!AIF.seen || AIF.seen.length !== N) { AIF.seen = new Uint32Array(N); AIF.q = new Int32Array(N); AIF.st = 0; }
  const st = ++AIF.st, seen = AIF.seen, q = AIF.q, occ = AIG.occ, sta = AIG.stat, z = g.z, wrap = g.wrap;
  const lx = wrap ? 0 : clamp(Math.ceil(z[0]), 0, w - 1), hx = wrap ? w - 1 : clamp(Math.floor(z[2] - 1), 0, w - 1), ly = wrap ? 0 : clamp(Math.ceil(z[1]), 0, h - 1), hy = wrap ? h - 1 : clamp(Math.floor(z[3] - 1), 0, h - 1);
  const c0 = clamp(Math.floor(x), lx, hx) + clamp(Math.floor(y), ly, hy) * w;
  let head = 0, tail = 0, n = 0; seen[c0] = st; q[tail++] = c0;
  while (head < tail && n < cap) {
    const c = q[head++], cx = c % w, cy = (c - cx) / w; n++;
    for (let d = 0; d < 4; d++) {
      let nx = cx + (d === 0 ? 1 : d === 1 ? -1 : 0), ny = cy + (d === 2 ? 1 : d === 3 ? -1 : 0);
      if (wrap) { if (nx < 0) nx = w - 1; else if (nx >= w) nx = 0; if (ny < 0) ny = h - 1; else if (ny >= h) ny = 0; }
      else if (nx < lx || nx > hx || ny < ly || ny > hy) continue;
      const nc = nx + ny * w; if (seen[nc] === st) continue; seen[nc] = st;
      if (sta[nc] === 3 || (occ[nc] & ~bit)) continue;
      q[tail++] = nc;
    }
  }
  return n;
}
function aiCrowd(g, s, x, y) { for (const o of g.snakes) if (o !== s && o.alive && (o.x - x) ** 2 + (o.y - y) ** 2 < 25) return true; return false; }
function fThink(g, s) {
  let tx, ty, bd = 1e9, rush = false, food = null;
  // mais de uma volta para o mesmo lado sem comer: não está conseguindo; esquece essa comida por uns segundos e vai para outro canto
  { const d = fang(s.ang - (s.a0 === undefined ? s.ang : s.a0)); s.a0 = s.ang; s.giro = (s.giro || 0) * ((s.giro || 0) * d < 0 ? 0.8 : 0.997) + d; if (s.nao && g.time > s.nao[2]) s.nao = null; if (Math.abs(s.giro) > 7.6) { s.giro = 0; s.wx = undefined; if (s.alvo) s.nao = [s.alvo[0], s.alvo[1], g.time + 5000]; } }
  // comida dentro do círculo da curva não se alcança virando: sem isto a cobra ficava girando em volta da fruta. Ela vai para outra e volta depois
  const R = fSpeed(g, s) / (4.4 * (s.boost && s.len > 6 ? 0.85 : 1)), rin = R - 0.7 - (fThick(s) - 1) * 0.37, ca = Math.cos(s.ang), sa = Math.sin(s.ang);
  for (const f of g.foods) {
    if (!isFood(f.t) && f.t !== 'chest') continue;
    if (s.nao && (f.x - s.nao[0]) ** 2 + (f.y - s.nao[1]) ** 2 < 6) continue;
    if (rin > 0) { const dx = f.x - s.x, dy = f.y - s.y; if (dx * dx + dy * dy < 4 * R * R) { const k = ca * dy - sa * dx > 0 ? R : -R; if ((dx + sa * k) ** 2 + (dy - ca * k) ** 2 < rin * rin) continue; } }
    if (g.royale && (f.x < g.z[0] + 2 || f.x > g.z[2] - 2 || f.y < g.z[1] + 2 || f.y > g.z[3] - 2)) continue;
    // restos de cobra derrotada valem muito: de longe (até umas 25 casas) o robô larga a fruta e corre para lá
    const d0 = (f.x - s.x) ** 2 + (f.y - s.y) ** 2, d = (f.rest && !g.fit ? d0 * 0.35 - 14 : d0) - (f.t === 'gem' ? 6 : 0) - (f.t === 'pellet' && !f.small ? 2 : 0) - (f.t === 'chest' ? 900 : 0);
    if (d < bd) { bd = d; tx = f.x; ty = f.y; food = f; rush = !!f.rest && d0 > 36; }
  }
  if (tx === undefined || (bd > 220 && bd > -200)) {
    if (s.wx === undefined || Math.random() < 0.01 || (s.wx - s.x) ** 2 + (s.wy - s.y) ** 2 < 4) { s.wx = rnd(g.z[0] + 4, g.z[2] - 4); s.wy = rnd(g.z[1] + 4, g.z[3] - 4); }
    tx = s.wx; ty = s.wy; food = null;
  }
  if (g.royale && (s.x < g.z[0] + 4 || s.x > g.z[2] - 4 || s.y < g.z[1] + 4 || s.y > g.z[3] - 4)) { tx = (g.z[0] + g.z[2]) / 2; ty = (g.z[1] + g.z[3]) / 2; } // perto da borda: volta para o meio
  // malandragem: os mais atrevidos escolhem uma cobra por perto e passam na frente dela para fechar o caminho
  const bk = BOTK[S.set.bots] || BOTK.normal, mean = [0.5, 1, 1.5][g.speed] * (s.agg || 0) * bk.mean * (g.net || g.royale ? 1 : 0.35 + 0.95 * clamp((g.maxLen - 5) / 45, 0, 1)); // começam calmos e esquentam conforme você cresce
  if (s.boss) { // o chefão persegue quem joga e, de tempos em tempos, dá uma investida
    const P = g.snakes[0];
    if (P.alive && (P.x - s.x) ** 2 + (P.y - s.y) ** 2 < 900) { s.prey = P.id; s.huntUntil = g.time + 500; }
    if (s.dashGap && g.time > (s.nextDash || (s.nextDash = g.time + 4000))) { s.dashUntil = g.time + 1500; s.nextDash = g.time + rnd(s.dashGap[0], s.dashGap[1]); ffx('dash', { g, s }); }
  }
  if (g.fug && !s.boss) { // Fugitivo: todas caçam quem joga; começam um pouco mais lentas e vão esquentando
    const P = g.snakes[0]; s.vmul = lerp(g.fug.v0, g.fug.v1, clamp(g.time / g.limit, 0, 1));
    if (P.alive && g.time > 4000 && !(P.ghost > 0 || g.fx.ghost > 0)) { s.prey = P.id; s.huntUntil = g.time + 400; } else s.huntUntil = 0;
  }
  let fd = 0;
  let prey = s.prey !== undefined && g.time < (s.huntUntil || 0) ? g.snakes.find(o => o.id === s.prey && o.alive && !(o.ghost > 0)) : null;
  if (!prey && s.len > 9 && g.time > 7000 && Math.random() < 0.012 * mean) { // nos primeiros segundos ninguém caça; e robô só caça gente, não outro robô
    let pd = 170;
    for (const o of g.snakes) { if (o === s || !o.alive || o.ghost > 0 || o.boss || (o.bot && !o.net) || (g.teams && o.team === s.team)) continue; const d2 = (o.x - s.x) ** 2 + (o.y - s.y) ** 2; if (d2 > 9 && d2 < pd) { pd = d2; prey = o; } }
    if (prey) { s.prey = prey.id; s.huntUntil = g.time + rnd(1800, 3200); }
  }
  let hunting = false;
  if (prey) {
    const dist = Math.hypot(prey.x - s.x, prey.y - s.y), lead = 1.8 + dist * 0.45;
    tx = clamp(prey.x + Math.cos(prey.ang) * lead, g.z[0] + 2, g.z[2] - 2); ty = clamp(prey.y + Math.sin(prey.ang) * lead, g.z[1] + 2, g.z[3] - 2);
    if (g.fug) { const k = clamp((dist - 3) / 8, 0, 1) * (s.flank || 0); tx = clamp(tx - Math.sin(prey.ang) * k, g.z[0] + 2, g.z[2] - 2); ty = clamp(ty + Math.cos(prey.ang) * k, g.z[1] + 2, g.z[3] - 2); fd = dist; }
    hunting = true;
    if (dist > 16 && !g.fug) s.huntUntil = 0;
  }
  s.alvo = [tx, ty]; const want = Math.atan2(ty - s.y, tx - s.x), perto = food && tx === food.x && ty === food.y && !g.wrap ? Math.min(tx - g.z[0], ty - g.z[1], g.z[2] - tx, g.z[3] - ty) < 3.2 ? 2 : (g.rocks && g.rocks.length) || (g.walls && g.walls.length) ? (rockAt(g, tx, ty, 1.7) ? 1 : 0) : 0 : 0;
  const tg = perto ? [tx, ty, (0.7 + (fThick(s) - 1) * 0.37) ** 2, perto === 2] : null; // comida encostada na parede ou na pedra pede um caminho próprio
  // cada robô imagina o caminho em várias direções durante quase um segundo, já contando quanto consegue virar, e fica com
  // um que não bate; entre os seguros, prefere o que leva para a comida e deixa mais folga e mais espaço livre
  if (AIG.t !== g.time || AIG.g !== g) aiBuild(g);
  const si = g.snakes.indexOf(s), bit = 1 << (si & 31);
  const blind = Math.random() < [0.03, 0.01, 0.004][g.speed] * bk.blind; // distração: por um instante só olha bem pertinho
  const H = blind ? 0.36 : (s.boost ? 1 : 0.85) * (bk.look || 1);
  aiHeads(g, s, si);
  let best = s.ang, bs = -1e9, bo = 0, bT = 0, bC = 0, bW = 9;
  for (const off of AI_OFF) {
    const a = fang(s.ang + off);
    aiSim(g, s, si, a, s.boost, H, tg);
    let sc;
    if (AIS.t < H) sc = -100 + AIS.t * 40 + Math.max(AIS.c, -1); // todos batem: fica com o que demora mais para bater
    else {
      sc = -Math.abs(fang(a - want)) - Math.abs(off) * 0.05 - (off && s.side && Math.sign(off) !== s.side ? 0.5 : 0);
      if (!blind) { sc += Math.min(AIS.c, 0.8) * 1.6; const sp = aiSpace(g, AIS.x, AIS.y, bit, 36); if (sp < 36) sc -= (36 - sp) * 0.14; }
    }
    if (sc > bs) { bs = sc; best = a; bo = off; bT = AIS.t; bC = AIS.c; bW = AIS.w; }
  }
  s.tgt = best; s.side = Math.abs(bo) > 0.3 ? Math.sign(bo) : 0;
  s.urgent = bT < H || bC < 0.25 || (tg && bW < 0.5); // no aperto pensa de novo já no próximo quadro
  let clear = bT >= H && bC > 0.35 && bW > 0.35;
  if (!s.boost && s.len > 12 && bd < 30 && Math.random() < 0.06 && clear) s.boostUntil = g.time + 700;
  if (rush && !prey && s.len > 7 && clear && Math.abs(fang(best - want)) < 0.6 && !aiCrowd(g, s, tx, ty)) s.boostUntil = g.time + 300; // corre para chegar primeiro nos restos, se lá não tiver bolo de cobras
  if (hunting && !g.fug && s.len > 11 && clear && Math.abs(fang(best - want)) < 0.5) s.boostUntil = g.time + 260; // acelera para fechar a passagem
  if (s.boss && g.time < (s.dashUntil || 0) && clear) s.boostUntil = g.time + 200;
  if (g.fug && !s.boss) s.boostUntil = fd > 15 && clear ? g.time + 300 : 0; // caçadora só usa turbo para alcançar de longe: de perto dá para fugir no turbo
  if (g.fit && !s.boss) s.boostUntil = 0; // mapa de uma tela: sem turbo, para dar tempo de virar
  if (clear && !s.boost && g.time < (s.boostUntil || 0)) { aiSim(g, s, si, best, true, 1); if (AIS.t < 1 || AIS.c < 0.3) clear = false; } // antes de acelerar, confere o caminho na velocidade do turbo
  if (!clear) s.boostUntil = 0; // perigo à frente: solta o turbo para conseguir virar
  s.boost = g.time < (s.boostUntil || 0);
}
function fPortals(g) {
  const P = g.ports; if (!P || P.length < 2 || g.net === 'client') return;
  for (const s of g.snakes) {
    if (!s.alive || g.time < (s.tpT || 0)) continue;
    for (let i = 0; i < P.length; i++) {
      const a = P[i], dx = s.x - a[0], dy = s.y - a[1]; if (dx * dx + dy * dy > 0.9) continue;
      const b = P[i ^ 1]; ffx('tp', { g, s, a, b }); a[3] = b[3] = g.time;
      const q = [], hx = s.pts[0], hy = s.pts[1], hd = Math.hypot(a[0] - hx, a[1] - hy), cs = Math.cos(s.ang), sn = Math.sin(s.ang);
      for (let t = hd; t > 0.05; t -= FSEG) q.push(hx + (a[0] - hx) * t / hd, hy + (a[1] - hy) * t / hd);
      s.old = { pts: q.concat(s.pts, s.old ? s.old.pts : []) }; // o corpo que ficou para trás entra pelo meio do portal; se ainda havia resto de outra travessia, ele continua valendo
      s.x = b[0] + cs * 0.9; s.y = b[1] + sn * 0.9; s.pts = []; for (let t = 0.8; t > -0.05; t -= FSEG) s.pts.push(b[0] + cs * t, b[1] + sn * t); s.tpT = g.time + 1200; s.ghost = Math.max(s.ghost || 0, 500); fSync(s);
      if (!s.bot) { g.cam.x = s.x; g.cam.y = s.y; g.tpAt = g.time; }
      break;
    }
  }
}
// Fugitivo: usa um poder guardado. Disparo atravessa tudo, Gelo para as caçadoras, Bomba derruba as que estão perto
function fUse(g, k) {
  const s = g && g.snakes[0]; if (!g || !g.fug || g.state !== 'play' || !s.alive || !(g.inv[k] > 0)) return false;
  g.inv[k]--; ffx('power', { g, f: { x: s.x, y: s.y, t: k }, s });
  if (k === 'dash') { g.fx.dash = POWER_MS.dash; g.fx.ghost = Math.max(g.fx.ghost, POWER_MS.dash); }
  else if (k === 'freeze') g.fx.freeze = Math.max(g.fx.freeze, 2600);
  else { ffx('bomb', { g, s }); for (const o of g.snakes.slice()) if (o.bot && o.alive && !o.boss && (o.x - s.x) ** 2 + (o.y - s.y) ** 2 < 49) { o.killer = s.id; o.dies = 'cobra'; fKill(g, o); } }
  return true;
}
// Fugitivo: aguentou até o fim! As caçadoras estouram e a próxima fase fica aberta
function fEscape(g) {
  S.stats.fug = Math.max(num(S.stats.fug), g.fug.n); save(); // já fica guardado, mesmo que a pessoa feche o jogo na hora
  ffx('escape', { g, pts: addScore(g, 100 * (1 + Math.min(g.fug.n, 16))) });
  for (const o of g.snakes) if (o.bot && o.alive) { ffx('burst', { g, s: o }); o.alive = false; o.respawn = 1e15; }
  endGame(g, 'fuga');
}
// sem bordas: quem sai por um lado volta pelo outro, e o resto do corpo vai saindo aos poucos
function fWrap(g) {
  if (!g.wrap) return;
  for (const s of g.snakes) {
    if (!s.alive) continue;
    let nx = s.x, ny = s.y;
    if (nx < 0) nx += FW; else if (nx > FW) nx -= FW;
    if (ny < 0) ny += FH; else if (ny > FH) ny -= FH;
    if (nx === s.x && ny === s.y) continue;
    const ax = s.pts[0] + nx - s.x, ay = s.pts[1] + ny - s.y; // o último ponto do corpo, visto do outro lado
    s.old = { pts: s.old ? s.pts.concat(s.old.pts) : s.pts.slice() };
    s.x = nx; s.y = ny; s.pts = [ax, ay]; fSync(s);
  }
}
function fCollide(g) {
  const sn = g.snakes;
  if (g.zen) return; // Zen: nada derruba a cobra
  for (const s of sn) {
    if (!s.alive) continue;
    s.dies = null;
    const gh = s.ghost > 0 || (!s.bot && g.fx.ghost > 0);
    if (gh) continue;
    if (!g.wrap && (s.x < g.z[0] + 0.4 || s.y < g.z[1] + 0.4 || s.x > g.z[2] - 0.4 || s.y > g.z[3] - 0.4)) { s.dies = g.royale ? 'zona' : 'parede'; s.killer = -1; continue; }
    if (rockAt(g, s.x, s.y, 0.28)) { s.dies = wallAt(g, s.x, s.y, 0.28) ? 'muro' : 'pedra'; s.killer = -1; continue; }
    for (const o of sn) {
      if (o === s || !o.alive || o.ghost > 0 || (!o.bot && g.fx.ghost > 0)) continue;
      if (g.teams && s.team && s.team === o.team) continue;
      const rr = o.boss ? (0.68 * (o.thick || 1.5)) ** 2 : (0.37 * fThick(o) + 0.34) ** 2; // meia largura do corpo mais a da cabeça: só bate quando encosta de verdade
      if (o.old) { const q = o.old.pts; for (let i = 0; i < q.length; i += 2) { const dx = q[i] - s.x, dy = q[i + 1] - s.y; if (dx * dx + dy * dy < rr) { s.dies = 'cobra'; s.killer = o.id; break; } } if (s.dies) break; }
      if (s.x < o.bb[0] - 1 || s.x > o.bb[1] + 1 || s.y < o.bb[2] - 1 || s.y > o.bb[3] + 1) continue;
      if ((o.x - s.x) ** 2 + (o.y - s.y) ** 2 < 0.6) { if (s.len <= o.len + 0.01) { s.dies = 'cobra'; s.killer = o.id; break; } continue; }
      const p = o.pts;
      for (let i = 0; i < p.length; i += 2) { const dx = p[i] - s.x, dy = p[i + 1] - s.y; if (dx * dx + dy * dy < rr) { s.dies = 'cobra'; s.killer = o.id; break; } }
      if (s.dies) break;
    }
  }
  const me = sn[0];
  if (me.alive && me.dies && !me.bot && g.fx.shield > 0) { me.dies = null; g.fx.shield = 0; me.ghost = 1600; ffx('shield', { g, s: me }); } // escudo: aguenta a batida
  for (const s of sn) if (s.alive && s.dies) fKill(g, s);
}
function fKill(g, s) {
  s.alive = false; s.deadT = g.time;
  const col = skinById(s.skin).body[0], p = s.old ? s.pts.concat(s.old.pts) : s.pts; s.old = null;
  // restos: um rastro de comida brilhante que vale mais e some devagar
  for (let i = 0; i + 1 < p.length; i += (s.boss ? 4 : 6)) if (g.foods.length < 460) // passo par: a lista guarda x e y alternados
    fAddFood(g, 'pellet', { x: p[i] + rnd(-0.3, 0.3), y: p[i + 1] + rnd(-0.3, 0.3), ttl: rnd(16000, 22000), col, rest: true });
  ffx('burst', { g, s });
  if (s.bot) {
    s.respawn = g.royale || s.boss ? 1e15 : g.time + 3200;
    if (g.net && g.royale) s.outT = g.time;
    const mine = s.killer === 0 && g.snakes[0].alive, nk = g.net ? g.snakes.find(o => o.id === s.killer && o !== s) : null;
    if (nk) { nk.sc = (nk.sc || 0) + 100; nk.k = (nk.k || 0) + 1; }
    if (mine) { g.kills++; if (s.boss) g.bossKills = (g.bossKills || 0) + 1; ffx('kill', { g, s, pts: addScore(g, s.boss ? 1000 : 100) }); }
    else if (s.boss) ffx('bossgone', { g, s });
    if (s.boss) { g.snakes.splice(g.snakes.indexOf(s), 1); g.nextBoss = g.time + rnd(45000, 60000); }
    if (g.royale && !g.net && g.snakes[0].alive && !g.snakes.some(o => o.bot && o.alive)) { g.place = 1; addScore(g, 1500); endGame(g, 'vitoria'); }
  } else if (g.net) { // online: quem morre volta em 3 segundos
    s.respawn = g.royale ? 1e15 : g.time + 3000; s.outT = g.time; g.combo = 1; releaseInputs(); Hap.buzz(80);
    const k = g.snakes.find(o => o.id === s.killer);
    if (k && k !== s) { k.sc = (k.sc || 0) + 100; k.k = (k.k || 0) + 1; }
    toast((k && k !== s ? 'Você bateu ' + (k.net ? 'em ' : 'na ') + k.name + '. ' : s.dies === 'zona' ? 'A zona te pegou. ' : 'Você bateu. ') + (g.royale ? 'Agora é torcer até o fim da partida.' : 'Voltando em 3 segundos...'), 'clock');
  } else if (g.duel) { // Duelo: quem bate perde; os dois no mesmo instante, empate
    g.losers.push(s.id); s.why = s.dies; g.hit = { x: s.x, y: s.y }; endGame(g, 'duelo');
  } else {
    g.place = 1 + g.snakes.filter(o => o.bot && o.alive).length;
    const k = g.snakes.find(o => o.id === s.killer);
    g.killerName = k && k !== s ? k.name : '';
    g.hit = { x: s.x, y: s.y };
    endGame(g, s.dies);
  }
}
function fConsume(g, s, f) {
  const t = f.t;
  if (t === 'chest') { // baú: quem chega primeiro cresce 6 e leva 300 pontos
    s.len += 6 * fGrow(s); s.pulse = 1; g.nextChest = g.time + rnd(5000, 8000);
    if (g.net) s.sc = (s.sc || 0) + 300;
    if (!s.bot) { g.chests++; g.maxLen = Math.max(g.maxLen, Math.round(s.len)); ffx('chest', { g, s, pts: addScore(g, 300) }); } else ffx('chestlost', { g, s });
    return;
  }
  if (t === 'clock') { if (!s.bot) { g.limit += 5000; g.powers++; ffx('power', { g, f, s }); } return; }
  if (s.net && (t === 'magnet' || t === 'double')) { s[t === 'magnet' ? 'magT' : 'dblT'] = g.time + POWER_MS[t]; return; } // online: o poder vale para o amigo que pegou
  if (g.fug && !s.bot && g.inv[t] !== undefined) { g.inv[t] = Math.min(2, g.inv[t] + 1); g.powers++; ffx('power', { g, f, s }); return; } // Fugitivo: o poder fica guardado no botão
  s.giro = 0;
  if (isFood(t)) {
    s.len += (t === 'pellet' ? (f.small ? 0.25 : f.rest ? 0.5 : 0.35) : 1) * fGrow(s);
    s.pulse = 1; engole(s, f);
    if (g.net) s.sc = (s.sc || 0) + (t === 'gem' ? 50 : t === 'pellet' ? (f.small ? 2 : f.rest ? 12 : 5) : 10) * ((s.bot ? s.dblT > g.time : g.fx.double > 0) ? 2 : 1);
    if (s.bot) { const cap = g.fit || g.fug ? 16 : s.boss ? 1e9 : s.cap || 60; if (s.len > cap) s.len = cap; ffx('boteat', { g, f, s }); return; } // robô não cresce sem parar: cada um tem o seu tamanho máximo (de 28 a 64; 16 em mapa de uma tela)
    g.combo = g.time - g.lastEat <= comboWindow(g) ? Math.min(5, g.combo + 1) : 1;
    g.lastEat = g.time; g.maxCombo = Math.max(g.maxCombo, g.combo);
    const pts = addScore(g, t === 'gem' ? 50 : t === 'pellet' ? (f.small ? 2 : f.rest ? 12 : 5) : 10);
    if (t === 'fruit') { g.fruits++; if (!g.foods.some(x => x.t === 'gem') && Math.random() < 0.12) fAddFood(g, 'gem', { ttl: 7000, near: true }); }
    else if (t === 'gem') g.gems++; else g.pellets++;
    g.maxLen = Math.max(g.maxLen, Math.round(s.len));
    ffx('eat', { g, f, s, pts, combo: g.combo });
  } else if (!s.bot && t === 'bomb') { // bomba: as cobras menores por perto viram comida
    g.powers++; ffx('power', { g, f, s }); ffx('bomb', { g, s });
    for (const o of g.snakes.slice()) if (o.bot && o.alive && !o.boss && o.len < s.len && (o.x - s.x) ** 2 + (o.y - s.y) ** 2 < 100) { o.killer = s.id; o.dies = 'cobra'; fKill(g, o); }
  } else if (!s.bot) {
    g.powers++; g.fx[t] = POWER_MS[t]; if (t === 'dash') g.fx.ghost = Math.max(g.fx.ghost, POWER_MS.dash);
    ffx('power', { g, f, s });
  }
}
function fEat(g) {
  for (const s of g.snakes) {
    if (!s.alive) continue;
    const wide = (fThick(s) - 1) * 0.37; // boca maior para cobra mais gorda
    for (let i = g.foods.length - 1; i >= 0; i--) {
      const f = g.foods[i], dx = f.x - s.x, dy = f.y - s.y, r = (f.t === 'pellet' ? 0.75 : 0.85) + wide;
      if (dx * dx + dy * dy > r * r) continue;
      g.foods.splice(i, 1);
      fConsume(g, s, f);
    }
  }
}
// zona que fecha: depois de 10 s, encolhe até sobrar um quadrado pequeno no meio
function fZone(g) {
  const zt = g.time - (g.zt0 || 0), k = clamp((zt - 10000) / (g.net ? 110000 : 150000), 0, 1), cx = FW / 2, cy = FH / 2, hw = lerp(FW / 2, 8, k), hh = lerp(FH / 2, 8, k);
  g.z[0] = cx - hw; g.z[1] = cy - hh; g.z[2] = cx + hw; g.z[3] = cy + hh;
  for (let i = g.foods.length - 1; i >= 0; i--) { const f = g.foods[i]; if (f.x < g.z[0] + 0.5 || f.x > g.z[2] - 0.5 || f.y < g.z[1] + 0.5 || f.y > g.z[3] - 0.5) g.foods.splice(i, 1); }
  if (!g.zoneWarn && zt > 10000) { g.zoneWarn = true; ffx('zone', { g }); }
}
// chefão: uma cobra gigante que entra de tempos em tempos e vale 1.000 pontos
function fBoss(g) {
  const p = g.snakes[0];
  if (!p.alive || g.snakes.some(o => o.boss)) { g.nextBoss = g.time + 5000; return; }
  const kind = pick(BOSSES), b = fSnake(1 + Math.max(...g.snakes.map(o => o.id)), true, kind.name, 'chefao'); b.boss = true; b.agg = 1; b.thick = kind.k; b.vmul = kind.v; b.dashGap = kind.dash;
  for (let k = 0; k < 40; k++) {
    const x = rnd(8, FW - 8), y = rnd(8, FH - 8), d = (p.x - x) ** 2 + (p.y - y) ** 2;
    if (d < 260 || d > 1400 || !fClear(g, x, y, 5, b)) continue;
    fPlace(b, x, y, Math.atan2(p.y - y, p.x - x), kind.len); b.ghost = 1200;
    g.snakes.push(b); g.nextBoss = 1e15; ffx('boss', { g, s: b });
    return;
  }
  g.nextBoss = g.time + 3000;
}
/* replay: os últimos segundos antes da batida, tocados de novo mais devagar */
function replayStart(g) {
  if (g.net || g.fit || g.duel || REDUCED || S.set.eco || !g.rec || g.rec.length < 8 || ['tempo', 'fim', 'vitoria', 'fuga'].includes(g.cause)) return false;
  const me = fSnake(g.snakes[0].id, false, 'Você', g.snakes[0].skin); me.alive = false; me.pts = [];
  const R = { free: true, mode: g.mode, speed: g.speed, royale: g.royale, net: null, rep: true, time: g.rec[0].t, state: 'play', cols: FW, rows: FH,
    z: g.z.slice(), rocks: g.rocks, walls: g.walls, lakes: g.lakes, ports: (g.ports || []).map(k => k.slice(0, 3)), fx: { slow: 0, magnet: 0, ghost: 0, double: 0, shield: 0, freeze: 0 }, snakes: [me], foods: [], cam: { x: g.cam.x, y: g.cam.y }, uid: 1e6, maxLen: 0, rec: [], recT: 0 };
  g.replay = { g: R, i: 0, end: g.rec[g.rec.length - 1].t + 900 }; g.state = 'replay';
  netApply(g.rec[0].m, R); g.replay.i = 1; R.cam.x = R.snakes[0].x; R.cam.y = R.snakes[0].y;
  return true;
}
function replayStep(g, dt) {
  const rp = g.replay, R = rp.g, sec = dt * 0.55 / 1000;
  R.time += dt * 0.55;
  while (rp.i < g.rec.length && g.rec[rp.i].t <= R.time) netApply(g.rec[rp.i++].m, R);
  const kk = Math.exp(-dt / 110);
  for (const s of R.snakes) if (s.alive && s.pts.length >= 2) { fMove(R, s, sec); if (s.ox || s.oy) { s.ox *= kk; s.oy *= kk; } }
  const p = R.snakes[0], k = Math.min(1, dt * 0.007), tx = p.alive || !R.hitAt ? p.x : R.hitAt[0], ty = p.alive || !R.hitAt ? p.y : R.hitAt[1];
  R.cam.x += (tx - R.cam.x) * k; R.cam.y += (ty - R.cam.y) * k;
  if (R.time >= rp.end) replayEnd(g);
}
function replayEnd(g) { if (!g || g.state !== 'replay') return; g.replay = null; g.state = 'over'; finishGame(g); }
function fUpkeep(g, sec) {
  for (let i = g.foods.length - 1; i >= 0; i--) { const f = g.foods[i]; if (f.ttl && g.time - f.born > f.ttl) g.foods.splice(i, 1); }
  let fr = 0, pw = 0;
  for (const f of g.foods) { if (f.t === 'fruit') fr++; else if (!isFood(f.t) && f.t !== 'clock' && f.t !== 'chest') pw++; }
  if (g.limit) { const b = g.timeLeft; g.timeLeft = Math.max(0, g.limit - g.time); if (g.fug && b > 10000 && g.timeLeft <= 10000) ffx('quase', { g }); if (g.timeLeft > 0 && g.timeLeft < 5500 && Math.ceil(g.timeLeft / 1000) !== Math.ceil(b / 1000)) Snd.tick(); } // últimos 5 segundos: tique-taque
  if (g.fug) {
    g.fugT += sec * 1000; if (g.fugT >= 1000) { g.fugT -= 1000; if (g.snakes[0].alive) addScore(g, 10); } // cada segundo vivo vale pontos
    if (g.time >= g.nextHunter && g.snakes.length < 11 && g.limit - g.time > 8000) { // de tempos em tempos entra mais uma caçadora (menos na reta final)
      g.nextHunter = g.time + g.fug.gap * 1000;
      const used = new Set(g.snakes.map(o => o.skin)), sk = pick(SKINS.filter(k => !used.has(k.id) && !k.square && !k.lock && !k.custom)) || SKINS[0], nm = pick(FREE_NAMES.filter(n => !g.snakes.some(o => o.name === n))) || 'Caçadora';
      const b = fSnake(1 + Math.max(...g.snakes.map(o => o.id)), true, nm, sk.id); b.flank = rnd(-3.5, 3.5); b.agg = 1; g.snakes.push(b); fRespawn(g, b, true);
      ffx('hunter', { g });
    }
  }
  if (g.time >= g.nextClock && !g.foods.some(f => f.t === 'clock')) { const f = fAddFood(g, 'clock', { ttl: 9000, near: true }); ffx('spawn', { g, f }); g.nextClock = g.time + rnd(7000, 11000); }
  const area = (g.z[2] - g.z[0]) * (g.z[3] - g.z[1]) / (FW * FH);
  for (const want = Math.max(6, Math.round((g.fruitN || modeById(g.mode).fruits) * area)); fr < want; fr++) fAddFood(g, 'fruit');
  if (g.royale) fZone(g);
  if (g.time >= g.nextChest && !g.foods.some(f => f.t === 'chest')) { const f = fAddFood(g, 'chest', {}); g.nextChest = 1e15; ffx('chestnew', { g, f }); }
  if (g.limit && g.time >= g.limit && g.snakes[0].alive) { if (g.fug) fEscape(g); else endGame(g, 'tempo'); }
  if (g.time >= g.nextBoss) fBoss(g);
  if (!pw && !g.nopow && g.time >= g.nextPower) { const f = fAddFood(g, pick(g.fug ? ['dash', 'freeze', 'bomb'] : g.net ? ['magnet', 'double'] : g.snakes.length > 1 ? ['magnet', 'ghost', 'double', 'slow', 'shield', 'freeze', 'dash', 'bomb'] : ['magnet', 'ghost', 'double', 'dash']), { ttl: 10000, near: true }); ffx('spawn', { g, f }); g.nextPower = g.time + rnd(12000, 19000); }
  for (const p of g.snakes) if (p.alive && (p.bot ? p.net && p.magT > g.time : g.fx.magnet > 0)) for (const f of g.foods) {
    if (!isFood(f.t)) continue;
    const dx = p.x - f.x, dy = p.y - f.y, d = Math.hypot(dx, dy);
    if (d < 5.5 && d > 0.01) { const v = Math.min(d, 9 * sec); f.x += dx / d * v; f.y += dy / d * v; }
  }
}
function updateFree(g, dt) {
  if (g.net === 'client') { if (g.state === 'play') netClientUpdate(g, dt); return; }
  if (g.net === 'host' && g.state === 'play') netHostTick(g, dt);
  if (g.state === 'play') {
    g.time += dt;
    for (const k in g.fx) if (g.fx[k] > 0) g.fx[k] = Math.max(0, g.fx[k] - dt);
    if (g.combo > 1 && g.time - g.lastEat > comboWindow(g)) g.combo = 1;
    const sec = Math.min(dt, 40) / 1000;
    g.ai += dt;
    const think = g.ai >= 80;
    if (think) g.ai = 0;
    for (const s of g.snakes) {
      if (!s.alive) { if ((s.bot || g.net) && g.time >= s.respawn) { fRespawn(g, s, false); if (!s.bot) { g.cam.x = s.x; g.cam.y = s.y; } } continue; }
      if (s.ghost > 0) s.ghost = Math.max(0, s.ghost - dt);
      if (s.bot && !s.net && g.fx.freeze > 0) continue; // gelo: os robôs ficam parados
      if (s.bot && !s.net && (think || s.urgent)) fThink(g, s);
      fMove(g, s, sec);
    }
    fPortals(g); fWrap(g); fCollide(g);
    if (!g.net) { g.recT += dt; if (g.recT >= 100 || g.state !== 'play') { g.recT = 0; g.rec.push({ t: g.time, m: netSnap(g, g.snakes[0]) }); if (g.rec.length > 34) g.rec.shift(); } } // últimos segundos, para o replay
    if (g.state === 'play') { fEat(g); fUpkeep(g, sec); }
  } else if (g.state === 'dying') {
    g.time += dt;
    if (g.time - g.deathT > 1300) {
      if (replayStart(g)) return;
      g.state = 'over'; finishGame(g);
    }
  } else if (g.state === 'replay') {
    replayStep(g, dt);
  } else if (g.state === 'countdown') {
    g.cd -= dt;
    if (g.cd <= 0) { g.cd = 0; g.state = 'play'; }
  }
  let p = g.snakes[0]; const k = Math.min(1, dt * 0.007);
  if (g.net === 'host' && NET.srv) { // servidor: a câmera acompanha quem está na frente, trocando com calma
    let w = g.snakes.find(s => s.id === g.watch && s.alive);
    if (!w || g.time > (g.watchT || 0)) { w = g.snakes.filter(s => s.alive && s.net).sort((a, b) => b.len - a.len)[0] || g.snakes.filter(s => s.alive).sort((a, b) => b.len - a.len)[0]; if (w) { g.watch = w.id; g.watchT = g.time + 8000; } }
    if (w) p = w;
  }
  if (g.fit) { g.cam.x = FW / 2; g.cam.y = FH / 2; } // o mapa cabe inteiro na tela: a câmera fica parada
  else { g.cam.x += (p.x - g.cam.x) * k; g.cam.y += (p.y - g.cam.y) * k; }
}
function animFree(g, dt) {
  const moving = g.state === 'play';
  for (const s of g.snakes) {
    if (!s.alive) continue;
    if (s.pulse) s.pulse = Math.max(0, s.pulse - dt * 0.005);
    s.blinkT -= dt; if (s.blinkOn > 0) s.blinkOn -= dt;
    if (s.blinkT <= 0) { s.blinkOn = 130; s.blinkT = rnd(2200, 5200); }
    if (s.tongue > 0) s.tongue -= dt;
    s.tongueT -= dt; if (s.tongueT <= 0) { s.tongue = 280; s.tongueT = rnd(1800, 4400); }
    const danger = moving && !(s.ghost > 0 || (!s.bot && g.fx.ghost > 0)) && fDanger(g, s, s.ang) > 0.4;
    s.scare = lerp(s.scare || 0, danger ? 1 : 0, Math.min(1, dt * 0.016));
    let best = null, bd = 1e9;
    for (const f of g.foods) { if (f.t === 'pellet') continue; const dd = (f.x - s.x) ** 2 + (f.y - s.y) ** 2; if (dd < bd) { bd = dd; best = f; } }
    let lx = 0, ly = 0;
    if (best) { const vx = best.x - s.x, vy = best.y - s.y, m = Math.hypot(vx, vy) || 1, ca = Math.cos(-s.ang), sa = Math.sin(-s.ang); lx = (vx * ca - vy * sa) / m; ly = (vx * sa + vy * ca) / m; }
    s.lookX = lerp(s.lookX || 0, lx, Math.min(1, dt * 0.01)); s.lookY = lerp(s.lookY || 0, ly, Math.min(1, dt * 0.01));
    if (s.lumps && s.lumps.length && moving) {
      const sp = dt / 1000 * fSpeed(g, s) * 1.6;
      for (const lp of s.lumps) lp.a += sp;
      s.lumps = s.lumps.filter(lp => lp.a < s.len + 0.5);
    }
  }
}

/* ---------- efeitos do modo Livre (coordenadas em pixels a partir da origem do mapa) ---------- */
const POPS = { g: null, p: null, v: 0, t: 0, c: 1 };
function ffx(name, d) {
  const g = d.g, cell = L.cell;
  if (g !== G) return;
  if (name === 'eat') {
    const x = d.f.x * cell, y = d.f.y * cell, col = foodColor(d.f);
    const n0 = PS.length; burst(x, y, col, d.f.small ? 4 : 14, 0.22); ring(x, y, col, cell * 0.3, cell * 1.1); for (let i = n0; i < PS.length; i++) PS[i].low = true;
    // comendo vários seguidos (os restos de uma cobra): um número só, que vai somando, em vez de uma pilha de "+120"
    const sum = POPS.g === g && g.time - POPS.t < 420 && POPS.p && POPS.p.life > 0 && PS.includes(POPS.p);
    const eu = g.snakes[0], q = POPS.p;
    if (sum) { POPS.v += d.pts; q.txt = '+' + fmt(POPS.v); q.size = Math.min(cell * 1.15, q.size + 0.5); q.life = q.max * 0.84; q.sb = Math.max(q.sb, -cell * 0.3); }
    else { POPS.p = popSeg(eu, 0, '+' + fmt(d.pts), d.combo > 1 ? '#ffd34d' : '#ffffff', cell * 0.74 + Math.min(8, d.combo) * 1.2); POPS.v = d.pts; }
    if (POPS.g !== g || d.combo < POPS.c) POPS.c = 1;
    POPS.g = g; POPS.t = g.time;
    if (d.combo > POPS.c && !d.f.small) { POPS.c = d.combo; popSeg(eu, 1.15, 'COMBO ×' + d.combo, '#ff7a88', cell * 0.6); bump('hcombo'); } // só avisa quando o combo sobe
    if (d.f.t === 'gem') Snd.gem(); else if (d.f.t === 'pellet') Snd.pellet(); else Snd.eat(d.combo);
    if (!d.f.small) Hap.buzz(d.f.t === 'gem' ? 25 : 10);
    if (!g.fug) bump('hscore'); onPlayerEat(g);
  } else if (name === 'boteat') {
    burst(d.f.x * cell, d.f.y * cell, foodColor(d.f), 4, 0.14);
  } else if (name === 'power') {
    const x = d.f.x * cell, y = d.f.y * cell, info = ITEM_INFO[d.f.t];
    burst(x, y, info.col, 22, 0.3); ring(x, y, info.col, cell * 0.3, cell * 1.6);
    popSeg(g.snakes[0], 0, info.name + '!', '#ffffff', cell * 0.7);
    Snd.power(); Hap.buzz(30); onPlayerPower(g);
  } else if (name === 'hunter') {
    toast('Mais uma caçadora entrou no mapa!', 'clock'); Snd.level && Snd.level();
  } else if (name === 'quase') {
    toast('Faltam 10 segundos. Aguente!', 'clock'); Snd.level && Snd.level();
  } else if (name === 'escape') {
    const s = g.snakes[0], x = s.x * cell, y = s.y * cell;
    for (let i = 0; i < 4; i++) ring(x, y, CONF[i], cell * 0.4, cell * (3 + i * 2.2)); burst(x, y, CONF, 60, 0.55, 1.5);
    popText(x, y - cell * 1.7, 'Você escapou!', '#ffd34d', Math.max(26, cell * 1.15), 1700); popText(x, y + cell * 1.6, '+' + fmt(d.pts), '#ffffff', cell * 0.8, 1500); flash(0.5); Hap.buzz(60);
  } else if (name === 'bomb') {
    const x = d.s.x * cell, y = d.s.y * cell;
    ring(x, y, '#ff7a3c', cell * 0.5, cell * 10); ring(x, y, '#fff', cell * 0.3, cell * 6); burst(x, y, '#ffb14d', 30, 0.5); SH.t = 1; SH.a = 7; Hap.buzz(60);
  } else if (name === 'spawn') {
    const x = d.f.x * cell, y = d.f.y * cell, info = ITEM_INFO[d.f.t];
    ring(x, y, info.col, cell * 0.2, cell * 1.3);
    popText(x, y - cell * 0.85, info.name, '#ffffff', Math.max(13, cell * 0.52), 1400);
    Snd.spawn();
  } else if (name === 'burst') {
    const col = skinById(d.s.skin).body[0], p = d.s.pts;
    for (let i = 0; i < p.length; i += 8) { burst(p[i] * cell, p[i + 1] * cell, col, 3, 0.18); if (i % 24 === 0) ring(p[i] * cell, p[i + 1] * cell, '#fff', cell * 0.2, cell * 0.8); }
  } else if (name === 'tp') {
    const pc = g.ports.indexOf(d.a) < 2 ? '#c38bff' : '#ffb14d';
    burst(d.a[0] * cell, d.a[1] * cell, pc, 10, 0.22); burst(d.b[0] * cell, d.b[1] * cell, pc, 14, 0.3); ring(d.b[0] * cell, d.b[1] * cell, '#fff', cell * 0.3, cell * 2.4);
    if (!d.s.bot) { Snd.portal(); Hap.buzz(20); }
  } else if (name === 'chest') {
    ring(d.s.x * cell, d.s.y * cell, '#ffd34d', cell * 0.4, cell * 2.6); burst(d.s.x * cell, d.s.y * cell, '#ffd34d', 18, 0.3); popText(d.s.x * cell, d.s.y * cell - cell, 'Baú! +' + fmt(d.pts), '#ffd34d', cell * 0.8, 1300); Snd.power(); Hap.buzz(40);
  } else if (name === 'chestlost') {
    toast(d.s.name + ' pegou o baú!', 'clock');
  } else if (name === 'chestnew') {
    toast('Um baú apareceu! Siga a seta dourada.', 'crown'); Snd.spawn();
  } else if (name === 'dash') {
    ring(d.s.x * cell, d.s.y * cell, '#ff3b4f', cell * 0.4, cell * 2.6); popText(d.s.x * cell, d.s.y * cell - cell * 1.4, 'Investida!', '#ff8a8a', cell * 0.6);
  } else if (name === 'shield') {
    ring(d.s.x * cell, d.s.y * cell, '#ffc93c', cell * 0.4, cell * 2.4); popText(d.s.x * cell, d.s.y * cell - cell, 'Escudo salvou!', '#ffc93c', cell * 0.7, 1200); Snd.power(); Hap.buzz(40);
  } else if (name === 'boss') {
    toast(d.s.name + ' entrou no mapa! Vale 1.000 pontos.', 'crown'); Snd.level(); Hap.buzz(60);
  } else if (name === 'bossgone') {
    toast('O Chefão caiu! Corra para os restos.', 'crown');
  } else if (name === 'zone') {
    toast('A zona começou a fechar!', 'clock'); Snd.level();
  } else if (name === 'kill') {
    popText(d.s.x * cell, d.s.y * cell - cell, (d.s.boss ? d.s.name + ' derrotado! +' : 'Derrotou ' + d.s.name + '! +') + fmt(d.pts), '#ffd34d', cell * (d.s.boss ? 0.95 : 0.7), d.s.boss ? 1800 : 950);
    Snd.kill(); Hap.buzz(40); shake(cell * 0.25); if (!g.fug) bump('hscore'); onPlayerPower(g);
  }
}

/* ---------- desenho do modo Livre ---------- */
function layoutFree() {
  const a = gameArea();
  L.bx = a.x; L.by = a.y; L.bw = a.w; L.bh = a.h; L.pad = 0;
  L.top = $('#hud').offsetHeight + 6; // ranking e minimapa ficam abaixo do placar
  L.cell = Math.round(clamp(Math.min(a.w, a.h) / 15, 18, W > 1000 && H > 600 ? 44 : 30) * DPR) / DPR;
  if (G && G.fit) { const c = Math.floor(Math.min(a.w / FW, a.h / FH) * DPR) / DPR; L.cell = c; L.bw = FW * c; L.bh = FH * c; L.bx = a.x + (a.w - L.bw) / 2; L.by = a.y + (a.h - L.bh) / 2; L.top = 8; G.cam.x = FW / 2; G.cam.y = FH / 2; }
}
function freePattern(cell) {
  const th = themeById(S.theme), key = th.id + cell + DPR + S.set.grid;
  if (FT.key === key && FT.pat) return FT.pat;
  const n = 8, cv0 = document.createElement('canvas');
  cv0.width = cv0.height = Math.round(n * cell * DPR);
  const c = cv0.getContext('2d');
  c.setTransform(cv0.width / (n * cell), 0, 0, cv0.width / (n * cell), 0, 0);
  drawBoardTo(c, 0, 0, cell, { cols: n, rows: n, obst: [], wrap: false }, th, false);
  const pat = ctx.createPattern(cv0, 'repeat');
  try { pat.setTransform(new DOMMatrix().scale(n * cell / cv0.width)); } catch (e) { }
  FT = { key, pat };
  return pat;
}
const BL = { cell: 0, bx: 0, by: 0 };
function buildFreePath(s) {
  const P = PATH, pts = s.pts, need = pts.length / 2 + 3;
  if (P.x.length < need) { P.x = new Float32Array(need * 2); P.y = new Float32Array(need * 2); P.a = new Float32Array(need * 2); }
  let n = 0, acc = 0, px = s.x, py = s.y, cut = false, kept = true;
  P.x[0] = s.x - 0.5; P.y[0] = s.y - 0.5; P.a[0] = 0; n = 1;
  for (let i = 0, j = 0; i < pts.length; i += 2, j++) {
    const x = pts[i], y = pts[i + 1], d = Math.hypot(x - px, y - py);
    if (acc + d >= s.len) { const k = d > 0 ? (s.len - acc) / d : 0; P.x[n] = px + (x - px) * k - 0.5; P.y[n] = py + (y - py) * k - 0.5; P.a[n] = s.len; n++; cut = true; break; }
    acc += d; px = x; py = y; kept = j % 2 === 1;
    if (kept) { P.x[n] = x - 0.5; P.y[n] = y - 0.5; P.a[n] = acc; n++; }
  }
  if (!cut && !kept) { P.x[n] = px - 0.5; P.y[n] = py - 0.5; P.a[n] = acc; n++; }
  if (s.ox || s.oy) for (let i = 0; i < n; i++) { P.x[i] += s.ox; P.y[i] += s.oy; } // online: correção de posição entrando aos poucos
  P.n = n;
  return P;
}
// cobra gorda: o mesmo caminho, medido em casas maiores
function thicken(P, k) { if (k > 1.02) for (let i = 0; i < P.n; i++) { P.x[i] = (P.x[i] + 0.5) / k - 0.5; P.y[i] = (P.y[i] + 0.5) / k - 0.5; P.a[i] /= k; } else BL.cell /= k; return P; }
// sem bordas: a ponta cortada passa um pouco da borda (o que sobra fica fora da tela), para o corte não aparecer
function reach(P, first) { const i = first ? 0 : P.n - 1, j = first ? 1 : P.n - 2; if (j < 0 || P.n < 2) return; const dx = P.x[i] - P.x[j], dy = P.y[i] - P.y[j], m = Math.hypot(dx, dy); if (m < 1e-4) return; P.x[i] += dx / m * 0.8; P.y[i] += dy / m * 0.8; P.a[i] += first ? -0.8 : 0.8; }
// o resto do corpo ainda entrando no portal ou saindo pela borda: mesma skin, continuando a medida do corpo da frente
function drawRest(c, g, s, k, T, opt) {
  const q = s.old.pts, P = PATH, C0 = BL.cell; let acc = 0, px = s.x, py = s.y;
  for (let i = 0; i < s.pts.length; i += 2) { acc += Math.hypot(s.pts[i] - px, s.pts[i + 1] - py); px = s.pts[i]; py = s.pts[i + 1]; }
  if (P.x.length < q.length / 2 + 3) { const m = q.length + 6; P.x = new Float32Array(m); P.y = new Float32Array(m); P.a = new Float32Array(m); }
  for (let i = 0; i + 1 < q.length && acc < s.len;) {
    let n = 0, fim = false; px = q[i]; py = q[i + 1];
    for (; i + 1 < q.length; i += 2) {
      let x = q[i], y = q[i + 1]; const d = Math.hypot(x - px, y - py); if (d > 1.5) break; // salto: começa outro pedaço
      if (acc + d >= s.len) { const f = d > 0 ? (s.len - acc) / d : 0; x = px + (x - px) * f; y = py + (y - py) * f; acc = s.len; fim = true; } else acc += d;
      P.x[n] = x - 0.5; P.y[n] = y - 0.5; P.a[n] = acc; n++; px = x; py = y; if (fim) break;
    }
    P.n = n; if (n < 2) { if (fim) break; continue; }
    const last = fim || i + 1 >= q.length; BL.cell = C0; thicken(P, k); if (g.wrap) { reach(P, true); if (!last) reach(P, false); }
    drawSnakeAt(c, g, s, skinById(s.skin), P, BL, 0, 0, T, { from: Math.max(P.a[0], 0.001), len: opt.len, full: opt.full, k: opt.k, cut: !last }, false);
    if (fim) break;
  }
  BL.cell = C0;
}
function renderFree(g, T, dt) {
  const th = themeById(S.theme), cell = L.cell;
  buildSprites(cell);
  let sx = 0, sy = 0;
  if (SH.t > 0) { sx = (Math.random() - 0.5) * 2 * SH.a * SH.t; sy = (Math.random() - 0.5) * 2 * SH.a * SH.t; SH.t = Math.max(0, SH.t - dt / 380); }
  const intro = g.intro !== undefined && g.intro < 1 ? 1 - Math.pow(1 - g.intro, 3) : 1;
  ctx.save(); ctx.translate(sx, sy); ctx.globalAlpha = intro;
  const pd = Math.round(cell * 0.3 + 5), rad = Math.min(cell * 0.55, 14);
  ctx.fillStyle = 'rgba(0,0,0,.3)'; roundRect(ctx, L.bx - pd, L.by - pd + 5, L.bw + 2 * pd, L.bh + 2 * pd, rad + pd * 0.7); ctx.fill();
  ctx.fillStyle = th.edge; roundRect(ctx, L.bx - pd, L.by - pd, L.bw + 2 * pd, L.bh + 2 * pd, rad + pd * 0.7); ctx.fill();
  ctx.save(); roundRect(ctx, L.bx, L.by, L.bw, L.bh, rad); ctx.clip();
  ctx.fillStyle = th.fora || shade(th.edge, -0.45); ctx.fillRect(L.bx, L.by, L.bw, L.bh);
  const ox = L.bx + L.bw / 2 - g.cam.x * cell, oy = L.by + L.bh / 2 - g.cam.y * cell;
  L.ox = ox; L.oy = oy;
  const x0 = Math.max(L.bx, ox), y0 = Math.max(L.by, oy), x1 = Math.min(L.bx + L.bw, ox + FW * cell), y1 = Math.min(L.by + L.bh, oy + FH * cell);
  if (x1 > x0 && y1 > y0) { ctx.save(); ctx.translate(ox, oy); ctx.fillStyle = freePattern(cell); ctx.fillRect(x0 - ox, y0 - oy, x1 - x0, y1 - y0); ctx.restore(); }
  if (!g.wrap && (ox > L.bx || oy > L.by || ox + FW * cell < L.bx + L.bw || oy + FH * cell < L.by + L.bh)) { // cerca em volta do mapa
    const e = cell * 0.8; ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = e; ctx.strokeRect(ox - e / 2, oy - e / 2 + cell * 0.25, FW * cell + e, FH * cell + e);
    ctx.strokeStyle = th.edge; ctx.strokeRect(ox - e / 2, oy - e / 2, FW * cell + e, FH * cell + e); ctx.strokeStyle = 'rgba(255,255,255,.22)'; ctx.lineWidth = cell * 0.16; ctx.strokeRect(ox - e * 0.72, oy - e * 0.72, FW * cell + e * 1.44, FH * cell + e * 1.44);
  }
  const zx = ox + g.z[0] * cell, zy = oy + g.z[1] * cell, zw = (g.z[2] - g.z[0]) * cell, zh = (g.z[3] - g.z[1]) * cell;
  if (g.wrap) { ctx.setLineDash([8, 7]); ctx.strokeStyle = th.dark ? 'rgba(150,220,255,.55)' : 'rgba(255,255,255,.8)'; ctx.lineWidth = 2.5; ctx.strokeRect(L.bx + 2, L.by + 2, L.bw - 4, L.bh - 4); ctx.setLineDash([]); } // sem bordas: contorno tracejado
  if (g.royale) { // fora da zona fica vermelho
    ctx.save(); ctx.beginPath(); ctx.rect(L.bx, L.by, L.bw, L.bh); ctx.rect(zx, zy, zw, zh); ctx.clip('evenodd');
    ctx.fillStyle = `rgba(200,30,50,${0.42 + 0.06 * Math.sin(T / 260)})`; ctx.fillRect(L.bx, L.by, L.bw, L.bh);
    if (S.set.cb) { ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 3; ctx.beginPath(); for (let d = -L.bh; d < L.bw; d += 22) { ctx.moveTo(L.bx + d, L.by); ctx.lineTo(L.bx + d + L.bh, L.by + L.bh); } ctx.stroke(); }
    ctx.restore();
  }
  ctx.strokeStyle = `rgba(255,70,90,${0.45 + 0.2 * Math.sin(T / 300)})`; ctx.lineWidth = Math.max(3, cell * 0.14);
  ctx.strokeRect(zx, zy, zw, zh);
  const lay = { bx: ox, by: oy, cell }, vx0 = (L.bx - ox) / cell - 1, vx1 = (L.bx + L.bw - ox) / cell + 1, vy0 = (L.by - oy) / cell - 1, vy1 = (L.by + L.bh - oy) / cell + 1;
  if (g.lakes) for (const k of g.lakes) { // lagos: água que deixa a cobra devagar
    if (k[0] + k[2] < vx0 || k[0] - k[2] > vx1 || k[1] + k[2] < vy0 || k[1] - k[2] > vy1) continue;
    lago(k, cell, ox + k[0] * cell, oy + k[1] * cell, T);
  }
  if (g.ports) g.ports.forEach((k, i) => { // base do portal: brilho no chão e o fundo escuro
    if (k[0] + 3 < vx0 || k[0] - 3 > vx1 || k[1] + 3 < vy0 || k[1] - 3 > vy1) return;
    const rx = ox + k[0] * cell, ry = oy + k[1] * cell, col = i < 2 ? '195,139,255' : '255,177,77', used = clamp(1 - (g.time - (k[3] || -9999)) / 600, 0, 1), R = cell * (1.15 + 0.25 * used);
    const gr = ctx.createRadialGradient(rx, ry, R * 0.5, rx, ry, R * 2.1); gr.addColorStop(0, `rgba(${col},${0.5 + 0.3 * used})`); gr.addColorStop(1, `rgba(${col},0)`);
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(rx, ry, R * 2.1, 0, 6.283); ctx.fill();
    ctx.fillStyle = '#140a28'; ctx.beginPath(); ctx.arc(rx, ry, R, 0, 6.283); ctx.fill();
  });
  if (g.walls) for (const k of g.walls) {
    const rx = ox + k[0] * cell, ry = oy + k[1] * cell;
    if (rx + k[2] * cell < L.bx - 9 || rx > L.bx + L.bw + 9 || ry + k[3] * cell < L.by - 9 || ry > L.by + L.bh + 9) continue;
    muro(k, cell, rx, ry);
  }
  if (g.rocks) for (const k of g.rocks) {
    if (k[0] + k[2] < vx0 || k[0] - k[2] > vx1 || k[1] + k[2] < vy0 || k[1] - k[2] > vy1) continue;
    pedra(k, cell, ox + k[0] * cell, oy + k[1] * cell);
  }
  const vis = g.foods.filter(f => f.x > vx0 && f.x < vx1 && f.y > vy0 && f.y < vy1);
  const all = g.foods; g.foods = vis; drawFoods(ctx, g, lay, T); g.foods = all; drawGoles(ctx, lay, T);
  ctx.save(); ctx.translate(ox, oy); drawParts(ctx, true); ctx.restore(); ctx.globalAlpha = intro; // respingos da comida por baixo da cobra, sem cobrir o rosto
  for (const s of g.snakes) s.hx = undefined;
  for (let i = g.snakes.length - 1; i >= 0; i--) {
    const s = g.snakes[i], opt = {};
    if (s.bb[1] < vx0 - 1 || s.bb[0] > vx1 + 1 || s.bb[3] < vy0 - 1 || s.bb[2] > vy1 + 1) continue;
    if (!s.alive) {
      if (s.bot || g.time - g.deathT > 260) continue;
      opt.dead = true; opt.white = 1 - (g.time - g.deathT) / 260;
    }
    const k = fThick(s), tudo = g.wrap || !!s.old, mg = cell * (k + 1); BL.cell = lay.cell * k; BL.bx = lay.bx; BL.by = lay.by;
    opt.len = Math.max(1, s.body.length - 1) / k; opt.full = s.len / k; opt.k = k > 1.02 ? k : 1;
    comAlfa(intro * snakeAlpha(g, s, T), tudo ? 0 : ox + s.bb[0] * cell - mg, tudo ? 0 : oy + s.bb[2] * cell - mg, tudo ? W : ox + s.bb[1] * cell + mg, tudo ? H : oy + s.bb[3] * cell + mg, c => {
      if (s.alive && s.old && s.old.pts.length >= 4) { drawRest(c, g, s, k, T, opt); opt.cut = true; } // o corpo continua do outro lado: a parte da frente não afina
      const P = thicken(buildFreePath(s), k), sk = skinById(s.skin); if (opt.cut && g.wrap) reach(P, false);
      if (P.n > 1) drawSnakeAt(c, g, s, sk, P, BL, 0, 0, T, opt, true);
      if (g.wrap && s.alive && !sk.square) { // cabeça passando pela borda: aparece dos dois lados
        const mx = s.x < 1 ? FW : s.x > FW - 1 ? -FW : 0, my = s.y < 1 ? FH : s.y > FH - 1 ? -FH : 0;
        for (const [ax, ay] of [mx && [mx, 0], my && [0, my], mx && my && [mx, my]].filter(Boolean)) drawHead(c, s, sk, ox + (s.x + ax) * cell, oy + (s.y + ay) * cell, BL.cell, T, false);
      }
    });
  }
  ctx.globalAlpha = intro;
  if (g.ports) g.ports.forEach((k, i) => { // redemoinho por cima: a cobra parece entrar e sair de dentro dele
    if (k[0] + 3 < vx0 || k[0] - 3 > vx1 || k[1] + 3 < vy0 || k[1] - 3 > vy1) return;
    const rx = ox + k[0] * cell, ry = oy + k[1] * cell, col = i < 2 ? '#c38bff' : '#ffb14d', used = clamp(1 - (g.time - (k[3] || -9999)) / 600, 0, 1), R = cell * (1.15 + 0.25 * used), sp = T / (340 - 180 * used);
    ctx.fillStyle = 'rgba(20,10,40,.5)'; ctx.beginPath(); ctx.arc(rx, ry, R * 0.62, 0, 6.283); ctx.fill();
    ctx.strokeStyle = col; ctx.lineCap = 'round';
    for (let q = 0; q < 3; q++) { const a0 = sp + q * 2.094; ctx.lineWidth = Math.max(2.5, cell * (0.17 - q * 0.03)); ctx.beginPath(); ctx.arc(rx, ry, R * (1 - q * 0.27), a0, a0 + 1.7); ctx.stroke(); }
    ctx.fillStyle = '#fff';
    for (let q = 0; q < 5; q++) { const f = ((T / 900 + q / 5) % 1), a = sp * 1.4 + q * 1.257 + f * 4, rr = R * 1.5 * (1 - f); ctx.globalAlpha = intro * (0.25 + 0.6 * f); ctx.beginPath(); ctx.arc(rx + Math.cos(a) * rr, ry + Math.sin(a) * rr, cell * 0.07 * (1.4 - f), 0, 6.283); ctx.fill(); }
    ctx.globalAlpha = intro;
    if (used > 0) { ctx.strokeStyle = '#fff'; ctx.globalAlpha = intro * used; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(rx, ry, R * (1 + (1 - used) * 1.3), 0, 6.283); ctx.stroke(); ctx.globalAlpha = intro; }
  });
  if (g.tpAt && g.time - g.tpAt < 320) { const k = 1 - (g.time - g.tpAt) / 320; ctx.fillStyle = `rgba(190,150,255,${0.38 * k})`; ctx.fillRect(L.bx, L.by, L.bw, L.bh); } // clarão rápido na sua viagem
  drawArenaInfo(g);
  if (g.hit && (g.state === 'dying' || g.state === 'over')) {
    const x = ox + g.hit.x * cell, y = oy + g.hit.y * cell, k = (T % 900) / 900, q = cell * 0.2;
    ctx.strokeStyle = `rgba(255,60,80,${1 - k})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, cell * (0.35 + k * 0.7), 0, 6.283); ctx.stroke();
    ctx.strokeStyle = '#ff3b4f'; ctx.lineWidth = Math.max(3, cell * 0.13); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x - q, y - q); ctx.lineTo(x + q, y + q); ctx.moveTo(x + q, y - q); ctx.lineTo(x - q, y + q); ctx.stroke();
  }
  ctx.save(); ctx.translate(ox, oy); drawParts(ctx, false); ctx.restore();
  if (g.fx.slow > 0) { ctx.fillStyle = 'rgba(70,150,255,.08)'; ctx.fillRect(L.bx, L.by, L.bw, L.bh); }
  if (g.fx.freeze > 0) { ctx.fillStyle = 'rgba(160,225,255,.16)'; ctx.fillRect(L.bx, L.by, L.bw, L.bh); }
  if (S.set.cb && g.snakes[0].alive && g.snakes[0].hx) { const p = g.snakes[0]; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.arc(p.hx, p.hy, L.cell * 0.66, 0, 6.283); ctx.stroke(); ctx.setLineDash([]); }
  if (g.fx.shield > 0 && g.snakes[0].alive && g.snakes[0].hx) { const p = g.snakes[0]; ctx.strokeStyle = `rgba(255,201,60,${0.65 + 0.25 * Math.sin(T / 160)})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(p.hx, p.hy, L.cell * 0.8, 0, 6.283); ctx.stroke(); }
  if (g.net) { // reações: o emoji aparece em cima da cabeça
    ctx.font = Math.round(cell * 1.15) + 'px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const s of g.snakes) if (s.alive && s.emo && g.time < (s.emoT || 0)) ctx.fillText(EMO[s.emo - 1] || '', ox + s.x * cell, oy + (s.y - 1.9) * cell);
  }
  const ch = g.foods.find(f => f.t === 'chest'), me = g.snakes[0];
  if (ch && me.alive && (ch.x < vx0 + 1 || ch.x > vx1 - 1 || ch.y < vy0 + 1 || ch.y > vy1 - 1)) { // baú fora da tela: seta dourada apontando para ele
    const a = Math.atan2(ch.y - me.y, ch.x - me.x), cx = L.bx + L.bw / 2, cy = L.by + L.bh / 2, rad = Math.min(L.bw, L.bh) * 0.34, ax = cx + Math.cos(a) * rad, ay = cy + Math.sin(a) * rad, sz = 13 + 2 * Math.sin(T / 180);
    ctx.save(); ctx.translate(ax, ay); ctx.rotate(a); ctx.fillStyle = '#ffd34d'; ctx.strokeStyle = '#6b4a00'; ctx.lineWidth = 2.5; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(sz, 0); ctx.lineTo(-sz * 0.7, -sz * 0.75); ctx.lineTo(-sz * 0.3, 0); ctx.lineTo(-sz * 0.7, sz * 0.75); ctx.closePath(); ctx.stroke(); ctx.fill(); ctx.restore();
  }
  if (me.alive && g.state === 'play' && !g.zen) {
    const hx = ox + me.x * cell, hy = oy + me.y * cell;
    if ((me.scare || 0) > 0.45 && !(me.ghost > 0 || g.fx.ghost > 0)) { // quase batendo: anel vermelho pulsando na cabeça
      ctx.strokeStyle = `rgba(255,70,80,${0.35 + 0.45 * Math.abs(Math.sin(T / 90))})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(hx, hy, cell * (0.85 + 0.12 * Math.sin(T / 90)), 0, 6.283); ctx.stroke();
    }
    if (!g.fit) for (const o of g.snakes) { // cobra fora da tela vindo na sua direção: seta vermelha na borda
      if (o === me || !o.alive || o.ghost > 0 || (g.teams && o.team === me.team)) continue;
      const dx = me.x - o.x, dy = me.y - o.y, d = Math.hypot(dx, dy);
      if (d > 17 || d < 2 || (o.x > vx0 + 0.5 && o.x < vx1 - 0.5 && o.y > vy0 + 0.5 && o.y < vy1 - 0.5)) continue;
      if ((Math.cos(o.ang) * dx + Math.sin(o.ang) * dy) / d < 0.8) continue;
      const a = Math.atan2(-dy, -dx), cx = L.bx + L.bw / 2, cy = L.by + L.bh / 2, kx = (L.bw / 2 - 26) / Math.abs(Math.cos(a) || 1e-6), ky = (L.bh / 2 - 26) / Math.abs(Math.sin(a) || 1e-6), kk = Math.min(kx, ky), sz = 11 + 2 * Math.sin(T / 110);
      ctx.save(); ctx.translate(cx + Math.cos(a) * kk, cy + Math.sin(a) * kk); ctx.rotate(a); ctx.globalAlpha = intro * clamp((17 - d) / 6, 0.35, 1);
      ctx.fillStyle = o.boss ? '#ff2d55' : '#ff4d5e'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(sz, 0); ctx.lineTo(-sz * 0.7, -sz * 0.75); ctx.lineTo(-sz * 0.3, 0); ctx.lineTo(-sz * 0.7, sz * 0.75); ctx.closePath(); ctx.stroke(); ctx.fill(); ctx.restore();
    }
    if (g.wrap) { // sem bordas: mostra onde a cobra vai sair do outro lado
      const col = skinById(me.skin).body[0], ca = Math.cos(me.ang), sa = Math.sin(me.ang);
      const mark = (wx, wy, k) => { ctx.globalAlpha = intro * clamp(k, 0, 1) * 0.85; ctx.fillStyle = col; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(ox + wx * cell, oy + wy * cell, cell * (0.35 + 0.25 * k), 0, 6.283); ctx.fill(); ctx.stroke(); ctx.globalAlpha = intro; };
      if (me.x < 3.5 && ca < -0.2) mark(FW, me.y, 1 - me.x / 3.5); else if (me.x > FW - 3.5 && ca > 0.2) mark(0, me.y, 1 - (FW - me.x) / 3.5);
      if (me.y < 3.5 && sa < -0.2) mark(me.x, FH, 1 - me.y / 3.5); else if (me.y > FH - 3.5 && sa > 0.2) mark(me.x, 0, 1 - (FH - me.y) / 3.5);
    }
  }
  if (!g.fit && !hintSmall(g)) { if (!(g.state === 'ready' && LAND && (H < 440 || (H < 640 && stickOn() && SK.cx > W / 2)))) drawMinimap(g); drawLiveRank(g); } // deitado em tela baixa, o cartão de começo ocupa o canto do mapinha
  ctx.restore();
  ctx.restore();
}
// ranking ao vivo: as 5 maiores cobras; se você estiver fora, aparece na última linha com a sua posição
function drawLiveRank(g) {
  const bySc = !!(g.net && g.mt && (g.mt[0] === 1 || g.mt[0] === 3)), vl = s => bySc ? s.sc || 0 : Math.round(s.len), rows = g.snakes.filter(s => s.alive).sort((a, b) => vl(b) - vl(a) || (a.rk || 0) - (b.rk || 0)), me = rows.findIndex(s => !s.bot); // empatadas não ficam trocando de lugar
  rows.forEach((s, i) => { s.rk = i; });
  if (!rows.length) return;
  let show = rows.slice(0, 5).map((s, i) => [i + 1, s]);
  if (me >= 5) show[4] = [me + 1, rows[me]];
  const c = ctx, rh = 19, w = 150, x0 = L.bx + Math.max(10, SA.l + 4) + (g.fug && g.pwl && LAND && H < 560 ? 72 : 0), y0 = L.by + (L.top || 8), x = 0, y = 0, h = 24 + show.length * rh + 5;
  c.save(); c.translate(x0, y0); c.scale(UZ, UZ);
  c.fillStyle = 'rgba(9,40,25,.68)'; roundRect(c, x, y, w, h, 12); c.fill();
  c.textBaseline = 'middle'; c.textAlign = 'left';
  c.font = '600 11px Fredoka, ui-rounded, system-ui, sans-serif'; c.fillStyle = 'rgba(255,255,255,.7)';
  c.fillText(g.mode === 'tesouro' ? 'Tesouro · ' + mmss(Math.max(0, Math.ceil((g.limit - g.time) / 1000))) + ' · baús ' + g.chests : g.net && g.mt ? (g.mt[0] === 3 ? mmss(g.mt[1]) + ' · Verde ' + fmt(g.mt[2] || 0) + ' × ' + fmt(g.mt[3] || 0) : g.mt[0] === 2 ? 'Zona · restam ' + rows.length : 'Partida · ' + mmss(g.mt[1]) + ' · pontos') : g.net ? 'Sala ' + NET.code + ' · ' + rows.length + ' cobras' : g.royale ? 'Restam ' + rows.length + ' cobras' : g.fug ? 'Fase ' + g.fug.n + ' · ' + (rows.length - 1) + (rows.length === 2 ? ' caçadora' : ' caçadoras') : 'Ranking · ' + rows.length + ' cobras', x + 9, y + 13);
  show.forEach(([pos, s], i) => {
    s.ry = s.ryT && g.time - s.ryT < 400 && s.ry !== undefined ? s.ry + (i - s.ry) * 0.34 : i; s.ryT = g.time || 1; // trocou de lugar: a linha desliza
    const yy = y + 24 + s.ry * rh + rh / 2, mine = !s.bot; c.globalAlpha = i - s.ry > 0.12 ? 0.3 : 1; // quem desce fica apagado até chegar, para os nomes não se misturarem
    if (mine) { c.fillStyle = 'rgba(255,211,77,.2)'; roundRect(c, x + 4, yy - rh / 2 + 1, w - 8, rh - 2, 6); c.fill(); }
    c.font = '600 13px Fredoka, ui-rounded, system-ui, sans-serif';
    c.fillStyle = mine ? '#ffd34d' : 'rgba(255,255,255,.75)'; c.textAlign = 'right'; c.fillText(pos + 'º', x + 27, yy + 1);
    c.fillStyle = skinById(s.skin).body[0]; c.beginPath(); c.arc(x + 37, yy, 4.5, 0, 6.283); c.fill();
    c.fillStyle = mine ? '#ffd34d' : '#fff'; c.textAlign = 'left'; c.fillText(s.name, x + 46, yy + 1);
    c.textAlign = 'right'; c.fillText(bySc ? fmt(s.sc || 0) : String(Math.round(s.len)), x + w - 9, yy + 1);
  });
  c.globalAlpha = 1;
  if (g.net === 'client' && NET.ping) { c.font = '600 11px Fredoka, ui-rounded, system-ui, sans-serif'; c.textAlign = 'left'; c.fillStyle = NET.ping > 200 ? '#ff9a9a' : NET.ping > 110 ? '#ffe08a' : 'rgba(255,255,255,.75)'; c.fillText('atraso ' + Math.round(NET.ping) + ' ms', x + 9, y + h + 10); }
  c.restore();
}
function drawMinimap(g) {
  const wide = FW > FH, k = UZ * Math.min((wide ? 110 : 64) / FW, (wide ? 64 : 100) / FH), m = FW * k, mh = FH * k, x = L.bx + L.bw - m - Math.max(10, SA.r + 4) - (g.fug && !g.pwl && LAND && H < 560 ? 72 : 0), y = L.by + (L.top || 8), cell = L.cell; // Fugitivo deitado: os botões de poder ficam no canto, então o mapa chega para o lado
  ctx.fillStyle = 'rgba(9,40,25,.62)'; roundRect(ctx, x, y, m, mh, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1;
  const vw = L.bw / cell * k, vh = L.bh / cell * k;
  ctx.strokeRect(x + clamp(g.cam.x * k - vw / 2, 0, m), y + clamp(g.cam.y * k - vh / 2, 0, mh), Math.min(vw, m), Math.min(vh, mh));
  if (g.lakes) { ctx.fillStyle = 'rgba(90,185,240,.6)'; for (const q of g.lakes) { ctx.beginPath(); ctx.arc(x + q[0] * k, y + q[1] * k, Math.max(1.5, q[2] * k), 0, 6.283); ctx.fill(); } }
  if (g.ports) for (let i = 0; i + 1 < g.ports.length; i += 2) { ctx.strokeStyle = i < 2 ? 'rgba(195,139,255,.45)' : 'rgba(255,177,77,.45)'; ctx.lineWidth = 1; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(x + g.ports[i][0] * k, y + g.ports[i][1] * k); ctx.lineTo(x + g.ports[i + 1][0] * k, y + g.ports[i + 1][1] * k); ctx.stroke(); ctx.setLineDash([]); }
  if (g.ports) g.ports.forEach((q, i) => { ctx.fillStyle = i < 2 ? '#c38bff' : '#ffb14d'; ctx.beginPath(); ctx.arc(x + q[0] * k, y + q[1] * k, 2.4, 0, 6.283); ctx.fill(); });
  if (g.walls) { ctx.fillStyle = 'rgba(200,205,215,.6)'; for (const q of g.walls) ctx.fillRect(x + q[0] * k, y + q[1] * k, Math.max(1.5, q[2] * k), Math.max(1.5, q[3] * k)); }
  if (g.rocks) { ctx.fillStyle = 'rgba(200,205,215,.55)'; for (const q of g.rocks) { ctx.beginPath(); ctx.arc(x + q[0] * k, y + q[1] * k, Math.max(1.2, q[2] * k), 0, 6.283); ctx.fill(); } }
  for (const f of g.foods) if (f.t === 'chest') { ctx.fillStyle = '#ffd34d'; ctx.fillRect(x + f.x * k - 3, y + f.y * k - 3, 6, 6); }
  if (g.royale) { ctx.strokeStyle = 'rgba(255,80,100,.9)'; ctx.lineWidth = 1.5; ctx.strokeRect(x + g.z[0] * k, y + g.z[1] * k, (g.z[2] - g.z[0]) * k, (g.z[3] - g.z[1]) * k); }
  for (const s of g.snakes) {
    if (!s.alive) continue;
    ctx.fillStyle = s.bot ? skinById(s.skin).body[0] : '#ffd34d';
    ctx.beginPath(); ctx.arc(x + s.x * k, y + s.y * k, s.boss ? 4.4 : s.bot ? 2.4 : 3.6, 0, 6.283); ctx.fill();
    if (!s.bot) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.stroke(); }
  }
}

/* ---------- online com amigos ----------
   Uma pessoa cria a sala e o jogo dela comanda a partida; os amigos entram com o código.
   A ligação é direta entre os aparelhos (WebRTC, pela biblioteca PeerJS). */
const NET = { role: null, peer: null, peer2: null, code: '', conns: new Map(), conn: null, myId: 0, lib: null, sendT: 0, lastSnap: 0, busy: false, lost: false, rid: Math.random().toString(36).slice(2, 10), host: '', succ: '', tries: 0, roomT: 0, back: false, seq: 0, lastQ: 0, ping: 0, path: '', down: 0, pid: '', pgT: 0, stT: 0, pw: '', ban: new Set(), bad: new Map(), gente: [], op: 0, ficha: new Map(), saiu: new Map() };
const NET_MAX = 8, NET_PRE = 'snakeon-sala-';
const EMO = ['😂', '😡', '👏', '😱'];
const r2 = v => Math.round(v * 100) / 100;
function netLib() {
  if (window.Peer) return Promise.resolve();
  return NET.lib || (NET.lib = new Promise((res, rej) => {
    const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js';
    s.integrity = 'sha384-x0YgkOr/3UOZP2CRDxGW9e0Q+2Qjyr3uJrm4xU32Y7ZCNAo7Cc7bjhrZMi/dwczu'; s.crossOrigin = 'anonymous'; // o navegador só roda a biblioteca se ela for exatamente a versão conferida
    s.onload = () => res(); s.onerror = () => { NET.lib = null; rej(new Error('lib')); }; document.head.appendChild(s);
  }));
}
// apelidos que os outros veem: sem sinais do HTML e sem palavrão (a lista fica embaralhada para o código não ter palavrões soltos)
const NOME_RUIM = (r => [new RegExp(r('pnenyu|ohprgn|ohprgvau|cbeen|chgnev|chgvaun|cebfgvghg|zreqn|obfgn|sbqn|sbqre|sbqvq|sbqnfr|cvebpn|kbkbgn|krerpn|chaurg|obdhrg|rfghce|anmvf|uvgyre|crqbsvy|neebzonq|intnohaq|phmnb|phmvau|phmhq|ivnqvau|obvbyn|onvgbyn|genirpb|ergneqnq|fvevevp|fhvpvq|shpx|ovgpu|avttre|avttn|juber|snttbg|cbea|cravf|intvan')), new RegExp('(^|[^a-z])(' + r('ph|chgn|chgnf|chgb|ivnqb|ivnqbf|sqc|ifs|cdc|igap|gzap|xey|pey|kbgn|inqvn|frkb|frk|fuvg|phag|encr|fyhg|nany') + ')([^a-z]|$)')])(t => t.replace(/[a-z]/g, c => String.fromCharCode((c.charCodeAt(0) - 84) % 26 + 97)));
function nomeLimpo(v, vazio) {
  const n = String(v == null ? '' : v).replace(/[<>&"']/g, '').trim().slice(0, 12), T = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's', '!': 'i' };
  const a = n.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/(.)\1{2,}/g, '$1$1'), b = a.replace(/[013457@$!]/g, c => T[c]), so = b.replace(/[^a-z]/g, '');
  return n && ![a, b, so].some(t => NOME_RUIM[0].test(t)) && ![a, b].some(t => NOME_RUIM[1].test(t)) ? n : vazio || 'Jogador';
}
function netNick() { return nomeLimpo(S.nick); }
function netMsg(t, bad) { const e = $('#netmsg'); e.textContent = t || ''; e.classList.toggle('bad', !!bad); }
function netBusy(on) { NET.busy = on; for (const b of $$('#mnet .btn')) b.disabled = on && b.id !== 'netcancel'; } // sempre dá para desistir
function netOk() { return !window.claude && !!window.RTCPeerConnection; }
function openNet(inv) { // inv: veio por convite, então só mostra o que serve para entrar
  $('#mnet').classList.toggle('convite', !!inv); $('#netjoin').classList.toggle('gold', !!inv); $('#nettitle').textContent = inv ? 'Convite para jogar' : 'Online com amigos';
  $('#netpwn').textContent = inv ? 'Preencha só se quem convidou passou uma senha.' : 'Ao criar, só entra quem souber a senha. Ao entrar, digite a senha que o dono da sala passou.'; $('#mnet label[for=netcode]').textContent = inv ? 'Código da sala' : 'Entre na sala de um amigo';
  $('#netmaist').textContent = inv ? 'A sala tem senha?' : 'Senha e servidor'; $('#netmais').open = !inv && matchMedia('(hover:hover) and (pointer:fine)').matches && VH > 760; // no PC, o servidor fica à vista
  $('#netnick').value = S.nick || '';
  const ok = netOk();
  $('#netform').hidden = !ok; $('#netoff').hidden = ok;
  netMsg(''); netBusy(false); openModal('mnet'); if (inv && ok) setTimeout(() => $('#netjoin').focus({ preventScroll: true }), 90);
}
function netSaveNick() { const v = $('#netnick').value.trim().slice(0, 12); if (v && v !== S.nick.slice(0, 12)) { S.nick = v; save(); } if (v && nomeLimpo(v) === 'Jogador' && v !== 'Jogador') toast('Para os outros, seu apelido aparece como Jogador.', 'x'); }
function netClose() {
  const p = NET.peer;
  if (NET.role === 'host') netAll({ t: 'bye' });
  const p2 = NET.peer2; NET.op++;
  NET.role = null; NET.peer = null; NET.peer2 = null; NET.conn = null; NET.conns.clear(); NET.code = ''; NET.lost = false; NET.host = ''; NET.succ = ''; NET.tries = 0; NET.back = false; NET.down = 0; NET.srv = false; NET.hsrv = false; NET.gente = []; NET.ficha.clear(); NET.saiu.clear();
  setTimeout(() => { try { p && p.destroy(); } catch (e) { } try { p2 && p2.destroy(); } catch (e) { } }, 150);
}
function netFail(msg) { netClose(); netBusy(false); netMsg(msg, true); }
// o servidor de encontros (que apresenta um aparelho ao outro) cai sozinho de vez em quando e sempre que a rede troca: volta a ele com calma, e só quando há internet
function netKeep(peer) {
  let n = 0;
  peer.on('open', () => { n = 0; });
  peer.on('disconnected', () => {
    const again = () => {
      if ((NET.peer !== peer && NET.peer2 !== peer) || peer.destroyed || !peer.disconnected) return;
      if (navigator.onLine === false) { setTimeout(again, 2000); return; }
      try { peer.reconnect(); } catch (e) { }
    };
    setTimeout(again, Math.min(20000, 1000 * Math.pow(1.7, n++)));
  });
}
const NET_ERR = { 'peer-unavailable': 'Não achei essa sala. Confira o código.', network: 'Sem conexão com a internet.', 'browser-incompatible': 'Este navegador não permite jogar online.' };

/* ----- quem cria a sala ----- */
function netHost(tries, srv) { // srv: este aparelho só hospeda a sala, sem jogar
  netSaveNick(); NET.pw = netPw(); NET.ban.clear(); NET.bad.clear(); netBusy(true); const op = ++NET.op; netMsg(srv ? 'Ligando o servidor...' : 'Criando a sala...');
  netLib().then(() => {
    if (op !== NET.op) return; // desistiu enquanto carregava
    const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let code = '';
    for (let i = 0; i < 5; i++) code += A[Math.floor(Math.random() * A.length)];
    if (srv && !tries && /^[A-Z0-9]{5}$/.test(S.srvCode || '')) code = S.srvCode; // o servidor volta sempre com o mesmo código
    const peer = new Peer(NET_PRE + code); NET.peer = peer;
    setTimeout(() => { if (NET.peer === peer && NET.role !== 'host') netFail('Não consegui criar a sala. Tente de novo.'); }, 15000);
    netKeep(peer);
    peer.on('open', () => {
      if (NET.peer !== peer || NET.role === 'host') return; // só voltou ao servidor de encontros depois de uma queda: a sala continua como estava
      NET.role = 'host'; NET.code = code; NET.srv = !!srv; netBusy(false); closeModal('mnet'); startGame('online');
      if (srv) { if (!tries || !S.srvCode) { S.srvCode = code; save(); } netSrvSetup(G); toast('Servidor ligado. Código da sala: ' + code, 'check'); openRoom(); }
      else toast('Sala ' + code + ' criada. Passe o código para os amigos!', 'check');
    });
    peer.on('connection', c => netAccept(c));
    peer.on('error', e => {
      if (NET.peer !== peer) return;
      if (NET.role === 'host') { if (e && e.type === 'unavailable-id') netYield(); return; } // sala já aberta: erros de um amigo não derrubam a sala
      if (e && e.type === 'unavailable-id' && (tries || 0) < 4) { try { peer.destroy(); } catch (x) { } netHost((tries || 0) + 1, srv); return; }
      netFail(NET_ERR[e && e.type] || 'Não consegui criar a sala. Tente de novo.');
    });
  }).catch(() => { if (op === NET.op) netFail('Não consegui carregar o modo online. Confira a internet.'); });
}
// o dono dormiu (celular bloqueado, outro aplicativo) e a sala passou para um amigo, que ficou com o código: em vez de duas salas iguais, ele entra na do amigo
function netYield() {
  const now = performance.now(); if (NET.srv || [...NET.conns.values()].some(e => now - e.last < 12000)) return;
  const code = NET.code; netClose(); toMenu(); openNet(true); $('#netcode').value = code; toast('A sala seguiu com um amigo. Voltando para ela...', 'clock'); netJoin();
}
// servidor: a cobra deste aparelho fica de fora para sempre; a tela só assiste
function netSrvSetup(g) {
  if (!g) return; const p = g.snakes[0]; p.alive = false; p.respawn = 1e15; p.deadT = -1e9; p.pts = []; p.sc = 0; showHint(false);
  netAwake();
}
function netAwake() { try { navigator.wakeLock && navigator.wakeLock.request('screen').catch(() => { }); } catch (e) { } } // o navegador solta a trava quando a janela some: pede de novo na volta
async function netSkin(g, s, m, e) { // a skin que o amigo diz usar: se for paga, só aparece com a prova assinada, e cada prova vale para uma pessoa na sala
  const o = SKINS.find(k => k.id === m.skin); if (!o || o.custom) return;
  if (ehPago('sk', o)) { const r = await reciboLe(m.prova, 'mostra'); if (!r || r.item !== itemDe('sk', o) || !g.snakes.includes(s) || [...NET.conns.values()].some(x => x !== e && x.prova === r.id)) return; e.prova = r.id; }
  if (s.team) s.skin0 = o.id; else s.skin = o.id;
}
function netHumans(g) { return g.snakes.filter(s => s.net).length; }
function netPw() { return String($('#netpw').value || '').trim().slice(0, 16); }
function netAccept(c) {
  if (NET.ban.has(c.peer)) { try { c.close(); } catch (x) { } return; }
  let n = 0, t0 = performance.now();
  c.on('data', m => {
    const g = G; if (!g || g.net !== 'host' || !m || typeof m !== 'object') return;
    // enxurrada de mensagens: acima de 80 por segundo são ignoradas; acima de 400, a ligação cai e não volta
    const now = performance.now(); if (now - t0 > 1000) { t0 = now; n = 0; }
    if (++n > 80) { if (n > 400) { NET.ban.add(c.peer); netDrop(c.peer); try { c.close(); } catch (x) { } } return; }
    let e = NET.conns.get(c.peer);
    const rid = String(m.rid || '').slice(0, 12), hello = id => { try { c.send({ t: 'ok', id, fw: FW, fh: FH, speed: g.speed, code: NET.code, rocks: g.rocks || [], lakes: g.lakes || [], ports: (g.ports || []).map(k => k.slice(0, 3)) }); } catch (x) { } };
    if (e && e.c !== c) { // o amigo voltou por uma ligação nova antes de a antiga cair: fica só a nova
      if (m.t !== 'hi') return;
      if (e.rid === rid) { const o = e.c; e.c = c; e.last = now; try { o.close(); } catch (x) { } hello(e.id); return; }
      netDrop(c.peer); e = null;
    }
    if (m.t === 'hi' && !e) {
      if (NET.ban.has(rid)) { try { c.send({ t: 'kick' }); } catch (x) { } return; }
      if (NET.pw && String(m.pw || '') !== NET.pw) { // senha errada: avisa; depois de 5 tentativas, bloqueia
        const k = (NET.bad.get(c.peer) || 0) + 1; NET.bad.set(c.peer, k); if (k >= 5) NET.ban.add(c.peer);
        try { c.send({ t: 'no' }); } catch (x) { } return;
      }
      for (const [pid, o] of NET.conns) if (rid && o.rid === rid) { // voltou depois de uma queda: fica com a mesma cobra e os mesmos pontos
        NET.conns.delete(pid); const s0 = g.snakes.find(x => x.id === o.id);
        if (s0) { s0.net = c.peer; NET.conns.set(c.peer, { c, id: o.id, last: now, rid }); try { o.c.close(); } catch (x) { } hello(o.id); return; }
      }
      if (netHumans(g) >= NET_MAX - 1) { try { c.send({ t: 'full' }); } catch (x) { } return; }
      const id = 1 + Math.max(...g.snakes.map(o => o.id)), nm = nomeLimpo(m.nick, 'Amigo');
      const s = fSnake(id, true, nm, 'coral');
      s.net = c.peer; s.agg = 0; s.sc = 0; s.k = 0; s.nb = false;
      { const f = NET.saiu.get(rid) || NET.ficha.get(m.id0); if (f && f.n === nm && now - f.t < 120000) { s.sc = f.sc; s.k = f.k; NET.saiu.delete(rid); NET.ficha.delete(m.id0); } } // voltou: os pontos são os que esta sala anotou, nunca os que o amigo diz ter
      if (g.teams) { const n1 = g.snakes.filter(o => o.team === 1).length, n2 = g.snakes.filter(o => o.team === 2).length; s.team = n1 <= n2 ? 1 : 2; s.skin0 = s.skin; s.skin = TEAM_SKIN[s.team]; }
      const spare = g.snakes.findIndex(o => o.bot && !o.net && !o.boss); // um robô sai para o amigo entrar
      if (spare > 0 && g.snakes.length >= 9) g.snakes.splice(spare, 1);
      g.snakes.push(s); fRespawn(g, s, true);
      NET.conns.set(c.peer, e = { c, id, last: now, rid }); hello(id); netSkin(g, s, m, e);
      toast(nm + ' entrou na sala', 'check'); Snd.spawn && Snd.spawn();
    } else if (m.t === 'pg' && e) {
      try { c.send({ t: 'pg', n: m.n }); } catch (x) { }
      if (typeof m.p === 'number') e.ping = m.p; if (typeof m.w === 'string') e.path = m.w.slice(0, 14);
    } else if (m.t === 'mt' && e && NET.srv && !g.match && (m.k === 1 || m.k === 2 || m.k === 3)) { // no servidor, qualquer jogador começa uma partida
      netStartMatch(m.k);
    } else if (m.t === 'emo' && e) {
      const s = g.snakes.find(o => o.id === e.id); if (s && m.e >= 1 && m.e <= 4) { s.emo = m.e | 0; s.emoT = g.time + 2500; }
    } else if (m.t === 'in' && e) {
      const s = g.snakes.find(o => o.id === e.id); e.last = performance.now();
      if (s && typeof m.a === 'number' && isFinite(m.a)) { s.tgt = fang(m.a); s.nb = !!m.b; }
    }
  });
  const gone = () => { const e = NET.conns.get(c.peer); if (e && e.c === c) netDrop(c.peer); }; // só a ligação em uso conta: a antiga pode cair depois
  c.on('close', gone); c.on('error', gone);
}
function netDrop(pid) {
  const e = NET.conns.get(pid); if (!e) return;
  NET.conns.delete(pid); try { e.c.close(); } catch (x) { }
  const g = G; if (!g || g.net !== 'host') return;
  const i = g.snakes.findIndex(o => o.id === e.id);
  if (i > 0) { const s = g.snakes[i]; if (e.rid) { NET.saiu.set(e.rid, { n: s.name, sc: num(s.sc), k: num(s.k), t: performance.now() }); if (NET.saiu.size > 60) NET.saiu.delete(NET.saiu.keys().next().value); } toast(s.name + ' saiu da sala', 'clock'); if (s.alive) { s.killer = -1; fKill(g, s); } g.snakes.splice(g.snakes.indexOf(s), 1); }
}
const netThin = p => { const o = []; for (let i = 0; i + 1 < p.length; i += 4) o.push(r2(p[i]), r2(p[i + 1])); return o; }; // o corpo vai com metade dos pontos...
const netFat = p => { const o = []; for (let i = 0; i + 1 < p.length; i += 2) { o.push(p[i], p[i + 1]); if (i + 3 < p.length && (p[i] - p[i + 2]) ** 2 + (p[i + 1] - p[i + 3]) ** 2 < 1) o.push((p[i] + p[i + 2]) / 2, (p[i + 1] + p[i + 3]) / 2); } return o; }; // ...e os do meio são refeitos em quem recebe
function netSnap(g, me) {
  const sn = [], f = [];
  for (const s of g.snakes) {
    if (NET.srv && s === g.snakes[0]) continue; // o servidor não tem cobra
    const near = s.alive && (s === me || (me.x > s.bb[0] - 24 && me.x < s.bb[1] + 24 && me.y > s.bb[2] - 24 && me.y < s.bb[3] + 24));
    const row = [s.id, s === g.snakes[0] ? netNick() : s.name, s.skin, s.alive ? 1 : 0, r2(s.x), r2(s.y), r2(s.ang), r2(s.tgt), r2(s.len), s.boost ? 1 : 0, s.ghost > 0 ? 1 : 0, near ? netThin(s.pts) : 0, Math.round(s.sc || 0), s.emo && g.time < (s.emoT || 0) ? s.emo : 0, s.team || 0];
    if (near && s.old && s.old.pts.length > 4) row.push(netThin(s.old.pts)); // resto do corpo do outro lado do portal
    sn.push(row);
  }
  for (const o of g.foods) if (Math.abs(o.x - me.x) < 23 && Math.abs(o.y - me.y) < 23) f.push([o.id, o.t, r2(o.x), r2(o.y), o.v == null ? null : o.v, o.col || 0, (o.small ? 1 : 0) | (o.rest ? 2 : 0)]);
  return { t: 's', q: ++NET.seq, me: [Math.round(me.sc || 0), me.k || 0, me.net ? [Math.max(0, Math.round((me.magT || 0) - g.time)), Math.max(0, Math.round((me.dblT || 0) - g.time))] : 0], sn, f, mt: g.mt || 0, z: g.royale ? g.z.map(r2) : 0 };
}
function netHostTick(g, dt) {
  for (const s of g.snakes) if (s.net) s.boost = !!s.nb;
  netMatchTick(g);
  NET.roomT += dt;
  if (NET.roomT > 2000) { NET.roomT = 0; const first = NET.conns.keys().next().value || ''; netAll({ t: 'room', succ: first, srv: NET.srv ? 1 : 0, gente: g.snakes.filter(s => s.net || (s === g.snakes[0] && !NET.srv)).map(s => s.id) }); if ($('#mroom').classList.contains('on')) openRoom(true); } // quem herda a sala se o dono sair
  NET.sendT += dt; if (NET.sendT < (NET.conns.size > 4 ? 80 : 55)) return; NET.sendT = 0; // avisos mais frequentes com pouca gente na sala
  const now = performance.now();
  for (const [pid, e] of NET.conns) {
    if (now - e.last > 12000) { netDrop(pid); continue; }
    const me = g.snakes.find(o => o.id === e.id); if (!me) continue;
    try { e.c.send(netSnap(g, me)); } catch (x) { }
  }
}

/* ----- quem entra na sala ----- */
function netJoin() {
  const code = $('#netcode').value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
  if (code.length < 5) { netMsg('Digite o código de 5 letras da sala.', true); return; }
  netSaveNick(); NET.pw = netPw(); netBusy(true); netMsg('Entrando na sala ' + code + '...'); const op = ++NET.op;
  netLib().then(() => {
    if (op !== NET.op) return;
    const peer = new Peer(); NET.peer = peer;
    const to = setTimeout(() => { if (NET.peer === peer && NET.role !== 'client') netFail('A sala não respondeu. Confira o código e se quem criou está com o jogo aberto.'); }, 12000);
    peer.on('connection', c => { if (NET.role === 'host') netAccept(c); });
    netKeep(peer);
    peer.on('open', id => {
      if (NET.peer !== peer) return;
      if (id) NET.pid = String(id);
      if (NET.role) { if (NET.role === 'client' && !NET.conn) netLink2(peer, NET.host, 0); return; } // voltou ao servidor de encontros: agora dá para procurar a sala de novo
      NET.host = NET_PRE + code; NET.code = code;
      netLink2(peer, NET.host, to);
    });
    peer.on('error', e => { if (NET.peer !== peer) return; if (NET.role === 'client' || NET.role === 'host') return; clearTimeout(to); netFail(NET_ERR[e && e.type] || 'Não consegui entrar na sala.'); });
  }).catch(() => { if (op === NET.op) netFail('Não consegui carregar o modo online. Confira a internet.'); });
}
function netLink2(peer, hostId, to) {
      const c = peer.disconnected ? null : peer.connect(hostId, { serialization: 'json' }); if (!c) return; // sem o servidor de encontros não dá para ligar: quando ele voltar, o 'open' tenta de novo
      NET.conn = c;
      const out = msg => { clearTimeout(to); NET.tries = 9; if (G && G.net === 'client') { netLeave(); toast(msg[1], 'x'); } else netFail(msg[0]); };
      c.on('open', () => { try { c.send({ t: 'hi', nick: netNick(), skin: S.skin === 'custom' ? 'jardim' : S.skin, prova: PROVA.get(itemDe('sk', skinById(S.skin))), rid: NET.rid, pw: NET.pw, id0: G && G.net ? NET.myId : 0 }); } catch (e) { } });
      c.on('data', m => {
        if (NET.peer !== peer || NET.conn !== c || !m || typeof m !== 'object') return;
        if (m.t === 'full') out(['A sala está cheia.', 'A sala encheu enquanto você voltava.']);
        else if (m.t === 'no') { $('#netmais').open = true; out(['Senha da sala errada. Peça a senha para quem criou.', 'A senha da sala mudou.']); }
        else if (m.t === 'kick') out(['Você foi removido dessa sala.', 'Você foi removido da sala.']);
        else if (m.t === 'ok') {
          clearTimeout(to); NET.myId = m.id; NET.lastSnap = performance.now(); NET.tries = 0; NET.down = 0; NET.host = hostId; NET.lastQ = 0; NET.ping = 0; NET.path = '';
          if (NET.role === 'client' && G && G.net === 'client') { G.snakes[0].id = m.id; G.nk = undefined; netMap(G, m); if (NET.back) { NET.back = false; toast('Conexão de volta!', 'check'); } }
          else { NET.role = 'client'; netBusy(false); closeModal('mnet'); netStartClient(m); }
        }
        else if (m.t === 'room') { NET.succ = String(m.succ || ''); NET.hsrv = !!m.srv; NET.gente = Array.isArray(m.gente) ? m.gente.slice(0, 40) : []; if ($('#mroom').classList.contains('on')) openRoom(true); } // quem é pessoa e quem é robô
        else if (m.t === 'bye') { NET.tries = 9; netRecover(peer, c); }
        else if (m.t === 's' && NET.role === 'client') { if (m.q && m.q <= NET.lastQ && NET.lastQ - m.q < 2000) return; NET.lastQ = m.q || 0; netApply(m); }
        else if (m.t === 'pg') { const r = performance.now() - m.n; NET.ping = NET.ping ? NET.ping * 0.7 + r * 0.3 : r; }
        else if (m.t === 'go' && NET.role === 'client') { closeModal('mpod'); closeModal('mroom'); toast(NET_GO[m.k] || NET_GO[1], 'clock'); Snd.level(); }
        else if (m.t === 'pod' && NET.role === 'client') netPodium(m.rows, m.k, m.tm);
      });
      const gone = () => netRecover(peer, c);
      c.on('close', gone); c.on('error', gone);
}
// a ligação caiu: tenta voltar duas vezes; se o dono saiu de vez, o primeiro amigo vira o dono e os outros vão para ele
function netRecover(peer, c) {
  if (NET.peer !== peer || NET.conn !== c || NET.role !== 'client') return;
  const now = performance.now(), again = ms => { NET.lastSnap = now; setTimeout(() => { if (NET.peer === peer && NET.role === 'client' && !NET.conn) netLink2(peer, NET.host, 0); }, ms); };
  NET.conn = null; if (!NET.down) NET.down = now;
  const eu = navigator.onLine === false || !!peer.disconnected; // quem caiu fui eu, não o dono: não vale como tentativa, e a sala não passa para mim
  if (eu || NET.tries < (NET.hsrv ? 4 : 2)) { // servidor num PC costuma voltar: espera mais por ele
    if (!eu) NET.tries++;
    if (!NET.back) toast('Conexão caiu. Tentando voltar...', 'clock'); NET.back = true;
    again(eu ? 2500 : NET.tries * 1500); return;
  }
  if (NET.succ && NET.succ === NET.pid) { netTakeOver(peer); return; }
  if (NET.succ && NET.succ !== NET.host) { NET.host = NET.succ; NET.tries = 0; NET.back = true; toast('O dono saiu. Indo para a sala nova...', 'clock'); again(1800); return; }
  netLostRoom('A sala foi fechada.');
}
function netTakeOver(peer) {
  const sc = G ? G.score : 0, code = NET.code; NET.ficha.clear();
  if (G) for (const s of G.snakes) if (s !== G.snakes[0] && NET.gente.includes(s.id)) NET.ficha.set(s.id, { n: s.name, sc: num(s.sc), k: num(s.k), t: performance.now() }); // o placar que eu vinha recebendo do dono antigo
  NET.role = 'host'; NET.conns.clear(); NET.succ = ''; NET.tries = 0; NET.back = false; NET.down = 0; NET.hsrv = false;
  netGame(G ? G.speed : S.speed); if (G) { G.score = sc; G.snakes[0].sc = sc; }
  toast('O dono saiu. Agora a sala ' + code + ' é sua!', 'crown');
  let n = 0; const claim = () => { // tenta ficar com o código antigo, para novos amigos ainda conseguirem entrar
    if (NET.peer !== peer || NET.role !== 'host' || NET.peer2 || n++ > 20) return;
    try {
      const p2 = new Peer(NET_PRE + code); let fim = false; netKeep(p2);
      p2.on('open', () => { if (NET.peer === peer && NET.role === 'host') { NET.peer2 = p2; fim = true; } else p2.destroy(); });
      p2.on('connection', x => netAccept(x));
      p2.on('error', () => { if (fim) return; fim = true; try { p2.destroy(); } catch (e) { } setTimeout(claim, 6000); }); // código ainda preso no aparelho do antigo dono: tenta mais tarde. Depois de aberto, uma queda não derruba quem já entrou
    } catch (e) { }
  };
  setTimeout(claim, 4000);
}
function netGame(speed) { const sp = S.speed; S.speed = speed; startGame('online'); S.speed = sp; save(); } // a velocidade é a da sala; a escolhida no menu continua a mesma
function netMap(g, m) { // o mapa é o de quem comanda a sala
  const lado = (v, d) => { v = Math.round(num(v)); return v >= 20 && v <= 240 ? v : d; }, lista = (a, n) => (Array.isArray(a) ? a : []).filter(k => Array.isArray(k) && k.length >= n).slice(0, 60);
  FW = lado(m.fw, FW); FH = lado(m.fh, FH); g.cols = FW; g.rows = FH; g.z = [0, 0, FW, FH]; g.rocks = lista(m.rocks, 3); g.lakes = lista(m.lakes, 3); g.ports = lista(m.ports, 2).map(k => k.slice(0, 3)); g.speed = clamp(m.speed | 0, 0, 2);
}
function netStartClient(m) {
  netGame(clamp(m.speed | 0, 0, 2)); netMap(G, m);
  toast('Você entrou na sala ' + NET.code, 'check');
}
function netLostRoom(msg) { if (NET.lost) return; NET.lost = true; toast(msg, 'clock'); netLeave(); }
function netApply(m, rg) { // rg: jogo do replay, que usa o mesmo formato de quadro do online
  const g = rg || G, rep = !!rg, myId = rep ? rg.snakes[0].id : NET.myId; if (!g || (!rep && g.net !== 'client')) return;
  if (!rep) NET.lastSnap = performance.now();
  const old = new Map(g.snakes.map(s => [s.id, s])), list = [], me0 = g.snakes[0], out = [];
  for (const a of m.sn) {
    const mine = a[0] === myId;
    let s = mine ? me0 : old.get(a[0]);
    if (!s || (mine !== (s === me0))) { s = fSnake(a[0], true, rep ? a[1] : nomeLimpo(a[1]), a[2]); fPlace(s, a[4], a[5], a[6], 2); }
    const was = s.alive, l0 = s.len, hx0 = s.x, hy0 = s.y, had = s.pts.length > 4;
    s.id = a[0]; s.skin = SKINS.some(k => k.id === a[2]) ? a[2] : 'coral'; s.alive = !!a[3];
    if (!mine) { if (a[1] !== s.nm0) { s.nm0 = a[1]; s.name = rep ? String(a[1]).slice(0, 12) : nomeLimpo(a[1]); } s.tgt = a[7]; s.boost = !!a[9]; } else if (rep) { s.tgt = a[7]; s.boost = !!a[9]; }
    s.x = a[4]; s.y = a[5]; s.ang = a[6]; s.len = a[8]; s.ghost = a[10] ? 500 : 0; s.sc = a[12] || 0;
    if (a[13]) { s.emo = a[13]; s.emoT = g.time + 400; }
    const p = a[11];
    if (p && p.length >= 4) s.pts = netFat(p);
    else if (!p) s.pts = [s.x, s.y, s.x - Math.cos(s.ang) * FSEG, s.y - Math.sin(s.ang) * FSEG];
    if (was && s.alive && had && p) { // em vez de pular para o lugar certo, a cobra desliza até ele
      const ex = hx0 + (s.ox || 0) - s.x, ey = hy0 + (s.oy || 0) - s.y;
      if (ex * ex + ey * ey < 9) { s.ox = ex; s.oy = ey; }
      else { // salto: passou por um portal (com brilho e som) ou ficou muito para trás
        s.ox = s.oy = 0; const b = (g.ports || []).findIndex(k => (k[0] - s.x) ** 2 + (k[1] - s.y) ** 2 < 9), B = g.ports && g.ports[b], A = B && g.ports[b ^ 1];
        if (A) { A[3] = B[3] = g.time; ffx('tp', { g, s, a: A, b: B }); if (mine) g.tpAt = g.time; }
        if (mine) { g.cam.x = s.x; g.cam.y = s.y; }
      }
    } else { s.ox = s.oy = 0; }
    s.old = p && Array.isArray(a[15]) && a[15].length >= 4 ? { pts: netFat(a[15]) } : null; // o resto do corpo ainda do outro lado do portal
    s.team = a[14] || 0;
    fSync(s);
    if (was && !s.alive) { ffx('burst', { g, s }); if (mine && rep) { FL.t = 0.6; g.hitAt = [s.x, s.y]; } if (mine && !rep) { Snd.die && Snd.die(); Hap.buzz(80); releaseInputs(); toast(m.z ? 'Você bateu. Agora é torcer até o fim da partida.' : 'Você bateu. Voltando em 3 segundos...', 'clock'); } else if (!mine) out.push(s); }
    if (mine) {
      if (!was && s.alive) { s.tgt = s.ang; g.cam.x = s.x; g.cam.y = s.y; }
      if (s.alive && s.len > l0 + 0.2) { s.pulse = 1; if (!rep) Snd.eat && Snd.eat(1); }
      g.maxLen = Math.max(g.maxLen, Math.round(s.len));
    }
    if (mine) list.unshift(s); else list.push(s);
  }
  if (list[0] !== me0) list.unshift(me0);
  g.snakes = list;
  const fo = new Map(g.foods.map(o => [o.id, o])), nf = [];
  for (const a of m.f) {
    let o = fo.get(a[0]);
    if (!o) o = { id: a[0], t: a[1], x: a[2], y: a[3], v: a[4] == null ? undefined : a[4], born: g.time, ttl: 0, ph: (a[0] * 1.7) % 6.28, col: a[5] || undefined, small: !!(a[6] & 1), rest: !!(a[6] & 2) };
    nf.push(o);
  }
  g.foods = nf;
  if (rep) { if (m.z) g.z = m.z; return; }
  if (g.nk !== undefined && m.me[1] > g.nk && me0.alive) { // derrotei alguém: o aviso aparece aqui também, e não só para o dono da sala
    const v = out.sort((a, b) => (a.x - me0.x) ** 2 + (a.y - me0.y) ** 2 - (b.x - me0.x) ** 2 - (b.y - me0.y) ** 2)[0]; g.kills = m.me[1]; ffx('kill', { g, s: v || { x: me0.x, y: me0.y - 1, name: 'uma cobra' }, pts: 100 });
  }
  g.score = num(m.me[0]); g.kills = g.nk = num(m.me[1]);
  { const fx = Array.isArray(m.me[2]) ? m.me[2] : []; ['magnet', 'double'].forEach((k, i) => { const v = clamp(num(fx[i]), 0, POWER_MS[k]); if (v > g.fx[k] + 500) { g.powers++; g.fx[k] = v; ffx('power', { g, f: { t: k, x: me0.x, y: me0.y }, s: me0 }); } g.fx[k] = v; }); } // poderes que eu peguei
  g.mt = m.mt || null; g.royale = !!m.z; g.z = m.z || [0, 0, FW, FH]; g.teams = !!(g.mt && g.mt[0] === 3);
}
// a ligação é direta entre os aparelhos ou passa por um retransmissor? (no 5G costuma passar)
function netPath(c) {
  try {
    const pc = c && c.peerConnection; if (!pc || !pc.getStats) return Promise.resolve('');
    return pc.getStats().then(st => {
      let pair = null; const by = {};
      st.forEach(r => { by[r.id] = r; if (r.type === 'transport' && r.selectedCandidatePairId) pair = r.selectedCandidatePairId; });
      let p = pair && by[pair]; if (!p) st.forEach(r => { if (r.type === 'candidate-pair' && r.state === 'succeeded' && (r.nominated || r.selected)) p = r; });
      if (!p) return '';
      const a = by[p.localCandidateId], b = by[p.remoteCandidateId];
      return (a && a.candidateType === 'relay') || (b && b.candidateType === 'relay') ? 'retransmitida' : 'direta';
    }).catch(() => '');
  } catch (e) { return Promise.resolve(''); }
}
function netClientUpdate(g, dt) {
  g.time += dt;
  const sec = Math.min(dt, 40) / 1000;
  const kk = Math.exp(-dt / 110), now = performance.now(), live = NET.conn && now - NET.lastSnap < 1200; // sem notícias da sala por mais de um segundo, tudo para, em vez de atravessar paredes
  for (const s of g.snakes) if (live && s.alive && s.pts.length >= 2) { fMove(g, s, sec); if (s.ox || s.oy) { s.ox *= kk; s.oy *= kk; if (Math.abs(s.ox) + Math.abs(s.oy) < 0.01) s.ox = s.oy = 0; } } // entre um aviso e outro da sala, as cobras seguem em frente
  const p = g.snakes[0], k = Math.min(1, dt * 0.007);
  g.cam.x += (p.x - g.cam.x) * k; g.cam.y += (p.y - g.cam.y) * k;
  NET.sendT += dt;
  NET.pgT += dt; if (NET.pgT > 1500) { NET.pgT = 0; try { NET.conn && NET.conn.open && NET.conn.send({ t: 'pg', n: performance.now(), p: Math.round(NET.ping), w: NET.path }); } catch (e) { } }
  NET.stT += dt; if (NET.stT > 4000) { NET.stT = 0; netPath(NET.conn).then(v => { if (v) NET.path = v; }); }
  if (NET.sendT >= 33) { NET.sendT = 0; try { NET.conn && NET.conn.open && NET.conn.send({ t: 'in', a: r2(p.tgt), b: p.boost ? 1 : 0 }); } catch (e) { } }
  if (NET.conn) { if (now - NET.lastSnap > 7000) { const c = NET.conn; try { c.close(); } catch (e) { } netRecover(NET.peer, c); } }
  else if (NET.down && now - NET.down > 60000) netLostRoom('A sala parou de responder.');
}
/* ----- sala aberta ----- */
function openRoom(so) { // so: só atualiza a janela que já está aberta
  const g = G; if (!g || !g.net) return;
  if (!so) releaseInputs();
  const host = g.net === 'host', eu = g.snakes[0], livre = (host || NET.hsrv) && !g.match && !g.mt;
  $('#roomcode').textContent = NET.code;
  $('#roominfo').textContent = (NET.srv ? 'Este aparelho é o servidor: ele hospeda a sala e não joga. Deixe esta janela aberta. Quem entrar com o código pode começar as partidas.' : (NET.hsrv && !host ? 'Qualquer jogador pode começar uma partida nesta sala.' : host ? 'Mande o convite para seus amigos entrarem.' : 'Você está na sala de um amigo.') + ' O jogo continua rodando com esta janela aberta.') + (g.mt && !livre ? ' Tem uma partida em andamento.' : '') + (NET.pw ? ' Sala com senha.' : '');
  $('#roomstart').hidden = !livre; $('#roomzone').hidden = !livre; $('#roomteam').hidden = !livre; $('#roomgo').hidden = !livre;
  // quem está na sala; quem criou pode tirar alguém: a pessoa sai e não consegue voltar nesta sala
  const lista = $('#roomlist'), liga = new Map(), longe = []; lista.textContent = '';
  if (host) for (const [pid, e] of NET.conns) liga.set(e.id, [pid, e]);
  const gente = g.snakes.filter(s => (s === eu ? !NET.srv : s.net || (!host && NET.gente.includes(s.id))));
  for (const s of gente) {
    const q = liga.get(s.id), ms = q ? q[1].ping : s === eu && !host ? NET.ping : 0, li = document.createElement('div'), cor = document.createElement('i'), nome = document.createElement('b'), inf = document.createElement('small');
    cor.style.background = skinById(s.skin).body[0]; nome.textContent = s === eu ? 'Você' : s.name; inf.textContent = ms ? Math.round(ms) + ' ms' : ''; li.append(cor, nome, inf);
    if ((q ? q[1].path : s === eu && !host ? NET.path : '') === 'retransmitida') longe.push(s === eu ? 'Sua ligação' : 'A ligação de ' + s.name);
    if (q) {
      const bt = document.createElement('button'), [pid, e] = q; bt.textContent = 'Tirar'; bt.setAttribute('aria-label', 'Tirar ' + s.name + ' da sala');
      bt.onclick = () => { Snd.click(); NET.ban.add(pid); if (e.rid) NET.ban.add(e.rid); try { e.c.send({ t: 'kick' }); } catch (x) { } setTimeout(() => { netDrop(pid); if ($('#mroom').classList.contains('on')) openRoom(); }, 150); toast(s.name + ' foi removido da sala.', 'check'); };
      li.appendChild(bt);
    }
    lista.appendChild(li);
  }
  if (host && !liga.size) { const p = document.createElement('p'); p.textContent = 'Ninguém entrou ainda.'; lista.appendChild(p); }
  $('#roomping').textContent = longe.length ? longe.join('; ') + ' passa por um servidor no meio do caminho, o que aumenta o atraso.' : '';
  if (!so) openModal('mroom');
}
function netLeave() {
  const g = G;
  closeModal('mroom');
  if (g && g.net && g.state !== 'over') { g.cause = 'fim'; g.state = 'over'; netClose(); onGameOver(g); }
  else netClose();
}
/* ----- partidas dentro da sala ----- */
function netAll(m) { for (const e of NET.conns.values()) { try { e.c.send(m); } catch (x) { } } }
const TEAM_SKIN = [null, 'jardim', 'coral'], TEAM_NAME = [null, 'Time Verde', 'Time Vermelho'];
function netStartMatch(kind) { // 1: três minutos por pontos; 2: zona que fecha, sem voltar; 3: dois times
  const g = G; if (!g || !g.net || g.match) return;
  if (g.net === 'client') { if (NET.hsrv && NET.conn) { try { NET.conn.send({ t: 'mt', k: kind }); } catch (e) { } closeModal('mroom'); closeModal('mpod'); } return; } // sala de servidor: pede para ele começar
  closeModal('mroom'); closeModal('mpod');
  for (const s of g.snakes) { if (NET.srv && s === g.snakes[0]) continue; s.sc = 0; s.k = 0; fRespawn(g, s, true); s.ghost = 2500; }
  g.cam.x = g.snakes[0].x; g.cam.y = g.snakes[0].y; g.score = 0; g.kills = 0; g.combo = 1;
  g.match = { kind, end: g.time + (kind === 2 ? 170000 : 180000) }; g.mt = [kind, kind === 2 ? 0 : 180];
  if (kind === 2) { g.royale = true; g.zt0 = g.time; g.zoneWarn = false; }
  if (kind === 3) { // pessoas primeiro, para os amigos ficarem divididos; depois os robôs
    g.teams = true; let n = 0;
    for (const s of g.snakes.filter(o => (!o.bot || o.net) && !(NET.srv && o === g.snakes[0])).concat(g.snakes.filter(o => o.bot && !o.net))) { s.team = 1 + (n++ % 2); s.skin0 = s.skin; s.skin = TEAM_SKIN[s.team]; s.prey = undefined; }
  }
  netAll({ t: 'go', k: kind });
  toast(NET_GO[kind], 'clock'); Snd.level();
}
const NET_GO = [null, 'Partida de 3 minutos: quem fizer mais pontos vence!', 'Zona que fecha: ninguém volta. A última cobra viva vence!', 'Times: verde contra vermelho por 3 minutos. Cobras do mesmo time não se batem!'];
function netMatchTick(g) {
  const m = g.match; if (!m) { g.mt = null; return; }
  const alive = g.snakes.filter(s => s.alive);
  g.mt = [m.kind, Math.max(0, Math.ceil((m.end - g.time) / 1000))];
  if (m.kind === 3) { g.mt[2] = Math.round(g.snakes.reduce((a, s) => a + (s.team === 1 ? s.sc || 0 : 0), 0)); g.mt[3] = Math.round(g.snakes.reduce((a, s) => a + (s.team === 2 ? s.sc || 0 : 0), 0)); }
  if (g.time < m.end && !(m.kind === 2 && alive.length <= 1)) return;
  // fim: na zona, quem durou mais fica na frente; por tempo, quem fez mais pontos
  const tA = g.mt[2] || 0, tB = g.mt[3] || 0;
  const rows = m.kind === 3 ? (tA >= tB ? [[TEAM_NAME[1], tA, -1], [TEAM_NAME[2], tB, -2]] : [[TEAM_NAME[2], tB, -2], [TEAM_NAME[1], tA, -1]]) : g.snakes.slice().sort((a, b) => m.kind === 2 ? (b.alive - a.alive) || ((b.outT || 0) - (a.outT || 0)) : (b.sc || 0) - (a.sc || 0))
    .filter(s => !(NET.srv && s === g.snakes[0])).map(s => [s === g.snakes[0] ? netNick() : s.name, Math.round(s.sc || 0), s.id]);
  g.match = null; g.mt = null; g.royale = false; g.z = [0, 0, FW, FH]; g.teams = false;
  const teamOf = new Map(g.snakes.map(s => [s.id, s.team || 0]));
  for (const s of g.snakes) { if (s.team) { s.skin = s.skin0 || s.skin; s.team = 0; } s.outT = 0; if (!s.alive && !(NET.srv && s === g.snakes[0])) s.respawn = g.time + 2500; }
  for (const e of NET.conns.values()) { try { e.c.send({ t: 'pod', rows, k: m.kind, tm: teamOf.get(e.id) || 0 }); } catch (x) { } }
  if (NET.srv) toast('Partida encerrada. Vencedor: ' + (rows[0] ? rows[0][0] : 'ninguém'), 'check'); else netPodium(rows, m.kind, teamOf.get(g.snakes[0].id) || 0);
}
function netPodium(rows, kind, team) {
  const g = G; if (!g || !g.net) return;
  $('#toasts').textContent = '';
  const myId = kind === 3 ? -team : g.snakes[0].id, pos = rows.findIndex(r => r[2] === myId) + 1, prize = kind === 3 ? (pos === 1 ? 40 : 0) : [0, 60, 40, 20][pos] || 0;
  $('#podlist').innerHTML = rows.slice(0, 3).map((r, i) => `<div class="pod p${i + 1}${r[2] === myId ? ' me' : ''}"><b>${i + 1}º</b><span>${esc(kind === 3 ? String(r[0]) : nomeLimpo(r[0]))}</span><i>${kind === 2 ? (i === 0 ? 'Venceu' : '') : fmt(r[1]) + ' pts'}</i></div>`).join('');
  $('#podme').textContent = kind === 3 ? (pos === 1 ? 'Seu time venceu!' : 'Seu time perdeu. Na próxima!') + (prize ? ` Prêmio: ${prize} moedas.` : '') : pos ? `Você ficou em ${pos}º de ${rows.length}.` + (prize ? ` Prêmio: ${prize} moedas.` : '') : '';
  if (prize) { S.coins += prize; }
  if (pos === 1) { S.stats.podium = num(S.stats.podium) + 1; checkUnlocks(); }
  addXp(40 + prize); passGain(40 + prize); save(); updateCoins();
  $('#podnew').hidden = g.net !== 'host' && !NET.hsrv;
  releaseInputs(); openModal('mpod'); Snd.record && Snd.record();
  if (pos === 1) confetti($('#mpod .box'));
}
function netEmo(i) {
  const g = G; if (!g || !g.net) return;
  const p = g.snakes[0]; p.emo = i; p.emoT = g.time + 2500;
  if (g.net === 'client') { try { NET.conn && NET.conn.send({ t: 'emo', e: i }); } catch (e) { } }
}
function netLink() { return PAY_SITE + '#sala-' + NET.code; } // o convite aponta sempre para o endereço oficial
function netFromLink() { // convite: o endereço termina em #sala-CÓDIGO
  const m = /^#sala-([A-Za-z0-9]{5})$/.exec(location.hash || ''); if (!m || !netOk()) return false;
  S.mode = 'online'; openNet(true); $('#netcode').value = m[1].toUpperCase(); netMsg('Convite para a sala ' + m[1].toUpperCase() + '. Confira seu nome e toque em Entrar.');
  try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { }
  return true;
}
function buildNet() {
  $('#roomstart').onclick = () => { Snd.click(); netStartMatch(1); };
  $('#roomzone').onclick = () => { Snd.click(); netStartMatch(2); };
  $('#roomteam').onclick = () => { Snd.click(); netStartMatch(3); };
  $('#podok').onclick = () => { Snd.click(); closeModal('mpod'); };
  $('#podnew').onclick = () => { Snd.click(); closeModal('mpod'); openRoom(); };
  $('#react').innerHTML = EMO.map((e, i) => `<button data-e="${i + 1}" aria-label="Reação ${i + 1}">${e}</button>`).join('');
  $('#react').addEventListener('click', e => { const b = e.target.closest('button'); if (b) netEmo(+b.dataset.e); });
  $('#nethost').onclick = () => { Snd.init(); Snd.click(); wantFull(); netHost(0); };
  $('#netsrv').onclick = () => { Snd.init(); Snd.click(); netHost(0, true); };
  $('#netjoin').onclick = () => { Snd.init(); Snd.click(); wantFull(); netJoin(); };
  $('#netcancel').onclick = () => { Snd.click(); netClose(); netBusy(false); closeModal('mnet'); };
  $('#netoffok').onclick = () => { Snd.click(); closeModal('mnet'); };
  $('#netcode').addEventListener('input', e => { e.target.value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5); });
  $('#netcode').addEventListener('keydown', e => { if (e.key === 'Enter') netJoin(); });
  $('#roomback').onclick = () => { Snd.click(); closeModal('mroom'); };
  $('#roomleave').onclick = () => { Snd.click(); netLeave(); };
  $('#roomcopy').onclick = () => { Snd.click(); mandar('Entre na minha sala do Snake.ON! Toque no link: ' + netLink() + ' (código ' + NET.code + ')', 'Convite copiado!', 'Código: ' + NET.code); };
}

/* ---------- ranking online ----------
   No começo da partida o servidor dá um bilhete (modo, velocidade e hora). No fim o jogo devolve o bilhete com os pontos, e o servidor confere se dava para fazer aquilo naquele tempo.
   Todo mundo entra sozinho na primeira partida e pode sair em Ajustes. S.rkon: 0 ainda não jogou, 1 participa, 2 saiu. S.rk: número secreto deste jogador, que só serve para o servidor saber qual linha é dele */
const RK = { cache: new Map(), req: 0 };
const rankOn = () => !!RANK_URL && !DISC && !window.claude;
const rankModo = m => { const x = MODES.find(o => o.id === m); return !!x && !x.noRank && !x.zen; };
async function rankPede(rota, corpo, ms) { const r = await timeout(fetch(RANK_URL + rota, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo), credentials: 'omit', cache: 'no-store' }), ms || 9000); return r.json(); }
function rankComeca(g) { // só pede o bilhete; nenhum dado de quem joga vai junto
  if (!rankOn() || !g || g.net || g.duel || g.demo || S.rkon === 2 || !rankModo(g.mode)) return;
  const pega = de => rankPede('/inicio', { modo: g.mode, vel: g.speed }, 6000).then(d => { if (d && typeof d.t === 'string' && g.time < 2500) g.bil = d.t; }).catch(() => { if (de && g.state === 'ready') setTimeout(() => { if (g === G && g.state === 'ready') pega(false); }, 2500); });
  pega(true);
}
function rankFim(g, sc) {
  const el = $('#orank'); el.hidden = true; el.textContent = ''; if (!rankOn() || !(sc > 0) || g.net || g.duel || !rankModo(g.mode) || S.rkon === 2) return;
  const dados = { t: g.bil, pts: sc, tam: g.maxLen, fr: g.fruits, ge: g.gems, pe: g.pellets || 0, ki: g.kills, bo: g.bossKills || 0, ba: g.chests || 0, seg: Math.round(g.time / 100) / 10 };
  if (!g.bil) { { el.hidden = false; el.textContent = 'Sem internet no começo da partida: os pontos ficaram só neste aparelho.'; } return; }
  el.hidden = false; g.rkNovo = S.rkon !== 1; rankLiga(); rankManda(g, dados);
}
function rankLiga() { if (!/^[a-f0-9]{32}$/.test(S.rk)) S.rk = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join(''); S.rkon = 1; save(); }
const rankApelido = () => { showScreen('set'); setTimeout(() => $('#nick').focus(), 250); };
async function rankManda(g, dados, de) {
  const el = $('#orank'), meu = () => g === G; g.rkEnv = true; el.textContent = 'Enviando para o ranking...';
  const nk = nomeLimpo(S.nick);
  try {
    const d = await rankPede('/fim', { ...dados, eu: S.rk, nick: S.nick, skin: S.skin, prova: PROVA.get(itemDe('sk', skinById(S.skin))) }); RK.cache.clear(); if (!meu()) return;
    if (d.ok) { el.innerHTML = `<button class="ver" type="button"><svg class="i"><use href="#i-trophy"/></svg><span><b>${d.sem.p}º da semana</b>, <span>${d.tudo.p}º no geral</span>${d.sem.melhor ? '' : '<br>Vale a sua melhor partida'}</span><svg class="i"><use href="#i-back"/></svg></button>`; el.firstChild.onclick = () => { Snd.click(); rmode = g.mode; rscope = 'sem'; toMenu(); showScreen('rank'); }; el.classList.toggle('top', d.sem.p <= 10 && d.sem.melhor); if (g.rkNovo) { el.insertAdjacentHTML('beforeend', '<p>Todo mundo vê o seu apelido.<button class="lk" type="button">Mudar ou sair</button></p>'); el.querySelector('.lk').onclick = () => { Snd.click(); toMenu(); rankApelido(); }; } if (d.sem.melhor && d.sem.p <= 3) confetti($('#mover .box')); if (d.nick === 'Jogador' && nk === 'Jogador' && S.nick !== 'Jogador') el.append('Este apelido não pode aparecer. Troque em Ajustes.'); }
    else el.textContent = d.erro === 'espere' ? 'Muitas partidas seguidas. Esta ficou só neste aparelho.' : 'Esta partida não entrou no ranking online.';
  } catch (e) { if (!meu()) return; el.innerHTML = 'Sem ligação com o ranking.<button class="lk" type="button">Tentar de novo</button>'; el.querySelector('button').onclick = () => { Snd.click(); rankManda(g, dados, true); }; }
}
function rankEntra() { // só para quem saiu e quer voltar
  ask('Entrar no ranking online?', 'Todo mundo vai ver o seu apelido, a sua skin e os seus pontos. Não use o seu nome verdadeiro. Dá para sair quando quiser, em Ajustes.', 'Entrar', () => {
    setNick($('#aapin').value);
    rankLiga(); if (screen === 'set') renderSettings(); if (screen === 'rank') renderRank(); toast('Pronto! As próximas partidas entram no ranking.', 'trophy');
  }, 'Agora não'); $('#aapel').hidden = false; $('#aapin').value = S.nick; $('#aapin').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); } };
}
function rankSai() {
  ask('Sair do ranking online?', 'O seu apelido e todos os seus pontos são apagados de lá. Os recordes deste aparelho continuam.', 'Sair e apagar', async () => {
    try { const d = S.rk ? await rankPede('/sair', { eu: S.rk }) : { ok: true }; if (!d.ok) throw 0; S.rkon = 2; RK.cache.clear(); save(); toast('Você saiu do ranking online.', 'check'); } catch (e) { toast('Sem ligação com o ranking agora. Tente de novo.', 'x'); }
    renderSettings();
  });
}
function rankDesenha() { // abas Semana e Geral
  const ol = $('#rlist'), m = rmode, tudo = rscope === 'tudo', req = ++RK.req, ck = m + tudo, c = RK.cache.get(ck);
  if (!rankModo(m)) { ol.innerHTML = '<li class="empty">O Zen não entra no ranking online, porque ele não tem fim.</li>'; return; }
  if (c) poe(c.d); else ol.innerHTML = '<li class="empty">Carregando ranking...</li>'; if (c && Date.now() - c.t < 20000) return;
  rankPede('/top', { modo: m, tudo, eu: S.rkon === 1 && S.rk || undefined }).then(d => { if (!d.ok) throw 0; RK.cache.set(ck, { t: Date.now(), d }); if (vale()) poe(d); })
    .catch(() => { if (!vale() || c) return; ol.innerHTML = '<li class="empty">Sem ligação com o ranking agora.<button class="btn" type="button">Tentar de novo</button></li>'; ol.querySelector('button').onclick = () => { Snd.click(); renderRank(); }; });
  function vale() { return req === RK.req && screen === 'rank' && rscope !== 'local'; }
  function linha(p, x, eu) { return `<li class="on${eu ? ' me' : ''}"><span class="${posCls(p)}">${p}</span><canvas data-k="${SKINS.some(o => o.id === x.k) ? x.k : 'jardim'}" aria-hidden="true"></canvas><span><b class="nm">${esc(nomeLimpo(x.n))}</b><small class="meta">Tamanho ${fmt(num(x.l))}<span class="vl">, ${(SPEEDS[x.d] || SPEEDS[1]).name.toLowerCase()}</span></small></span><span class="sc">${fmt(num(x.s))}</span></li>`; }
  function poe(d) {
    const l = Array.isArray(d.lista) ? d.lista.slice(0, 100) : [], lugar = x => l.findIndex(o => o.s === x.s) + 1, fora = d.eu && !l.some(x => x.eu), meu = d.eu && (fora ? d.eu.p : lugar(l.find(x => x.eu))); // empate: mesmo lugar para os dois
    const jogar = `<button class="btn gold" id="rplay"><svg class="i"><use href="#i-play"/></svg>Jogar ${esc(modeById(m).name)}</button>`;
    const dias = Math.ceil((Date.parse(d.sem + 'T03:00:00Z') + 6048e5 - Date.now()) / 864e5), volta = tudo ? 'As melhores partidas de sempre' : dias > 1 ? `Recomeça em ${dias} dias` : 'Último dia desta semana', inf = $('#rinfo'); inf.hidden = false;
    inf.innerHTML = S.rkon !== 2 ? `<span><b>${d.eu ? `Você está em ${fmt(num(meu))}º` : 'Jogue e apareça aqui'}</b>${volta}</span><button class="btn" id="rknick">Mudar apelido</button>` : `<span><b>Você saiu do ranking</b>${volta}</span><button class="btn" id="rkentra">Entrar</button>`;
    ol.innerHTML = (l.length ? l.map(x => linha(lugar(x), x, x.eu)).join('') + (fora ? '<li class="empty sep">A sua posição</li>' + linha(d.eu.p, { ...d.eu, n: S.nick, k: S.skin }, true) : '') : `<li class="empty">${tudo ? 'Ninguém pontuou neste modo ainda.' : 'Ninguém pontuou nesta semana ainda.'} O primeiro lugar está livre!${jogar}</li>`);
    if ($('#rknick')) $('#rknick').onclick = () => { Snd.click(); rankApelido(); };
    if ($('#rkentra')) $('#rkentra').onclick = () => { Snd.click(); rankEntra(); };
    if ($('#rplay')) $('#rplay').onclick = () => { Snd.click(); S.mode = m; save(); startGame(m); };
    const cv = [...ol.querySelectorAll('canvas')]; let i = 0; (function mais() { if (!vale()) return; for (let k = 0; k < 8 && i < cv.length; k++, i++) { const p = prepCanvas(cv[i]); if (p) drawCurvy(p.c, p.w, p.h, cv[i].dataset.k, 'c', 0, { n: 14, cell: p.h / 2.5, cx: 0.4 }); } if (i < cv.length) requestAnimationFrame(mais); })();
  }
}

/* ---------- fluxo da partida ---------- */
let lastInv = '', shownScore = 0, lastSecs = '', overAnim = 0, lastArena = '', DUEL = [0, 0], DUELKEEP = false, lastTb = -1;
const HC = {};
function setText(id, v) { if (HC[id] !== v) { HC[id] = v; $('#' + id).textContent = v; } }
function startDemo() {
  const dg = demoGrid();
  D = createGame('infinito', 1, dg.cols, dg.rows, { demo: true, skin: S.skin });
  const b = makeSnake(1, true, '', pick(SKINS.filter(s => s.id !== S.skin && !s.square)).id);
  D.snakes.push(b); spawnBot(D, b);
  if (!G) layout();
  boardKey = '';
}
function syncBars() { // deitado, a pausa fica em cima e a barra de baixo só leva o turbo
  if (!G) return;
  const oh = !!S.set.onehand && !LAND;
  $('#dpad').classList.toggle('on', S.set.ctrl === 'dpad' && !G.free && !G.duel);
  $('#gbar').classList.toggle('on', !!(G.free || oh));
  $('#bturbo').classList.toggle('off', !G.free || !!G.duel);
  $('#bpause2').classList.toggle('off', !oh);
  layoutStick();
}
function enterGameUI() {
  closeAllModals(); showScreen(null);
  document.body.classList.add('playing');
  $('#hud').classList.add('on');
  syncBars();
  document.body.classList.toggle('freegame', !!G.free); document.body.classList.toggle('duelgame', !!G.duel); document.body.classList.toggle('netgame', !!G.net); document.body.classList.toggle('fuggame', !!G.fug); if (G.fug) { $('#pwbar').classList.toggle('lft', stickGeom().cx > W / 2); lastInv = ''; const pc = matchMedia('(hover:hover) and (pointer:fine)').matches; let kn = 0; for (const bt of $$('#pwbar button')) { bt.querySelector('small').textContent = ITEM_INFO[bt.dataset.p].name + (pc ? ' [' + (++kn) + ']' : ''); const cv = bt.querySelector('canvas'), cx = cv.getContext('2d'); cx.clearRect(0, 0, 88, 88); drawOrb(cx, 88, bt.dataset.p); } }
  for (const k in HC) delete HC[k];
  $('#hscore').classList.remove('low'); if (G.fug) G.pwl = $('#pwbar').classList.contains('lft');
  const m = modeById(G.mode);
  setText('hmode', m.name + ' · ' + SPEEDS[G.speed].name);
  $('#hfx').innerHTML = (m.timer ? '<div class="tbar" id="tbar"><i></i></div><span class="pill" id="tsec"></span>' : '') + '<span class="pill combo" id="hcombo" hidden></span><span id="hpw" style="display:contents"></span>' + ((m.bots && !G.free) || m.duel ? '<span id="harena" style="display:contents"></span>' : '');
  shownScore = G.score; lastSecs = ''; lastArena = '';
  PS.length = 0; SH.t = 0; FL.t = 0; G.intro = 0;
  layout(); boardKey = '';
  Snd.setMode(G.zen ? 'zen' : 'game');
}
function startGame(modeId) {
  Snd.init(); Snd.start();
  S.mode = modeId || S.mode; save();
  if (!S.tut && !NET.role) { closeAllModals(); openModal('mtut'); return; } // primeira vez: três dicas rápidas
  if (modeById(S.mode).net && !NET.role) { if (G) toMenu(); closeAllModals(); openNet(); return; } // online: primeiro cria ou entra numa sala
  if (!DUELKEEP) DUEL = [0, 0]; DUELKEEP = false; // Duelo: melhor de três
  G = null; AREA_DUEL = !!modeById(S.mode).duel; reorient(); // a partida anterior pode ter prendido o formato
  $('#hud').classList.add('on');
  const m = modeById(S.mode);
  releaseInputs();
  if (m.free) G = createFreeGame(S.speed, m.id);
  else { const gr = chooseGrid(!!m.big); G = createGame(S.mode, S.speed, gr.cols, gr.rows); }
  G.land = LAND;
  enterGameUI();
  if (G.net) { // a sala já está valendo: nada de esperar o primeiro toque
    G.state = 'play';
    if (G.net === 'client') { G.snakes = [G.snakes[0]]; G.snakes[0].id = NET.myId; G.snakes[0].alive = false; G.snakes[0].pts = []; G.foods = []; }
    return;
  }
  rankComeca(G);
  showHint(true);
}
const MAPA = { Labirinto: 'Labirinto: cuidado com os muros', Lagoa: 'Lagoa: a água deixa a cobra lenta', Portais: 'Portais: saia no da mesma cor', Pedreira: 'Pedreira: cuidado com as pedras' };
function showHint(on) {
  if (on) {
    $('#hintm').textContent = G && G.free && MAPA[G.map] || ''; // o mapa sorteado aparece aqui, e não num recado por cima do ranking
    const free = G && G.free, joy = free ? S.set.fctl !== 'follow' : S.set.ctrl === 'joy', fix = joy && !!S.set.joyfix, pc = matchMedia('(hover:hover) and (pointer:fine)').matches;
    $('#hintt').textContent = pc ? (free ? 'Clique ou aperte uma seta para começar' : 'Aperte uma seta para começar') : fix ? 'Use o joystick para começar' : joy ? 'Arraste para começar' : free || S.set.ctrl === 'tap' ? 'Toque para começar' : S.set.ctrl === 'dpad' ? 'Toque numa seta para começar' : 'Deslize para começar';
    $('#hints').textContent = pc ? (free ? 'Mova o mouse para guiar a cobra, ou use as setas. Segure o clique ou a barra de espaço para o turbo.' : 'Vire com as setas ou com W\u00a0A\u00a0S\u00a0D. A barra de espaço pausa.') : free ? (fix ? (S.set.edget ? 'Arraste a bolinha para virar. Na borda, liga o turbo.' : 'Arraste a bolinha para virar. Para acelerar, segure o botão Turbo.') : joy ? (S.set.edget ? 'Arraste o dedo como um joystick para virar. Empurre até o anel de fora para o turbo.' : 'Arraste o dedo como um joystick para virar. Para acelerar, segure o botão Turbo.') : 'A cobra segue o seu dedo. Toque duas vezes e segure para o turbo.') : ctrlNote(S.set.ctrl);
    $('#tut').className = 'tut ' + (pc ? (free ? 'none' : 'dpad') : joy ? 'joy' : free ? 'tap' : S.set.ctrl);
    if (G && G.fug) { // Fugitivo: o que importa é o objetivo da fase
      $('#hintt').textContent = 'Fase ' + G.fug.n + ': aguente ' + durTxt(G.fug.t);
      $('#hints').textContent = 'Todas as cobras caçam você! Seus poderes ficam nos botões coloridos' + (pc ? ' (teclas 1, 2 e 3, ou o botão direito). Clique ou aperte uma seta para começar.' : fix ? '. Use o joystick para começar.' : joy ? '. Arraste para começar.' : '. Toque para começar.'); $('#tut').className = 'tut none';
    }
    if (G && G.duel) { $('#hintt').textContent = pc ? 'Um no W\u00a0A\u00a0S\u00a0D, outro nas setas' : 'Cada um no seu joystick'; $('#hints').textContent = pc ? 'O Jogador 1 acelera com a barra de espaço e o Jogador 2 com Enter. Quem bater primeiro perde!' : 'Empurre até o fim para o turbo. Quem bater primeiro perde!'; $('#tut').className = 'tut none'; }
  }
  $('#hint').classList.toggle('on', on);
  $('#stick').classList.toggle('hintme', on);
  if (on) placeHint();
}
const hintSmall = g => g.state === 'ready' && !LAND && H < 790; // tela baixa: antes de começar, a dica fica no lugar do ranking e do mapinha, para não cobrir a cobra
function placeHint() { // deitado, a dica vai para o lado do tabuleiro com mais espaço, sem cobrir a cobra
  const h = $('#hint');
  if (G && G.duel) { h.style.left = Math.round(L.bx + L.bw / 2) + 'px'; h.style.top = Math.round(L.by + L.bh * 0.5) + 'px'; h.style.maxWidth = Math.round(LAND ? clamp(L.bw * 0.4, 150, 320) : Math.min(330, L.bw - 24)) + 'px'; return; } // no meio, entre as duas cobras
  h.classList.toggle('mini', !!(G && G.free));
  if (G && G.free && G.fit) { h.style.maxWidth = Math.round(Math.min(300, L.bw - 24)) + 'px'; h.style.left = Math.round(L.bx + L.bw / 2) + 'px'; h.style.top = Math.round(L.by + Math.max(L.bh * (LAND ? 0.24 : 0.3), h.offsetHeight / 2 + 10)) + 'px'; return; } // Arena: o tabuleiro inteiro aparece, e a dica fica na parte de cima dele
  if (G && G.free) { // mapa em tela cheia: dica pequena, longe do ranking, do joystick e da cobra
    const top = (L.top || 60) + (hintSmall(G) ? (G.fug ? -6 : 30) : (24 + 19 * Math.min(5, G.snakes.length)) * UZ + 3);
    const pod = LAND && G.fug && H < 640 && !$('#pwbar').classList.contains('lft') ? 66 : 0, naDir = LAND && stickOn() && SK.cx > W / 2; // pod: lugar dos botões de poder; naDir: joystick na direita, a dica fica por cima dele
    h.style.maxWidth = Math.min(300, LAND ? W / 2 - 50 - (pod ? SA.r + pod : 0) : W - 40) + 'px';
    const hh = h.offsetHeight / 2, hw = h.offsetWidth / 2;
    if (LAND) { h.style.left = Math.round(Math.min(Math.max(W * 0.72, W / 2 + 34 + hw), W - SA.r - 12 - hw - pod)) + 'px'; h.style.top = Math.round(naDir ? SA.t + 58 + hh : Math.max(H * 0.5, Math.min(SA.t + (H < 340 ? 58 : 106) + hh, H - 8 - hh))) + 'px'; } // sobra lugar em cima para um recado
    else { h.style.left = Math.round(W / 2) + 'px'; h.style.top = Math.round(hintSmall(G) ? Math.min(top + 14 + hh, Math.max((L.top || 60) + 6 + hh, H * 0.5 - 30 - hh)) : Math.min(Math.max(top + 14 + hh, H * 0.36), H * 0.5 - 28 - hh)) + 'px'; } // logo abaixo do ranking, sem encostar na cobra
    return;
  }
  if (!LAND || !G) { h.style.left = h.style.top = ''; h.style.maxWidth = Math.min(310, W - 40) + 'px'; return; }
  let hx = L.bx + L.bw / 2;
  if (!G.free) hx = cellXY(G, G.snakes[0].body[0])[0];
  const lr = hx - L.bx, rr = L.bx + L.bw - hx, room = Math.max(lr, rr);
  h.style.maxWidth = Math.round(clamp(room - 72, 210, 360)) + 'px';
  const over = stickOn() && S.set.bigboard && !G.duel, left = over ? SK.cx > W / 2 : lr >= rr; // com o joystick por cima do tabuleiro, a dica vai para o outro lado
  h.style.left = Math.round(left ? (L.bx + hx) / 2 : (hx + L.bx + L.bw) / 2) + 'px';
  h.style.top = Math.round(L.by + L.bh / 2) + 'px';
}
function beginPlay() { G.state = 'play'; showHint(false); unfocus(); }
function unfocus() { const a = document.activeElement; if (a && a !== document.body && a.blur && !/^(INPUT|TEXTAREA)$/.test(a.tagName)) a.blur(); } // o último botão clicado não pode responder ao espaço ou ao Enter no meio da partida
function pauseGame() {
  if (G && G.net) { if (G.state === 'play' && !$('#mroom').classList.contains('on')) openRoom(); return; } // online não pausa: abre o aviso da sala
  if (!G || !['play', 'countdown', 'ready'].includes(G.state)) return;
  G.pausedFrom = G.state === 'ready' ? 'ready' : 'play';
  G.state = 'paused'; showHint(false); releaseInputs();
  const lk = gameLocked() && wantLand() !== G.land;
  $('#pinfo').textContent = modeById(G.mode).name + ' · ' + (G.fug ? 'fase ' + G.fug.n + ' · faltam ' + mmss(Math.ceil(G.timeLeft / 1000)) : fmt(G.score) + ' pontos') + (lk ? (wantLand() ? '. Para jogar deitado, toque em Reiniciar.' : '. Para jogar em pé, toque em Reiniciar.') : '');
  $('#pend').hidden = !G.zen;
  $('#pstick').hidden = !stickOn() || !!G.duel;
  syncQuick(); openModal('mpause');
}
function resumeGame() {
  closeModal('mpause'); closeModal('mask'); unfocus();
  if (!G || G.state !== 'paused') return;
  if (G.pausedFrom === 'ready') { G.state = 'ready'; showHint(true); return; }
  G.state = 'countdown'; G.cd = 1500;
}
function toMenu() {
  G = null; closeAllModals();
  document.body.classList.remove('playing');
  $('#hud').classList.remove('on'); $('#dpad').classList.remove('on'); $('#gbar').classList.remove('on'); $('#cd').style.display = 'none';
  $('#stick').classList.remove('on'); $('#stick2').classList.remove('on'); document.body.classList.remove('stickon');
  document.body.classList.remove('freegame', 'duelgame', 'netgame', 'fuggame'); releaseInputs();
  showHint(false); PS.length = 0;
  Snd.setMode('menu');
  AREA_DUEL = false; if (NET.role) netClose(); reorient();
  startDemo(); showScreen('menu'); instAfter();
}
function liveStats(g) {
  const st = S.stats, m = g.mode;
  return Object.assign({}, st, {
    fruits: st.fruits + g.fruits, gems: st.gems + g.gems, powers: st.powers + g.powers,
    maxLen: Math.max(st.maxLen, g.maxLen, g.snakes[0].body.length),
    maxScore: Math.max(st.maxScore, Math.round(g.score)), maxCombo: Math.max(st.maxCombo, g.maxCombo),
    maxKills: m === 'arena' ? Math.max(st.maxKills, g.kills) : st.maxKills,
    maxTempo: m === 'tempo' ? Math.max(st.maxTempo, g.fruits) : st.maxTempo,
    maxFree: g.free ? Math.max(st.maxFree || 0, g.maxLen) : (st.maxFree || 0)
  });
}
function onPlayerEat(g) { checkAch(liveStats(g)); }
function onPlayerPower(g) { checkAch(liveStats(g)); }
function confetti(box) {
  if (REDUCED || !box) return;
  const w = document.createElement('div'); w.className = 'confetti'; w.setAttribute('aria-hidden', 'true');
  w.innerHTML = Array.from({ length: 42 }, (_, i) => `<i style="left:${rnd(2, 98).toFixed(1)}%;background:${CONF[i % CONF.length]};animation-delay:${rnd(0, 0.6).toFixed(2)}s;animation-duration:${rnd(1.5, 2.6).toFixed(2)}s;--r:${rndi(-600, 600)}deg;--x:${rndi(-50, 50)}px"></i>`).join('');
  box.appendChild(w); setTimeout(() => w.remove(), 3600);
}
const faltaTxt = s => s === 1 ? 'Faltava só 1 segundo!' : s <= 10 ? 'Faltavam só ' + s + ' segundos!' : 'Faltavam ' + (s < 60 ? s + ' segundos.' : mmss(s) + '.');
const durTxt = s => s % 60 ? mmss(s) : s === 60 ? '1 minuto' : s / 60 + ' minutos';
function mmss(s) { return Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0'); }
function duelOver(g) {
  const lost = g.losers || [], tie = lost.length !== 1, w = tie ? null : g.snakes.find(s => !lost.includes(s.id)), secs = Math.round(g.time / 1000);
  const WHY = { parede: 'bateu na parede', muro: 'bateu no muro', rabo: 'mordeu o próprio rabo', cobra: 'bateu na outra cobra', pedra: 'bateu numa pedra' };
  S.stats.games++; S.stats.time += secs; if (!S.stats.modes.includes(g.mode)) S.stats.modes.push(g.mode);
  dailyAfterGame(Object.assign({}, g, { fruits: 0, kills: 0, powers: 0, gems: 0, maxLen: 0, maxCombo: 0 }), 0, secs);
  save(); updateCoins();
  if (!tie) DUEL[w.id]++;
  const fin = Math.max(DUEL[0], DUEL[1]) >= 2;
  $('#otitle').textContent = tie ? 'Empate na rodada!' : w.name + (fin ? ' venceu o duelo!' : ' venceu a rodada!');
  $('#oagain').lastChild.textContent = fin ? 'Revanche' : 'Próxima rodada';
  $('#owhy').textContent = tie ? 'As duas cobras bateram ao mesmo tempo' : g.snakes.find(s => lost.includes(s.id)).name + ' ' + (WHY[g.snakes.find(s => lost.includes(s.id)).why] || 'bateu');
  $('#oscore').textContent = DUEL[0] + ' × ' + DUEL[1];
  $('#orec').innerHTML = ''; $('#oearn').innerHTML = '';
  $('#ostats').innerHTML = [['Jogador 1', g.snakes[0].body.length], ['Jogador 2', g.snakes[1].body.length], ['Tempo', mmss(secs)], ['Frutas', g.fruits + g.gems]].map(([a, b]) => `<div><b>${esc(String(b))}</b><span>${a}</span></div>`).join('');
  $('#ocopy').dataset.txt = tie ? 'Deu empate no Duelo do Snake.ON!' : `${w.name} venceu o Duelo do Snake.ON em ${mmss(secs)}!`;
  overAnim++; openModal('mover');
  if (fin) { setTimeout(() => Snd.record(), 300); confetti($('#mover .box')); }
  setTimeout(checkAch, 500);
}
// ressurreição: antes do fim de jogo, dá para voltar pagando moedas. Fica mais cara a cada vez e vale até 3 vezes por partida
const REV_COST = [80, 200, 450].map(v => v * COIN_X);
let revT = 0;
function canRevive(g) { const n = g.revN || 0; return !g.demo && !g.net && !g.duel && !g.zen && !g.royale && !['tempo', 'fim', 'vitoria', 'duelo', 'fuga'].includes(g.cause) && n < REV_COST.length && S.coins >= REV_COST[n]; }
function finishGame(g) {
  if (!canRevive(g)) { onGameOver(g); return; }
  const cost = REV_COST[g.revN || 0]; let left = 8, done = false;
  const end = yes => { if (done) return; done = true; clearInterval(revT); closeModal('mrev'); if (G !== g) return; if (yes) doRevive(g, cost); else onGameOver(g); };
  $('#rvtext').textContent = (g.fug ? faltaTxt(Math.max(1, Math.ceil(g.timeLeft / 1000))).replace('Faltava', 'Falta') + ' ' : '') + 'Volte com o mesmo tamanho e a mesma pontuação, com alguns segundos de proteção. Você tem ' + fmt(S.coins) + ' moedas.';
  $('#rvyes').textContent = 'Reviver por ' + fmt(cost) + ' moedas';
  $('#rvno').textContent = 'Encerrar (' + left + ')';
  $('#rvyes').onclick = () => { Snd.click(); end(true); };
  $('#rvno').onclick = () => { Snd.click(); end(false); };
  releaseInputs(); openModal('mrev');
  clearInterval(revT);
  revT = setInterval(() => { if (!$('#mrev').classList.contains('on')) { end(false); return; } left--; $('#rvno').textContent = 'Encerrar (' + Math.max(0, left) + ')'; if (left <= 0) end(false); }, 1000);
}
function doRevive(g, cost) {
  S.coins -= cost; save(); updateCoins(); g.revN = (g.revN || 0) + 1;
  if (g.free && g.limit) g.limit += Math.max(0, g.time - g.deathT); // o relógio não anda enquanto a cobra está caída
  const s = g.snakes[0];
  if (g.free) {
    const len = Math.max(6, s.len);
    for (let k = 0; k < 4 && !s.alive; k++) fRespawn(g, s, false);
    if (!s.alive) fPlace(s, FW / 2, FH / 2, -Math.PI / 2, 6);
    s.len = len; s.ghost = 3000; s.boost = false; g.cam.x = s.x; g.cam.y = s.y;
  } else { s.alive = true; s.q = []; buildGrids(g); g.fx.ghost = Math.max(g.fx.ghost || 0, 4000); }
  g.cause = ''; g.hit = null; g.replay = null; g.state = 'countdown'; g.cd = 1500;
  toast('De volta! Custou ' + fmt(cost) + ' moedas.', 'check'); Snd.level && Snd.level();
}
function onGameOver(g) {
  if (g.duel) { duelOver(g); return; }
  const fuga = g.cause === 'fuga'; // Fugitivo: aguentou até o fim da fase
  $('#oagain').lastChild.textContent = fuga ? 'Próxima fase' : g.fug ? 'Tentar de novo' : 'Jogar de novo'; $('#oagain use').setAttribute('href', fuga ? '#i-play' : '#i-restart');
  const sc = Math.round(g.score), m = g.mode, secs = g.fug ? Math.floor(Math.min(g.deathT, g.limit) / 1000 + 0.001) : Math.round(g.time / 1000), st = S.stats;
  if (g.royale && g.cause === 'vitoria') st.wins = num(st.wins) + 1; st.bosses = num(st.bosses) + (g.bossKills || 0); st.chests = num(st.chests) + (g.chests || 0); if (g.net) st.online = num(st.online) + 1;
  st.games++; st.fruits += g.fruits; st.gems += g.gems; st.powers += g.powers; st.kills += g.kills; st.time += secs;
  st.maxLen = Math.max(st.maxLen, g.maxLen); st.maxScore = Math.max(st.maxScore, sc); st.maxCombo = Math.max(st.maxCombo, g.maxCombo);
  if (m === 'arena') st.maxKills = Math.max(st.maxKills, g.kills);
  if (m === 'tempo') st.maxTempo = Math.max(st.maxTempo, g.fruits);
  if (g.free) st.maxFree = Math.max(st.maxFree || 0, g.maxLen);
  if (m !== 'zen' && m !== 'tempo') st.maxSurvive = Math.max(st.maxSurvive, secs);
  if (!st.modes.includes(m)) st.modes.push(m);
  const prev = S.best[m] || 0, rec = sc > prev;
  if (rec) S.best[m] = sc;
  const entry = { n: S.nick, s: sc, l: g.maxLen, d: g.speed, t: Date.now() };
  let pos = -1;
  if (sc > 0) { const list = (S.scores[m] || []).concat([entry]).sort((a, b) => b.s - a.s).slice(0, 10); S.scores[m] = list; pos = list.indexOf(entry); }
  const coins = Math.floor(Math.sqrt(clamp(num(sc), 0, 1e7)) / 2) + g.gems * 2 + (g.net ? 0 : g.kills * 2) + (fuga ? g.fug.bonus : 0); // cada cobra derrubada vale 2 moedas // moedas crescem devagar com a pontuação: 2.500 pontos dão 25, 10 mil dão 50, 40 mil dão 100
  S.coins += coins;
  dailyAfterGame(g, sc, secs);
  addXp(Math.min(600, sc / 25 + secs / 3 + g.kills * 6 + g.fruits)); passGain(Math.min(PASS_MAX, sc / 25 + secs / 3 + g.kills * 6 + g.fruits));
  if (g.free && !g.net) st.maxKillsFree = Math.max(num(st.maxKillsFree), g.kills);
  checkUnlocks();
  save(); updateCoins();
  if (sc > 0 && !modeById(m).noRank) Cloud.submit(m, entry);
  const why = { parede: 'Bateu na parede', muro: 'Bateu no muro', rabo: 'Mordeu o próprio rabo', cobra: g.killerName ? 'Bateu na ' + g.killerName : 'Bateu em outra cobra', pedra: 'Bateu numa pedra', tempo: g.mode === 'tesouro' ? 'Acabaram os 2 minutos' : 'O relógio chegou a zero', fim: g.net ? 'Você saiu da sala' : 'Partida zen encerrada', zona: 'A zona te pegou', vitoria: 'Você foi a última cobra viva!', fuga: g.fug ? 'Fase ' + g.fug.n + ' completa: você aguentou ' + durTxt(g.fug.t) : '' }[g.cause] || '';
  const placeTxt = g.fug && !fuga ? '. ' + faltaTxt(Math.max(1, g.fug.t - secs)) : g.royale && g.place > 1 ? ' · ' + g.place + 'º lugar de ' + g.snakes.length : '';
  $('#otitle').textContent = fuga ? 'Você escapou!' : g.cause === 'vitoria' ? 'Vitória!' : g.cause === 'tempo' ? 'Tempo esgotado!' : g.cause === 'fim' ? 'Boa partida!' : 'Fim de jogo';
  $('#owhy').textContent = why + placeTxt;
  $('#orec').innerHTML = rec && sc > 0 ? '<span class="rec">Novo recorde!</span>' : prev ? `<p class="why">Recorde: ${fmt(prev)}</p>` : '';
  const cells = [['Tamanho', g.maxLen], ['Frutas', g.fruits + g.gems], ['Tempo', mmss(secs)], ['Combo máx.', '×' + g.maxCombo]];
  if (m === 'arena' || g.free) cells[3] = ['Derrotadas', g.kills];
  if (g.mode === 'tesouro') cells[1] = ['Baús', g.chests];
  $('#ostats').innerHTML = cells.map(([a, b]) => `<div><b>${esc(String(b))}</b><span>${a}</span></div>`).join('');
  $('#oearn').innerHTML = `<i class="coin"></i><span>+<span id="ocoins">0</span> moedas</span>${fuga ? `<small>${g.fug.bonus} pela fase</small>` : pos >= 0 && !rankOn() ? `<small>${pos + 1}º nos seus recordes</small>` : ''}`;
  $('#ocopy').dataset.txt = fuga ? `Escapei na fase ${g.fug.n} do Fugitivo do Snake.ON: ${durTxt(g.fug.t)} com todas as cobras atrás de mim!` : g.fug ? `Aguentei ${mmss(secs)} na fase ${g.fug.n} do Fugitivo do Snake.ON, com todas as cobras atrás de mim!` : `Fiz ${fmt(sc)} pontos no modo ${modeById(m).name} do Snake.ON, com uma cobra de tamanho ${g.maxLen}!`;
  const t0 = performance.now(), run = ++overAnim;
  let lastC = 0;
  const step = T => {
    if (run !== overAnim) return;
    const k = Math.min(1, (T - t0) / 750), e = 1 - Math.pow(1 - k, 3), cv0 = Math.round(coins * e);
    $('#oscore').textContent = fmt(sc * e); $('#ocoins').textContent = fmt(cv0);
    if (cv0 !== lastC && k > 0.2 && Math.random() < 0.5) Snd.coin(); lastC = cv0;
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
  rankFim(g, sc); openModal('mover');
  if (fuga || (rec && sc > 0)) { setTimeout(() => Snd.record(), 300); confetti($('#mover .box')); }
  setTimeout(checkAch, 500);
}
function updateHud(dt) {
  const g = G;
  shownScore += (g.score - shownScore) * Math.min(1, dt * 0.012);
  if (Math.abs(g.score - shownScore) < 1) shownScore = g.score;
  if (g.fug) { // Fugitivo: o número grande é o tempo que falta, e a barra mostra o quanto já foi
    const s = Math.ceil(g.timeLeft / 1000), pt = Math.round(clamp(1 - g.timeLeft / g.limit, 0, 1) * 200) / 2;
    if (HC.fugs !== s) { HC.fugs = s; setText('hscore', mmss(s)); $('#hscore').classList.toggle('low', s <= 10); if (s <= 10 && s > 0 && g.state === 'play') bump('hscore'); }
    if (HC.fugp !== pt) { HC.fugp = pt; $('#fbar').firstChild.style.width = pt + '%'; }
  } else setText('hscore', g.duel ? g.snakes[0].body.length + ' × ' + g.snakes[1].body.length : fmt(shownScore));
  setText('hlen', String(g.snakes[0].body.length));
  { const kw = $('#hkillw'), show = !!(g.free && !g.duel && !g.zen); if (kw.hidden === show) kw.hidden = !show; if (show) setText('hkill', String(g.kills || 0)); }
  if (g.free && !g.duel) { const tb = Math.round(clamp((g.snakes[0].len - 6) / 24, 0, 1) * 20); if (tb !== lastTb) { lastTb = tb; const bt = $('#bturbo'); bt.style.setProperty('--tb', String(tb / 20)); bt.classList.toggle('empty', tb === 0 && g.snakes[0].len <= 6); } } // medidor do turbo
  const md = modeById(g.mode);
  if (g.fug) { const iv = g.inv.dash + '' + g.inv.freeze + g.inv.bomb; if (iv !== lastInv) { lastInv = iv; for (const bt of $$('#pwbar button')) { const n = g.inv[bt.dataset.p] || 0; bt.querySelector('i').textContent = n; bt.classList.toggle('off', !n); } } }
  setText('hmode', g.fug ? 'Fase ' + g.fug.n + ' · ' + fmt(shownScore) + ' pts' : g.net === 'host' && NET.srv ? 'Servidor · sala ' + NET.code : g.net === 'client' && NET.down ? 'Online · reconectando...' : g.duel ? 'Duelo · rodadas ' + DUEL[0] + ' × ' + DUEL[1] : md.speedUp && (g.level || 1) > 1 ? md.name + ' · Nível ' + g.level : md.name + ' · ' + SPEEDS[g.speed].name);
  setText('hbest', fmt(Math.max(S.best[g.mode] || 0, Math.round(g.score))));
  const tb = $('#tbar');
  if (tb) {
    const s = Math.ceil(g.timeLeft / 1000);
    tb.firstChild.style.width = Math.min(100, g.timeLeft / 600) + '%';
    tb.classList.toggle('low', g.timeLeft < 10000);
    setText('tsec', s + 's');
  }
  const hc = $('#hcombo');
  if (hc) {
    const on = g.combo > 1 && g.state !== 'over';
    if (hc.hidden === on) hc.hidden = !on;
    if (on) { setText('hcombo', 'Combo ×' + g.combo); const k = Math.round(clamp(1 - (g.time - g.lastEat) / comboWindow(g), 0, 1) * 100); hc.style.background = `linear-gradient(90deg,#ff4d5e ${k}%,rgba(255,77,94,.38) ${k}%)`; }
  }
  const pw = Object.keys(g.fx).filter(k => g.fx[k] > 0).map(k => k + ':' + Math.ceil(g.fx[k] / 1000)).join(',');
  if (pw !== lastSecs) {
    lastSecs = pw;
    $('#hpw').innerHTML = pw ? pw.split(',').map(x => { const [k, v] = x.split(':'); return `<span class="pill"><i style="background:${ITEM_INFO[k].col}"></i>${ITEM_INFO[k].name} ${v}s</span>`; }).join('') : '';
  }
  const ha = $('#harena');
  if (ha) {
    const rows = g.snakes.filter(s => s.alive).map(s => ({ col: skinById(s.skin).body[0], l: s.body.length, me: !s.bot && !g.duel })).sort((a, b) => g.duel ? 0 : b.l - a.l);
    const key = rows.map(r => r.col + r.l + r.me).join();
    if (key !== lastArena) { lastArena = key; ha.innerHTML = rows.map(r => `<span class="pill mini${r.me ? ' me' : ''}"><i style="background:${r.col}"></i>${r.l}</span>`).join(''); }
  }
  const cd = $('#cd');
  if (g.state === 'countdown') { cd.style.display = 'block'; cd.textContent = String(Math.max(1, Math.ceil(g.cd / 500))); }
  else if (cd.style.display !== 'none') cd.style.display = 'none';
}

/* ---------- controles ---------- */
function inputDir(d, pi) {
  const g = G; if (!g || g.free) return;
  const p = g.snakes[pi || 0]; if (!p) return;
  if (!p.alive) return;
  if (g.state === 'ready') {
    if (d === OPP(p.dir)) { p.body.reverse(); p.prev = p.body.slice(); }
    p.dir = d; p.q = []; beginPlay(); Hap.buzz(8); return;
  }
  if (g.state !== 'play' && g.state !== 'countdown') return;
  if (g.state === 'play' && !p.q.length && d !== p.dir && d !== OPP(p.dir) && g.acc < curInterval(g) * 0.35 && tryRetroTurn(g, p, d)) { Hap.buzz(6); return; }
  const last = p.q.length ? p.q[p.q.length - 1] : p.dir;
  if (d === last || d === OPP(last)) return;
  if (p.q.length < 3) { p.q.push(d); Hap.buzz(6); }
}
function turnRel(k) { const g = G; if (!g || g.free) return; const p = g.snakes[0]; const last = p.q.length ? p.q[p.q.length - 1] : p.dir; inputDir((last + k + 4) % 4); }
let SW = null, JOY = null, TAPT = 0, TAPX = 0, TAPY = 0, TB = false, DP = null, DPL = null;
const KD = new Set();
function playing() { return G && (G.state === 'play' || G.state === 'ready' || G.state === 'countdown'); }
const joyR = () => clamp(Math.min(W, H) * 0.13, 44, 70);
let MB = false;
addEventListener('pointerup', e => { if (MB && e.pointerType === 'mouse') { MB = false; freeBoost(); } });
function freeBoost() { if (!G || !G.free) return; G.snakes[0].boost = !!(TB || MB || KD.has(' ') || KD.has('Shift') || (JOY && ((edgeT() && JOY.far) || JOY.dbl)) || (SW && SW.dbl) || (STK && STK.far)); }
let MOUSE = matchMedia('(hover:hover) and (pointer:fine)').matches; document.body.classList.toggle('mouse', MOUSE); // PC: jogando com o mouse, o joystick e o botão de turbo da tela só atrapalham; qualquer toque traz os dois de volta
for (const n of ['pointerdown', 'pointermove']) addEventListener(n, e => { const m = e.pointerType === 'mouse' && matchMedia('(hover:hover) and (pointer:fine)').matches; if (m !== MOUSE) { MOUSE = m; document.body.classList.toggle('mouse', m); } }, { passive: true, capture: true });
// turbo ao empurrar o joystick até o fim: só se a pessoa ligar nos Ajustes (no Duelo vale sempre, pois não há botão)
function edgeT() { return !!(S.set.edget || (G && G.duel)); }
function freeStart() { if (G && G.free && G.state === 'ready') { beginPlay(); Hap.buzz(8); } }
function followAim(x, y) { const p = G.snakes[0]; if (p.hx === undefined) return; const dx = x - p.hx, dy = y - p.hy; if (dx * dx + dy * dy > 64) p.tgt = Math.atan2(dy, dx); }
function releaseInputs() { MB = false; JOY = null; SW = null; TB = false; KD.clear(); $('#bturbo').classList.remove('on'); stickReset(); stick2Reset(); freeBoost(); }
let semToque = 0; // o toque que pula o replay não pode acertar o botão que aparece embaixo do dedo (reviver gasta moedas)
addEventListener('click', e => { if (performance.now() < semToque) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);
addEventListener('pointerdown', e => {
  Snd.init();
  if (G && G.state === 'replay' && !e.target.closest('button,.modal.on')) { semToque = performance.now() + 400; replayEnd(G); return; }
  if (e.pointerType === 'mouse' && e.button !== 0) return; // botão direito e do meio não guiam nem ligam o turbo
  if (e.pointerType === 'mouse' && G && G.free && !G.duel && playing() && !e.target.closest('button,.modal.on,.scr.on,#dpad,#gbar,.stk,#react')) { // PC: clique segurado é o turbo
    const Q = lp(e); freeStart(); MB = true; followAim(Q.x, Q.y); freeBoost(); return;
  }
  if (!playing() || e.target.closest('button,.modal.on,.scr.on,#dpad,#gbar,.stk,#react') || stickOn()) return;
  const P = lp(e), dbl = performance.now() - TAPT < 330 && Math.hypot(P.x - TAPX, P.y - TAPY) < 70;
  if (G.free) {
    freeStart();
    if (S.set.fctl === 'follow') { SW = { id: e.pointerId, follow: true, dbl }; followAim(P.x, P.y); }
    else JOY = { id: e.pointerId, ox: P.x, oy: P.y, x: P.x, y: P.y, far: false, dbl, sent: -1 };
    freeBoost(); return;
  }
  if (S.set.ctrl === 'joy') { JOY = { id: e.pointerId, ox: P.x, oy: P.y, x: P.x, y: P.y, sent: -1 }; return; }
  SW = { id: e.pointerId, x: P.x, y: P.y, moved: false };
}, { passive: true });
addEventListener('pointermove', e => {
  if (!G) return;
  if (e.pointerType === 'mouse' && G.free && !G.duel && G.state === 'play' && !JOY && !STK && !SW) { // PC: a cobra segue o ponteiro do mouse
    if (e.target.closest && e.target.closest('.modal.on,button,#pwbar,#gbar,#hud,.stk')) return; // ponteiro em cima de um botão: a cobra segue reta, não vira para o botão
    if (G.fug) { const bar = $('#pwbar').getBoundingClientRect(); if (e.clientX > bar.left - 46 && e.clientX < bar.right + 46 && e.clientY > bar.top - 30 && e.clientY < bar.bottom + 30) return; } // nem ao chegar perto dos botões de poder
    const Q = lp(e); followAim(Q.x, Q.y); return;
  }
  if (JOY && e.pointerId === JOY.id) {
    const P = lp(e); JOY.x = P.x; JOY.y = P.y;
    let dx = JOY.x - JOY.ox, dy = JOY.y - JOY.oy, m = Math.hypot(dx, dy);
    const R = joyR(), lim = G.free ? R * 1.7 : R;
    if (m > lim) { JOY.ox += dx / m * (m - lim); JOY.oy += dy / m * (m - lim); dx = JOY.x - JOY.ox; dy = JOY.y - JOY.oy; m = lim; }
    if (G.free) {
      if (m > 6) G.snakes[0].tgt = Math.atan2(dy, dx);
      const far = m > R * 1.3;
      if (far !== JOY.far) { JOY.far = far; if (far && edgeT()) Hap.buzz(12); }
      freeBoost();
    } else if (m > Math.max(12, R * 0.28)) {
      const ax = Math.abs(dx), ay = Math.abs(dy), d = ax > ay ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0);
      if (d !== JOY.sent && Math.max(ax, ay) > Math.min(ax, ay) * 1.15) { JOY.sent = d; inputDir(d); }
    }
    return;
  }
  if (!SW || e.pointerId !== SW.id) return;
  const P = lp(e);
  if (SW.follow) { followAim(P.x, P.y); return; }
  if (S.set.ctrl === 'tap') return;
  const dx = P.x - SW.x, dy = P.y - SW.y, ax = Math.abs(dx), ay = Math.abs(dy), th = SENS[S.set.sens] || 12;
  const major = Math.max(ax, ay), minor = Math.min(ax, ay), d = ax > ay ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0);
  if (SW.n) {
    // já virou neste gesto: o fim do deslize costuma fazer um arco e virava a cobra para o lado errado,
    // então a próxima curva só vale com um trecho longo e reto noutra direção
    if (d === SW.last) { if (major > th) { SW.x = P.x; SW.y = P.y; } return; }
    if (major < th * 2.4 || major < minor * 1.8 || performance.now() - SW.t < 110) return;
  } else if (major < th || (major < th * 2.5 && major < minor * 1.3)) return; // diagonal: espera o dedo decidir
  inputDir(d);
  SW.n = (SW.n || 0) + 1; SW.last = d; SW.t = performance.now();
  SW.x = P.x; SW.y = P.y; SW.moved = true;
}, { passive: true });
function endPointer(e) {
  const P = lp(e);
  if (JOY && e.pointerId === JOY.id) {
    const tap = Math.hypot(JOY.x - JOY.ox, JOY.y - JOY.oy) < 10 && JOY.sent < 0;
    JOY = null;
    TAPT = performance.now(); TAPX = P.x; TAPY = P.y;
    if (G && !G.free && tap && G.state === 'ready') inputDir(G.snakes[0].dir);
    freeBoost(); return;
  }
  if (!SW || e.pointerId !== SW.id) return;
  const s = SW; SW = null;
  TAPT = performance.now(); TAPX = P.x; TAPY = P.y;
  if (s.follow) { freeBoost(); return; }
  if (s.moved || !G || e.type === 'pointercancel') return;
  if (G.state === 'ready') { inputDir(G.snakes[0].dir); return; }
  if (S.set.ctrl === 'tap') turnRel(P.x < W / 2 ? -1 : 1);
}
addEventListener('pointerup', endPointer);
addEventListener('pointercancel', endPointer);
addEventListener('touchend', () => Snd.init(), { passive: true });
addEventListener('click', () => Snd.init(), true);
document.addEventListener('touchmove', e => { if (G && document.body.classList.contains('playing') && !e.target.closest('.modal.on')) e.preventDefault(); }, { passive: false });
function drawJoy() {
  if (!JOY || !G) return;
  const R = joyR(), dx = JOY.x - JOY.ox, dy = JOY.y - JOY.oy, m = Math.hypot(dx, dy), lim = G.free ? R * 1.3 : R;
  const k = m > lim ? lim / m : 1, kx = JOY.ox + dx * k, ky = JOY.oy + dy * k, boost = G.free && ((edgeT() && JOY.far) || JOY.dbl);
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,.16)'; ctx.beginPath(); ctx.arc(JOY.ox, JOY.oy, R, 0, 6.283); ctx.fill();
  ctx.strokeStyle = boost ? 'rgba(255,211,77,.95)' : 'rgba(255,255,255,.55)'; ctx.lineWidth = 3; ctx.stroke();
  if (G.free) { ctx.setLineDash([6, 8]); ctx.strokeStyle = boost ? 'rgba(255,211,77,.9)' : 'rgba(255,255,255,.3)'; ctx.beginPath(); ctx.arc(JOY.ox, JOY.oy, R * 1.3, 0, 6.283); ctx.stroke(); ctx.setLineDash([]); }
  ctx.fillStyle = boost ? '#ffd34d' : 'rgba(255,255,255,.9)'; ctx.beginPath(); ctx.arc(kx, ky, R * 0.42, 0, 6.283); ctx.fill();
  ctx.restore();
}
// joystick fixo no canto: a direção vem da posição da bolinha em relação ao centro da base
const stick = $('#stick'), knob = stick.querySelector('.sk'), SK = { cx: 0, cy: 0, r: 64 };
let STK = null;
function stickOn() { return !!G && stickWanted(!!G.free); }
function layoutStick() {
  const on = stickOn();
  stick.classList.toggle('on', on); document.body.classList.toggle('stickon', on);
  stick.classList.toggle('free', !!(G && G.free));
  const two = !!(G && G.duel);
  stick2.classList.toggle('on', two); stick2.classList.toggle('free', !!(G && G.free));
  if (two) {
    const g2 = stickGeom2(), pad2 = 24, kd2 = Math.round(g2.r * 0.92);
    SK2.r = g2.r; SK2.cx = g2.cx; SK2.cy = g2.cy;
    stick2.style.left = Math.round(g2.cx - g2.r - pad2) + 'px'; stick2.style.top = Math.round(g2.cy - g2.r - pad2) + 'px';
    stick2.style.width = stick2.style.height = (2 * (g2.r + pad2)) + 'px'; stick2.style.setProperty('--pad', pad2 + 'px');
    knob2.style.width = knob2.style.height = kd2 + 'px'; knob2.style.margin = (-kd2 / 2) + 'px 0 0 ' + (-kd2 / 2) + 'px';
  } else stick2Reset();
  if (!on) { stickReset(); return; }
  const g = stickGeom(), r = g.r, pad = 24, kd = Math.round(r * 0.92);
  SK.r = r; SK.cx = g.cx; SK.cy = g.cy;
  // pausa e turbo vão para o lado oposto ao do joystick
  const side = two && LAND ? 'c' : !LAND && Math.abs(g.cx - W / 2) < W * 0.12 ? 'c' : g.cx < W / 2 ? 'l' : 'r', bc = document.body.classList;
  bc.toggle('stk-l', side === 'l'); bc.toggle('stk-r', side === 'r'); bc.toggle('stk-c', side === 'c');
  stick.style.left = Math.round(SK.cx - r - pad) + 'px'; stick.style.top = Math.round(SK.cy - r - pad) + 'px';
  stick.style.width = stick.style.height = (2 * (r + pad)) + 'px'; stick.style.setProperty('--pad', pad + 'px');
  knob.style.width = knob.style.height = kd + 'px'; knob.style.margin = (-kd / 2) + 'px 0 0 ' + (-kd / 2) + 'px';
}
function stickArrow(d) { stick.querySelectorAll('.sb i').forEach((el, i) => el.classList.toggle('on', i === d)); }
function stickReset() { STK = null; stick.classList.remove('act', 'far'); knob.style.transform = ''; stickArrow(-1); }
function stickMove(e) {
  const P = lp(e), dx = P.x - SK.cx, dy = P.y - SK.cy, m = Math.hypot(dx, dy), R = SK.r, lim = R * 0.62, k = m > lim ? lim / m : 1;
  knob.style.transform = 'translate(' + (dx * k).toFixed(1) + 'px,' + (dy * k).toFixed(1) + 'px)';
  const dz = (JSENS[S.set.jsens] || JSENS.media).dz;
  if (G.free) {
    if (m > R * dz * 0.7) G.snakes[0].tgt = Math.atan2(dy, dx);
    const far = edgeT() && m > R * (STK.far ? 1.15 : 1.35); // folga para o turbo não ligar e desligar na borda
    if (far !== STK.far) { STK.far = far; stick.classList.toggle('far', far); if (far) Hap.buzz(12); }
    freeBoost();
  } else if (m > R * dz) {
    const ax = Math.abs(dx), ay = Math.abs(dy), d = ax > ay ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0);
    // trocar de direção pede um pouco mais de certeza do que manter a atual, para a diagonal não ficar tremendo
    if (d !== STK.dir && Math.max(ax, ay) > Math.min(ax, ay) * 1.18) { STK.dir = d; STK.sent = d; stickArrow(d); inputDir(d); }
  } else if (m < R * dz * 0.6 && STK.dir >= 0) { STK.dir = -1; stickArrow(-1); }
}
// a direção segurada no joystick continua valendo: se a curva não coube na hora, entra assim que puder
function stickHold() {
  if (!G || G.free || G.state !== 'play') return;
  for (const [k, pi] of [[STK, 0], [STK2, 1]]) {
    if (!k || !(k.dir >= 0)) continue;
    const p = G.snakes[pi];
    if (p && p.alive && !p.q.length && k.dir !== p.dir && k.dir !== OPP(p.dir)) inputDir(k.dir, pi);
  }
}
// Duelo: joystick do jogador 2. Em pé, ele segura o celular pelo outro lado, então as direções dele são invertidas
const stick2 = $('#stick2'), knob2 = stick2.querySelector('.sk'), SK2 = { cx: 0, cy: 0, r: 64 };
let STK2 = null;
function stick2Reset() { STK2 = null; if (G && G.free && G.duel && G.snakes[1]) G.snakes[1].boost = false; stick2.classList.remove('act', 'far'); knob2.style.transform = ''; stick2.querySelectorAll('.sb i').forEach(el => el.classList.remove('on')); }
function stick2Move(e) {
  const P = lp(e), dx = P.x - SK2.cx, dy = P.y - SK2.cy, m = Math.hypot(dx, dy), R = SK2.r, lim = R * 0.62, k = m > lim ? lim / m : 1;
  knob2.style.transform = 'translate(' + (dx * k).toFixed(1) + 'px,' + (dy * k).toFixed(1) + 'px)';
  const dz = (JSENS[S.set.jsens] || JSENS.media).dz;
  if (G.free) { // 360°: a cobra vai para onde o joystick aponta na tela; no fim do curso, turbo
    const q = G.snakes[1]; if (!q) return;
    if (m > R * dz * 0.7) q.tgt = Math.atan2(dy, dx);
    const far = m > R * (STK2.far ? 1.15 : 1.35);
    if (far !== STK2.far) { STK2.far = far; stick2.classList.toggle('far', far); if (far) Hap.buzz(12); }
    q.boost = far; return;
  }
  if (m > R * dz) {
    const ax = Math.abs(dx), ay = Math.abs(dy); let d = ax > ay ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0);
    if (!LAND) d = OPP(d);
    if (d !== STK2.dir && Math.max(ax, ay) > Math.min(ax, ay) * 1.18) { STK2.dir = d; STK2.sent = d; stick2.querySelectorAll('.sb i').forEach((el, i) => el.classList.toggle('on', i === (LAND ? d : OPP(d)))); inputDir(d, 1); }
  } else if (m < R * dz * 0.6) STK2.dir = -1;
}
stick2.addEventListener('pointerdown', e => {
  e.preventDefault(); Snd.init();
  if (!G || !G.duel || !playing()) return;
  STK2 = { id: e.pointerId, sent: -1, dir: -1, far: false };
  try { stick2.setPointerCapture(e.pointerId); } catch (er) { }
  stick2.classList.add('act'); if (G.free) freeStart(); stick2Move(e);
});
stick2.addEventListener('pointermove', e => { if (STK2 && e.pointerId === STK2.id && G) stick2Move(e); });
for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) stick2.addEventListener(ev, e => { if (STK2 && e.pointerId === STK2.id) stick2Reset(); });
stick.addEventListener('pointerdown', e => {
  e.preventDefault(); Snd.init();
  if (JE) { // ajustando: o joystick vai junto com o dedo
    const P = lp(e); JE.drag = { id: e.pointerId, ox: P.x - SK.cx, oy: P.y - SK.cy };
    try { stick.setPointerCapture(e.pointerId); } catch (er) { }
    stick.classList.add('act'); return;
  }
  if (!G || !playing()) return;
  STK = { id: e.pointerId, sent: -1, dir: -1, far: false };
  try { stick.setPointerCapture(e.pointerId); } catch (er) { }
  stick.classList.add('act'); stick.classList.remove('hintme');
  if (G.free) freeStart();
  stickMove(e);
});
stick.addEventListener('pointermove', e => {
  if (JE) { if (JE.drag && e.pointerId === JE.drag.id) { const P = lp(e); moveStickTo(P.x - JE.drag.ox, P.y - JE.drag.oy); } return; }
  if (STK && e.pointerId === STK.id && G) stickMove(e);
});
const stickEnd = e => {
  if (JE) { if (JE.drag && e.pointerId === JE.drag.id) { JE.drag = null; stick.classList.remove('act'); layout(); boardKey = ''; save(); } return; }
  if (!STK || e.pointerId !== STK.id) return;
  const tap = STK.sent < 0; stickReset();
  if (G && !G.free && tap && G.state === 'ready') inputDir(G.snakes[0].dir); // toque sem arrastar: começa reto
  freeBoost();
};
for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) stick.addEventListener(ev, stickEnd);
// ajuste do joystick: arrastar para qualquer lugar e escolher o tamanho, vendo o tabuleiro
let JE = null;
function moveStickTo(cx, cy) {
  const [x, y] = stickClamp(cx, cy, SK.r);
  if (LAND) { S.set.jlx = +(x / W).toFixed(4); S.set.jly = +(y / H).toFixed(4); } else { S.set.jpx = +(x / W).toFixed(4); S.set.jpy = +(y / H).toFixed(4); }
  layoutStick();
  cancelAnimationFrame(JE.raf); JE.raf = requestAnimationFrame(() => { layout(); boardKey = ''; });
}
function syncStickEditor() {
  for (const b of $$('#jsz button')) b.setAttribute('aria-pressed', Math.abs(+b.dataset.v - (S.set.jsz || 1)) < 0.01);
  $('#jeside').textContent = LAND ? 'Vale para a tela deitada.' : 'Vale para a tela em pé.';
}
function openStickEditor(from) {
  if (!G || !stickOn()) return;
  JE = { from, drag: null, raf: 0 };
  closeModal('mpause'); showHint(false); releaseInputs();
  document.body.classList.add('jediting'); $('#jedit').hidden = false;
  syncStickEditor();
}
function closeStickEditor() {
  if (!JE) return;
  const from = JE.from; JE = null;
  document.body.classList.remove('jediting'); $('#jedit').hidden = true; stick.classList.remove('act');
  save(); layout(); boardKey = '';
  if (!G) return;
  if (from === 'set' && G.state === 'paused') { G.state = 'ready'; showHint(true); }
  else if (G.state === 'paused') openModal('mpause');
}
for (const b of $$('#jsz button')) b.addEventListener('click', () => { S.set.jsz = +b.dataset.v; Snd.click(); layoutStick(); layout(); boardKey = ''; save(); syncStickEditor(); });
$('#jreset').onclick = () => { Snd.click(); if (LAND) S.set.jlx = S.set.jly = -1; else S.set.jpx = S.set.jpy = -1; S.set.jsz = 1; layoutStick(); layout(); boardKey = ''; save(); syncStickEditor(); };
$('#jdone').onclick = () => { Snd.click(); closeStickEditor(); };
$('#pstick').onclick = () => { Snd.click(); openStickEditor('pause'); };
// setas: dá para deslizar o dedo de uma seta para outra sem soltar
const dpad = $('#dpad');
dpad.addEventListener('pointerdown', e => {
  e.preventDefault(); Snd.init();
  DP = e.pointerId; try { dpad.setPointerCapture(e.pointerId); } catch (er) { }
  const b = e.target.closest('[data-d]');
  if (b) { DPL = b; b.classList.add('on'); inputDir(+b.dataset.d); }
});
dpad.addEventListener('pointermove', e => {
  if (e.pointerId !== DP) return;
  const el = document.elementFromPoint(e.clientX, e.clientY), b = el && el.closest ? el.closest('#dpad [data-d]') : null;
  if (b && b !== DPL) { if (DPL) DPL.classList.remove('on'); DPL = b; b.classList.add('on'); inputDir(+b.dataset.d); }
});
const dpEnd = e => { if (e.pointerId !== DP) return; DP = null; if (DPL) DPL.classList.remove('on'); DPL = null; };
dpad.addEventListener('pointerup', dpEnd); dpad.addEventListener('pointercancel', dpEnd);
// turbo: segure o botão
const tbb = $('#bturbo');
tbb.addEventListener('pointerdown', e => { e.preventDefault(); Snd.init(); TB = true; tbb.classList.add('on'); try { tbb.setPointerCapture(e.pointerId); } catch (er) { } freeStart(); freeBoost(); });
const tbEnd = () => { TB = false; tbb.classList.remove('on'); freeBoost(); };
for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) tbb.addEventListener(ev, tbEnd);
$('#bpause2').onclick = () => { Snd.click(); pauseGame(); };
const KEYS = { ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3, w: 0, d: 1, s: 2, a: 3, W: 0, D: 1, S: 2, A: 3 };
const keyName = k => k.length === 1 && k !== ' ' ? k.toLowerCase() : k;
function freeKeys() {
  const p = G.snakes[0];
  if (G.duel) { // Duelo no PC: Jogador 1 no W A S D, Jogador 2 nas setas
    const eixo = (m, l, n, u) => [(KD.has(m) ? 1 : 0) - (KD.has(l) ? 1 : 0), (KD.has(n) ? 1 : 0) - (KD.has(u) ? 1 : 0)], a = eixo('d', 'a', 's', 'w'), b = eixo('ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp'), q = G.snakes[1];
    if (a[0] || a[1]) p.tgt = Math.atan2(a[1], a[0]);
    if (q) { if (b[0] || b[1]) q.tgt = Math.atan2(b[1], b[0]); q.boost = KD.has('Enter') || !!(STK2 && STK2.far); }
    freeBoost(); return;
  }
  const x = (KD.has('ArrowRight') || KD.has('d') ? 1 : 0) - (KD.has('ArrowLeft') || KD.has('a') ? 1 : 0);
  const y = (KD.has('ArrowDown') || KD.has('s') ? 1 : 0) - (KD.has('ArrowUp') || KD.has('w') ? 1 : 0);
  if (x || y) p.tgt = Math.atan2(y, x);
  freeBoost();
}
addEventListener('keydown', e => {
  if (e.target.closest && e.target.closest('input')) return;
  Snd.init();
  if (JE) { if (e.key === 'Escape' || e.key === 'Enter') { e.preventDefault(); closeStickEditor(); } return; }
  if (G) {
    if (e.key === 'Escape') { const t = ['mask', 'mhelp', 'mpod', 'mroom'].find(id => $('#' + id).classList.contains('on')); if (t) { e.preventDefault(); closeModal(t); return; } } // fecha primeiro o aviso que está por cima
    if (G.free && playing() && (e.key in KEYS || e.key === ' ' || e.key === 'Shift' || (G.duel && e.key === 'Enter'))) {
      if ($('.modal.on')) return; // com um aviso aberto, o teclado é dele
      e.preventDefault(); KD.add(keyName(e.key)); freeStart(); freeKeys();
      return;
    }
    if (e.key in KEYS && playing()) { e.preventDefault(); inputDir(KEYS[e.key], G.duel && e.key.startsWith('Arrow') ? 1 : 0); return; }
    if ((e.key === ' ' && !G.free) || e.key === 'p' || e.key === 'P' || e.key === 'Escape') {
      e.preventDefault();
      if (G.state === 'paused') resumeGame(); else if (playing()) pauseGame();
    }
    return;
  }
  if ($('.modal.on')) { if (e.key === 'Escape') { e.preventDefault(); goBack(); } return; } // o mesmo que o botão Voltar: no online, desiste de entrar na sala
  if (screen === 'menu') {
    if (e.key === 'ArrowLeft') stepMode(-1); else if (e.key === 'ArrowRight') stepMode(1);
    else if (e.key === 'Enter' && document.activeElement === document.body) startGame(S.mode);
  } else if (e.key === 'Escape') showScreen('menu');
});
addEventListener('blur', () => { if (G && (MB || KD.size)) releaseInputs(); }); // trocou de janela com uma tecla ou o clique segurado: solta tudo
addEventListener('keyup', e => { KD.delete(keyName(e.key)); if (G && G.free) freeKeys(); });
$('#bpause').onclick = () => { Snd.click(); pauseGame(); };
$('#bquit').onclick = () => { // X: sai da partida, depois de confirmar
  Snd.click(); if (!G) return;
  if (G.state === 'replay') { replayEnd(G); return; }
  if (G.state === 'over' || G.state === 'dying') { if (G.state === 'over') toMenu(); return; }
  const net = !!G.net; if (!net) pauseGame();
  ask('Sair da partida?', net ? 'Você sai da sala e volta para o menu.' : 'A partida acaba aqui e você volta para o menu. Os pontos desta partida não contam.', 'Sair', () => { closeAllModals(); if (G && G.net) netClose(); toMenu(); });
};
$('#presume').onclick = () => { Snd.click(); wantFull(); resumeGame(); };
$('#prestart').onclick = () => { Snd.click(); wantFull(); startGame(G ? G.mode : S.mode); };
$('#pmenu').onclick = () => { Snd.click(); toMenu(); };
$('#pend').onclick = () => { closeModal('mpause'); if (G) { G.state = 'play'; endGame(G, 'fim'); } };
$('#oagain').onclick = () => {
  Snd.click(); wantFull(); DUELKEEP = !!(G && G.duel && Math.max(DUEL[0], DUEL[1]) < 2);
  startGame(G ? G.mode : S.mode);
  if (G && G.free && !G.net && !G.duel && G.state === 'ready') { G.state = 'countdown'; G.cd = 1500; showHint(false); } // volta rápida: 3, 2, 1 e já
};
$('#omenu').onclick = () => { Snd.click(); toMenu(); };
$('#ocopy').onclick = () => { Snd.click(); mandar(($('#ocopy').dataset.txt || '') + ' ' + PAY_SITE.replace(/jogar\/$/, ''), 'Resultado copiado!', 'Não deu para copiar aqui.'); };
if (daPraEnviar()) for (const [q, t] of [['#ocopy', 'Enviar'], ['#roomcopy', 'Convidar']]) { const b = $(q); b.lastChild.textContent = t; b.querySelector('use').setAttribute('href', '#i-share'); }
// quem hospeda a sala continua calculando a partida com a janela escondida (o navegador para os quadros de desenho)
let hostW = null, hostLast = 0;
function hostTicker() {
  if (hostW) return;
  try {
    hostW = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),33)'], { type: 'text/javascript' })));
    hostW.onmessage = () => { if (!document.hidden || !G || G.net !== 'host' || G.state !== 'play') { hostLast = 0; return; } const T = performance.now(), dt = hostLast ? Math.min(50, T - hostLast) : 33; hostLast = T; updateFree(G, dt); };
  } catch (e) { hostW = null; }
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden && G && G.net === 'host') hostTicker();
  if (document.hidden) { if (G && (G.state === 'play' || G.state === 'countdown')) pauseGame(); releaseInputs(); Snd.suspend(); }
  else { Snd.resume(); if (NET.srv) netAwake(); }
});
let rzq = 0;
function onResize() { cancelAnimationFrame(rzq); rzq = requestAnimationFrame(() => { resize(); if (screen === 'menu' && !G) renderMenu(); else if (screen === 'skins') renderVisual(); }); }
addEventListener('resize', onResize);
// a moldura do jogo nunca rola: se o teclado do nome empurrar a página, ela volta ao lugar quando ele fecha
function unscroll() { const st = $('#stage'); if (st.scrollTop || st.scrollLeft) st.scrollTop = st.scrollLeft = 0; if (window.scrollX || window.scrollY) window.scrollTo(0, 0); }
$('#stage').addEventListener('scroll', unscroll, { passive: true });
document.addEventListener('focusout', () => setTimeout(unscroll, 60));
addEventListener('orientationchange', () => setTimeout(onResize, 80));
try { window.screen.orientation.addEventListener('change', onResize); } catch (e) { }
// tela cheia: só onde o aparelho deixa (o iPhone não deixa páginas, só vídeos); o botão some onde não dá
const NAT = window.NATFS || null; // aplicativo de PC: quem entra em tela cheia é a janela do programa
const FS = NAT ? {
  el: () => NAT.on ? document.documentElement : null,
  ok: () => true,
  enter() { return Promise.resolve().then(() => NAT.enter()).then(() => { NAT.on = true; return true; }, () => false); },
  exit() { return Promise.resolve().then(() => NAT.exit()).then(() => { NAT.on = false; }, () => { }); }
} : APP ? { el: () => null, ok: () => false, enter: () => Promise.resolve(false), exit: () => Promise.resolve() } : { // no aplicativo Android já é sempre tela cheia
  el: () => document.fullscreenElement || document.webkitFullscreenElement || null,
  ok: () => { const d = document.documentElement; return !!(document.fullscreenEnabled || document.webkitFullscreenEnabled) && !!(d.requestFullscreen || d.webkitRequestFullscreen); },
  enter() { const d = document.documentElement; try { const p = d.requestFullscreen ? d.requestFullscreen({ navigationUI: 'hide' }) : d.webkitRequestFullscreen(); return Promise.resolve(p).then(() => true, () => false); } catch (e) { return Promise.resolve(false); } },
  exit() { try { const p = document.exitFullscreen ? document.exitFullscreen() : document.webkitExitFullscreen(); return Promise.resolve(p).catch(() => { }); } catch (e) { return Promise.resolve(); } }
};
function syncFullBtn() {
  const b = $('#bfull'), on = !!FS.el();
  b.hidden = !FS.ok();
  b.setAttribute('aria-label', on ? 'Sair da tela cheia' : 'Tela cheia'); b.title = b.getAttribute('aria-label');
  b.querySelector('use').setAttribute('href', on ? '#i-fsoff' : '#i-fson');
}
function wantFull() { if (S.set.fs && FS.ok() && !FS.el()) FS.enter(); } // chamado dentro de um toque, como o navegador exige
$('#bfull').onclick = () => {
  Snd.init(); Snd.click();
  if (FS.el()) { S.set.fs = false; save(); FS.exit().then(() => { syncFullBtn(); onResize(); }); }
  else FS.enter().then(ok => { if (ok) { S.set.fs = true; save(); } else toast('A tela cheia não está disponível aqui.', 'fson'); syncFullBtn(); onResize(); });
};
$('#pwbar').addEventListener('pointerdown', e => { const bt = e.target.closest('button'); if (!bt || !G) return; e.preventDefault(); Snd.init(); freeStart(); if (!fUse(G, bt.dataset.p)) Hap.buzz(6); });
addEventListener('keydown', e => { if (G && G.fug && !e.repeat) { const k = { 1: 'dash', 2: 'freeze', 3: 'bomb', q: 'dash', e: 'freeze', r: 'bomb', Q: 'dash', E: 'freeze', R: 'bomb' }[e.key]; if (k) fUse(G, k); } });
addEventListener('contextmenu', e => { // jogando, o menu do botão direito (ou do toque demorado no celular) não aparece
  if (!G || !document.body.classList.contains('playing') || (e.target.closest && e.target.closest('input,textarea'))) return;
  e.preventDefault();
  if (MOUSE && G.fug && G.state === 'play') for (const k of ['dash', 'freeze', 'bomb']) if (fUse(G, k)) break; // PC: botão direito usa o primeiro poder que tiver. No toque não: segurar o joystick parado gastaria o poder
});
if (NAT) addEventListener('keydown', e => { if (e.key === 'F11') { e.preventDefault(); $('#bfull').click(); } }); // no aplicativo, F11 também troca
for (const ev of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(ev, () => { syncFullBtn(); onResize(); });
function flipOrient() { // botão do menu: deita ou põe em pé, voltando para Automática quando ela já dá o formato pedido
  const want = !LAND;
  S.set.orient = autoLand() === want ? 'auto' : want ? 'land' : 'port';
  save(); resize();
  if (screen === 'menu' && !G) renderMenu();
  if (screen === 'set') renderSettings();
  toast(want ? (VW < VH && COARSE ? 'Tela deitada. Vire o celular de lado.' : 'Tela deitada.') : 'Tela em pé.', want ? 'rotl' : 'rotp');
}

/* ---------- conta: progresso e ranking online (db do Claude) ---------- */
var Cloud = {
  db: null, user: null, uid: null, ready: false, loaded: false, canWrite: true, chain: Promise.resolve(), t: 0,
  async init() {
    try {
      if (!window.claude || typeof window.claude.use !== 'function') return;
      const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
      if (!db || !user) return;
      const uid = await user.id();
      if (!uid) return;
      this.db = db; this.user = user; this.uid = String(uid); this.ready = true;
      try { if ((await user.can('data.write')) === false) this.canWrite = false; } catch (e) { }
      await this.pull();
      if (screen === 'set') renderSettings();
      if (screen === 'rank' && rscope === 'tudo') loadOnline();
    } catch (e) { }
  },
  ref() { return this.db.doc('data/users/' + this.uid + '/save'); },
  async pull() {
    try {
      const snap = await timeout(this.ref().get(), 10000), before = JSON.stringify(S);
      const remote = snap.exists && snap.data() && snap.data().save && typeof snap.data().save === 'object' ? snap.data().save : null;
      if (remote) { const m = S.mode; S = mergeSave(S, remote); S.mode = m; } // o modo escolhido na tela não muda sozinho
      if (snap.exists || !(snap.metadata && snap.metadata.fromCache)) this.loaded = true;
      if (!this.loaded) return;
      if (S.recibos.length) await recibosLe(); fixSave();
      gravaSelado();
      if (JSON.stringify(S) !== before) refreshAfterSync();
      if (S.stats.games > 0 && JSON.stringify(S) !== JSON.stringify(remote)) this.queueSave();
    } catch (e) { }
  },
  queueSave() { if (!this.ready || !this.loaded || !this.canWrite) return; clearTimeout(this.t); this.t = setTimeout(() => this.push(), 1200); },
  push(now) {
    if (!this.ready || !this.loaded || !this.canWrite) return;
    clearTimeout(this.t);
    const body = { save: JSON.parse(JSON.stringify(S)), at: Date.now() };
    this.chain = this.chain.then(() => this.ref().set(body)).catch(e => { if (e && e.code === 'invalid_argument') this.canWrite = false; });
  },
  writeScore(mode, entry) {
    const ref = this.db.doc('scores/' + this.uid);
    this.chain = this.chain.then(async () => {
      const snap = await timeout(ref.get(), 10000);
      if (!snap.exists && snap.metadata && snap.metadata.fromCache) return;
      const d = snap.exists ? JSON.parse(JSON.stringify(snap.data() || {})) : {};
      const best = d.best && typeof d.best === 'object' ? d.best : {};
      const cur = best[mode];
      const better = entry && (!cur || typeof cur.s !== 'number' || entry.s > cur.s);
      if (!better && d.n === S.nick) return;
      if (!entry && !snap.exists) return;
      if (better) best[mode] = { s: entry.s, l: entry.l, d: entry.d, t: entry.t };
      await ref.set({ n: S.nick.slice(0, 16), k: S.skin, best, at: Date.now() });
    }).catch(e => { if (e && e.code === 'invalid_argument') this.canWrite = false; });
  },
  submit(mode, entry) { if (this.ready && this.canWrite) this.writeScore(mode, entry); },
  rename() { if (this.ready && this.canWrite) { clearTimeout(this.rt); this.rt = setTimeout(() => this.writeScore(S.mode, null), 800); } },
  async board(mode) {
    const qs = await timeout(this.db.collection('scores').get(), 10000), rows = [];
    for (const doc of qs.docs) {
      const d = doc.data() || {}, b = d.best && d.best[mode];
      if (b && typeof b.s === 'number' && isFinite(b.s)) rows.push({ id: doc.id, n: String(d.n || 'Jogador').slice(0, 16), s: Math.round(b.s), l: Math.round(Number(b.l) || 0), d: [0, 1, 2].includes(b.d) ? b.d : 1 });
    }
    rows.sort((a, b) => b.s - a.s);
    return { rows: rows.slice(0, 50), cached: !!(qs.metadata && qs.metadata.fromCache) };
  }
};
function applyPrefs() {
  document.body.classList.toggle('onehand', !!S.set.onehand);
  document.body.classList.toggle('lefty', S.set.hand === 'esq');
  if (G) { syncBars(); resize(); }
  else if (W) reorient();
}
function fixSave() {
  if (!S.owned.includes('custom')) S.owned.push('custom');
  if (!S.custom || typeof S.custom !== 'object') S.custom = { a: '#86e86e', b: '#38a94c', o: '#1c6a2c', p: 0 }; applyCustom();
  for (const k of ['vsfx', 'vmus']) if (!(typeof S.set[k] === 'number' && S.set[k] >= 0 && S.set[k] <= 1)) S.set[k] = 1;
  S.set.eco = !!S.set.eco; S.set.cb = !!S.set.cb;
  if (!Array.isArray(S.recibos)) S.recibos = []; if (!Array.isArray(S.gp)) S.gp = []; if (!Array.isArray(S.trails)) S.trails = ['none']; semRecibo();
  if (!SKINS.some(s => s.id === S.skin) || !hasIt({ k: 'sk', o: skinById(S.skin) })) S.skin = 'jardim';
  if (!THEMES.some(t => t.id === S.theme)) S.theme = 'jardim';
  if (!Array.isArray(S.themes)) S.themes = ['jardim'];
  if (!S.thv) { S.thv = 1; if (!S.themes.includes(S.theme)) S.themes.push(S.theme); } // cenários passaram a custar moedas: quem já usava um, fica com ele
  if (!S.themes.includes(S.theme) && !S.unl.includes(S.theme) && themeById(S.theme).price) S.theme = 'jardim';
  if (!Array.isArray(S.buys)) S.buys = [];
  if (!S.passe || typeof S.passe !== 'object') S.passe = { t: '', p: 0, got: [], h: {} }; if (S.passe.t && !PASSES.some(t => t.id === S.passe.t)) S.passe.t = '';
  if (!MODES.some(m => m.id === S.mode)) S.mode = 'livre';
  if (!Array.isArray(S.trails)) S.trails = ['none']; if (!S.trails.includes('none')) S.trails.push('none');
  if (!Array.isArray(S.unl)) S.unl = [];
  checkUnlocks(true); // o que já foi conquistado antes desta versão conta
  if (!hasIt({ k: 'th', o: themeById(S.theme) })) S.theme = 'jardim';
  if (!TRAILS.some(t => t.id === S.trail) || !hasIt({ k: 'tr', o: trailById(S.trail) })) S.trail = 'none';
  if (!S.daily || typeof S.daily !== 'object' || typeof S.daily.day !== 'string') S.daily = { day: '', p: {}, got: [], modes: [] };
  for (const k of ['got', 'modes']) if (!Array.isArray(S.daily[k])) S.daily[k] = []; if (!S.daily.p || typeof S.daily.p !== 'object') S.daily.p = {};
  if (![0, 1, 2].includes(S.speed)) S.speed = 1;
  if (!CTRL_NOTE[S.set.ctrl]) S.set.ctrl = 'swipe';
  if (!SENS[S.set.sens]) S.set.sens = 'media';
  if (S.set.fctl !== 'joy' && S.set.fctl !== 'follow') S.set.fctl = 'joy';
  if (S.set.hand !== 'dir' && S.set.hand !== 'esq') S.set.hand = 'dir';
  if (!['auto', 'port', 'land'].includes(S.set.orient)) S.set.orient = 'auto';
  for (const k of ['jpx', 'jpy', 'jlx', 'jly']) if (!(typeof S.set[k] === 'number' && S.set[k] <= 1 && (S.set[k] >= 0 || S.set[k] === -1))) S.set[k] = -1;
  if (![0.85, 1, 1.2].includes(S.set.jsz)) S.set.jsz = 1;
  if (!JSENS[S.set.jsens]) S.set.jsens = 'media';
  if (S.set.oside !== 'esq' && S.set.oside !== 'dir') S.set.oside = 'esq';
  if (typeof S.set.joyfix !== 'boolean') S.set.joyfix = true;
  S.set.cv = 2;
  if (!BOTK[S.set.bots]) S.set.bots = 'normal'; if (typeof S.set.bigboard !== 'boolean') S.set.bigboard = true;
  S.xp = Math.max(0, Math.floor(num(S.xp))); S.tut = !!S.tut || num(S.stats && S.stats.games) > 0;
  if (!S.streak || typeof S.streak !== 'object' || typeof S.streak.last !== 'string') S.streak = { n: 0, last: '' }; S.streak.n = Math.max(0, Math.floor(num(S.streak.n)));
  for (const id of ['jardim', 'oceano', 'fogo']) if (!S.owned.includes(id)) S.owned.push(id);
}
function refreshAfterSync() {
  updateCoins(); drawHouse(); boardKey = ''; applyPrefs();
  if (D) D.snakes[0].skin = S.skin;
  Snd.music(S.set.music);
  if (!G && screen) showScreen(screen);
}

function gameBpm(g) {
  const sp = SPEEDS[g.speed], m = modeById(g.mode);
  if (m.zen) return 92;
  const k = m.speedUp ? clamp((sp.start - baseInterval(g) / (m.bots ? 1.06 : 1)) / (sp.start - sp.min), 0, 1) : 0.45;
  return (104 + g.speed * 6 + k * 26) * (g.fx.slow > 0 ? 0.78 : 1);
}
/* ---------- laço principal ---------- */
let lastT = 0;
let ecoSkip = false, perfA = 0, perfN = 0;
function frame(T) {
  if (S.set.eco) { ecoSkip = !ecoSkip; if (ecoSkip) { requestAnimationFrame(frame); return; } }
  if (lastT && G && G.state === 'play' && !S.set.eco && PERFQ < 2) { // mede os quadros de verdade: se ficar lento por 2 segundos, alivia a imagem
    const raw = T - lastT; if (raw < 200) { perfA += raw; perfN++; }
    if (perfN >= 120) { if (perfA / perfN > 21.5) { PERFQ++; resize(); } perfA = perfN = 0; }
  }
  const dt = lastT ? Math.min(50, Math.max(0, T - lastT)) : 16;
  lastT = T;
  try {
    const g = G || D;
    stickHold();
    const gdt = G && G.state === 'dying' && G.cause !== 'tempo' && G.cause !== 'fim' && !REDUCED ? dt * 0.5 : dt; // batida em câmera lenta
    if (g) { if (g.free) updateFree(g, gdt); else update(g, gdt); animSnakes(G && G.replay ? G.replay.g : g, G && G.replay ? gdt * 0.55 : gdt); }
    if (G) {
      if (G.intro !== undefined && G.intro < 1) G.intro = Math.min(1, G.intro + dt / 320);
      if (!G.recShown && G.prevBest > 0 && G.score > G.prevBest && G.state === 'play') { G.recShown = true; fx('record', { g: G }); }
      Snd.setTempo(gameBpm(G));
    } else Snd.setTempo(108);
    if (G) emitTrail(G, dt);
    updAmbient(dt);
    updParts(dt);
    render(T, dt);
    if (G) updateHud(dt);
    if (!G && screen === 'menu') drawMascot(T, dt);
  } catch (err) { console.error(err); }
  if (APP) appSync();
  requestAnimationFrame(frame);
}
/* ---------- aplicativo Android ---------- */
let appT = '', appOn = null;
function appSync() { // avisa o celular do formato da tela e de quando há partida (tela acesa e borda livre do gesto de voltar)
  const t = gameLocked() ? (G.land ? 'land' : 'port') : S.set.orient, on = !!(G && ['ready', 'countdown', 'play', 'dying', 'replay'].includes(G.state));
  if (t !== appT) { appT = t; appDo('tela', t); }
  if (on !== appOn) { appOn = on; appDo('jogando', on); }
}
// botão Voltar: fecha o que está por cima, pausa ou pergunta se quer sair. No menu, sem nada aberto, devolve false e o aplicativo vai para o fundo
function goBack() {
  if (JE) { closeStickEditor(); return true; }
  const on = id => $('#' + id).classList.contains('on');
  if (on('mask')) { closeModal('mask'); return true; }
  if (on('mnet')) { $($('#netoff').hidden ? '#netcancel' : '#netoffok').click(); return true; }
  if (on('mrev')) { $('#rvno').click(); return true; }
  const m = $$('.modal.on').map(x => x.id).filter(id => id !== 'mpause' && id !== 'mover').pop();
  if (m) { closeModal(m); return true; }
  if (G) {
    if (G.state === 'over') toMenu(); else if (G.state === 'replay') replayEnd(G); else if (G.state === 'paused' || G.net) $('#bquit').click(); else pauseGame();
    return true;
  }
  if (screen !== 'menu') { showScreen('menu'); return true; }
  return false;
}
function appStart() {
  if (!APP) return;
  document.body.classList.add('app');
  window.__voltar = goBack; window.__loja = playMsg;
  window.__margens = (t, r, b, l) => { const s = document.documentElement.style; s.setProperty('--sat', t + 'px'); s.setProperty('--sar', r + 'px'); s.setProperty('--sab', b + 'px'); s.setProperty('--sal', l + 'px'); onResize(); }; // recorte da câmera
  const m = String(appDo('margens') || '').split(',').map(Number); if (m.length === 4 && m.every(isFinite)) window.__margens(...m);
  $('#payrest').textContent = 'Restaurar compras'; $('#payhow').innerHTML = '<b>Trocou de aparelho?</b> Suas compras voltam sozinhas com a mesma conta Google.';
  setTimeout(() => appDo('loja', JSON.stringify(playAll())), 1200);
}
// o site abre o jogo já num modo: jogar/?modo=fugitivo
function modeFromLink() {
  let m = '', ir = '';
  try { const u = new URL(location.href); m = u.searchParams.get('modo') || ''; ir = u.searchParams.get('ir') || ''; if (m || ir) { u.searchParams.delete('modo'); u.searchParams.delete('ir'); history.replaceState(null, '', u.pathname + u.search + u.hash); } } catch (e) { }
  if (!m && !G && (ir === 'loja' || ir === 'passe')) { showScreen(ir === 'loja' ? 'shop' : 'pass'); return true; } // jogar/?ir=loja
  if (!m || G || !MODES.some(x => x.id === m)) return false;
  S.mode = m; save(); renderMenu(); startGame(m); return true;
}
// jogando pelo navegador no site: botão para voltar à página de baixar. Some no jogo instalado, no programa de PC e na janela do site
function siteButton() {
  let web = false;
  try { web = /\/jogar\/(index\.html)?$/.test(location.pathname) && window.top === window && !navigator.standalone && !matchMedia('(display-mode: standalone)').matches && !(matchMedia('(display-mode: fullscreen)').matches && matchMedia('(pointer: coarse)').matches); } catch (e) { }
  $('#bsite').hidden = !web || Math.min(innerWidth, innerHeight) < 430; // em celular estreito o atalho fica só nos Ajustes
  $('#bsite2').hidden = !web;
  if (!web || !CEL) return;
  // no celular: dica de instalar, com os passos do aparelho
  { const b = $('#bsite2'); b.lastChild.textContent = 'Instalar no celular'; b.onclick = e => { e.preventDefault(); Snd.click(); openInst(); }; const t = $('#bsite'); t.onclick = b.onclick; t.title = 'Instalar no celular'; t.setAttribute('aria-label', t.title); }
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); INST.p = e; if ($('#minst').classList.contains('on')) openInst(); });
  addEventListener('appinstalled', () => { INST.p = null; INST.on = false; closeModal('minst'); $('#dica') && $('#dica').remove(); toast('Instalado! Abra pelo ícone do Snake.ON.', 'check'); });
  INST.on = !noAntigo();
  setTimeout(instPill, 1600);
}
const CEL = /iP(hone|ad|od)|Android/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), INST = { on: false, p: null };
function instMem(v) { try { if (v) localStorage.setItem('snakeon-dica', JSON.stringify(v)); return JSON.parse(localStorage.getItem('snakeon-dica') || '{}') || {}; } catch (e) { return { n: 99, w: 1 }; } }
function instPill() { // ao abrir o jogo no navegador do celular: um lembrete que some sozinho, nas primeiras cinco visitas
  const m = instMem(); if (!INST.on || G || screen !== 'menu' || $('.modal.on') || num(m.n) >= 5 || $('#dica')) return;
  m.n = num(m.n) + 1; instMem(m);
  const b = document.createElement('button'); b.id = 'dica'; b.className = 'toast'; b.style.cssText = 'position:absolute;z-index:30;bottom:calc(var(--sab,env(safe-area-inset-bottom,0px)) + 5px);' + (LAND ? 'left:calc(env(safe-area-inset-left,0px) + 12px)' : 'left:0;right:0;margin:0 auto;width:max-content') + ';max-width:94%;min-height:42px;padding-block:6px;pointer-events:auto;border:0;color:#10301f;font-family:inherit;text-align:left;cursor:pointer'; // por cima dos créditos, sem cobrir botão
  b.innerHTML = '<svg class="i"><use href="#i-down"/></svg><span>Instale o jogo no celular: <b style="text-decoration:underline;text-underline-offset:3px">ver como</b></span>';
  b.onclick = () => { b.remove(); Snd.click(); if (!G) openInst(); }; $('#menu').appendChild(b); setTimeout(() => b.remove(), 9000);
}
function instAfter() { // depois da primeira partida, a janela com os passos aparece uma vez só
  const m = instMem(); if (!INST.on || m.w || !num(S.stats.games)) return;
  setTimeout(() => { if (G || screen !== 'menu' || $('.modal.on')) return; m.w = 1; m.n = Math.max(num(m.n), 3); instMem(m); openInst(); }, 700);
}
function openInst() {
  const ua = navigator.userAgent, ios = !/Android/.test(ua), dentro = /Instagram|FBAN|FBAV|FB_IAB|TikTok|musical_ly|Line\//.test(ua), nav = ios ? 'Safari' : 'Chrome';
  const passos = dentro ? [['Abra no ' + nav, 'Este aplicativo não deixa instalar. Toque nos três pontos e escolha abrir no navegador.'], ['Volte aqui', 'No ' + nav + ', abra www.snakeon.com.br/jogar e esta dica aparece de novo.']]
    : ios ? [['Compartilhar', 'Toque no quadrado com a seta para cima. Se não achar, ele fica dentro dos três pontos.'], ['Adicionar à Tela de Início', 'Role a lista até achar essa opção e confirme em Adicionar.'], ['Abra pelo ícone', jaJogou() ? 'O ícone começa do zero. Copie seu progresso aqui e cole lá em Ajustes, Trazer código.' : 'Jogue sempre por ele, para o progresso ficar num lugar só.']]
    : INST.p ? [['Toque em Instalar', 'O celular pede uma confirmação e cria o ícone. Seu progresso continua.']]
    : [['Menu do navegador', 'Toque nos três pontos no canto da tela.'], ['Adicionar à tela inicial', 'Depois escolha Instalar.'], ['Abra pelo ícone', 'Seu progresso continua o mesmo.']];
  $('#instpassos').innerHTML = passos.map((p, i) => `<div><span class="tn">${i + 1}</span><span><b>${p[0]}</b><span>${p[1]}</span></span></div>`).join('');
  $('#instok').textContent = INST.p ? 'Instalar' : 'Entendi';
  $('#instok').onclick = async () => { Snd.click(); const p = INST.p; closeModal('minst'); if (!p) return; INST.p = null; try { p.prompt(); await p.userChoice; } catch (e) { } };
  $('#instprog').hidden = !(ios && !dentro && jaJogou()); $('#instprog').onclick = () => $('#prcopy').click();
  openModal('minst');
}
function boot(data) {
  loadLocal();
  const pg = S.recibos.length || (APP && S.gp.length); // com compras, confere as assinaturas antes de mostrar o menu
  if (pg) recibosLe().catch(() => { }).then(() => boot2(data)); else boot2(data);
}
function boot2(data) {
  fixSave(); applyPrefs();
  S.mode = 'livre'; // o menu sempre abre no Livre 360°; na mesma sessão, fica no último modo jogado
  buildUI(); syncQuick();
  appStart(); resize();
  startDemo(); layout();
  showScreen('menu');
  setTimeout(() => progFromLink() || netFromLink() || modeFromLink() || setTimeout(avisoCasaNova, 900), 300); // veio com progresso, por um convite, ou o site mandou direto para um modo?
  siteButton();
  setTimeout(payResume, 900); // voltou do Mercado Pago?
  const saved = data && data.g ? restoreGame(data.g) : null;
  if (saved && ['play', 'paused', 'countdown', 'ready'].includes(saved.state)) {
    const from = saved.state === 'ready' ? 'ready' : 'play';
    G = saved; S.mode = G.mode; AREA_DUEL = !!G.duel; reorient();
    if (from === 'ready' && typeof G.land === 'boolean' && G.land !== LAND) startGame(G.mode);
    else { enterGameUI(); G.state = from; pauseGame(); }
  }
  requestAnimationFrame(frame);
  addEventListener('hashchange', () => { if (!G && !NET.role && !NET.busy) netFromLink(); }); // tocou num convite com o jogo já aberto
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { sprKey = ''; if (!G && screen === 'menu') renderMenu(); });
  Cloud.init();
  if (APP) { // desenhou, já com a letra certa: o aplicativo tira a abertura e sabe que esta versão abre
    let foi = false; const avisa = () => { if (foi) return; foi = true; requestAnimationFrame(() => requestAnimationFrame(() => appDo('pronto'))); };
    try { document.fonts.load('600 18px Fredoka', 'Jogar').then(avisa, avisa); } catch (e) { avisa(); } setTimeout(avisa, 1500);
  }
  try { if (window.claude && window.claude.hot && window.claude.hot.snapshot) window.claude.hot.snapshot(() => (G && !G.net && ['play', 'paused', 'countdown', 'ready'].includes(G.state) ? { g: serializeGame(G) } : {})); } catch (e) { }
}
window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot(window.claude?.hot?.data ?? {});

})();
