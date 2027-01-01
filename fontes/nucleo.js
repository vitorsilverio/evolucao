// ===== Núcleo do jogo: regras e física, sem tela. Roda igual no navegador e no Node. =====
'use strict';
const TAU = Math.PI * 2;
const lim = (v, a, b) => v < a ? a : v > b ? b : v;
const suave = (a, b, v) => { const t = lim((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const difAng = (a, b) => { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
function sorteio(s) { s >>>= 0; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// ---------- As partes: caem dos outros e se encaixam no corpo ----------
const HERB = 0, ONI = 1, CARN = 2, RARA = 3, DIETAS = ['herbívoro', 'onívoro', 'carnívoro', 'rara'];
// molde: pontos [para fora, para o lado] em raios do corpo. arr = quanto a água segura. mole = quanto ondula. ato: A ataca, D defende.
const PECAS = [
  { k: 'espinho', cam: 0, n: 'Espinhos', um: 'espinhos', d: HERB, ato: 'D', esp: 3.6, arr: .42, mole: 0, m: [[0, 0], [.8, 0]], t: 'Furam quem encosta. Defender: eriçam em volta.' },
  { k: 'casca', cam: 1, n: 'Casca', um: 'casca', d: HERB, ato: 'D', esp: 5, arr: .38, mole: 0, m: null, t: 'Segura mordidas desse lado. Defender: fecha tudo.' },
  { k: 'veneno', cam: 2, n: 'Veneno', um: 'veneno', d: HERB, ato: 'D', esp: 6, arr: .42, mole: 0, m: [[0, -.25], [.42, -.34], [.6, 0], [.42, .34], [0, .25]], t: 'Arde em quem te morde. Defender: solta uma nuvem.' },
  { k: 'raspador', cam: 0, n: 'Raspador', um: 'raspador', d: HERB, arr: .42, mole: 0, m: [[0, 0], [.35, 0]], t: 'Cada alga alimenta bem mais.' },
  { k: 'pelos', cam: 0, n: 'Pelos que sentem', um: 'pelos que sentem', d: HERB, arr: .2, mole: 0, sente: [1.5, 24, 0], m: [[0, 0], [1, .05]], t: 'Avisam de caçadores muito antes.' },
  { k: 'nadadeira', cam: 0, n: 'Nadadeira', um: 'nadadeiras', d: ONI, arr: .5, mole: .7, m: [[0, -.3], [.75, -.62], [1.05, 0], [.75, .62], [0, .3]], t: 'Nada melhor e vira rápido.' },
  { k: 'tentaculo', cam: 1, n: 'Tentáculo', um: 'tentáculos', d: ONI, ato: 'A', esp: 2.6, arr: .4, mole: .22, m: [[0, 0], [.5, .1], [1, -.1], [1.5, .1], [1.9, 0]], t: 'Pega comida de longe. Atacar: puxa a presa.' },
  { k: 'antena', cam: 0, n: 'Antena', um: 'antenas', d: ONI, arr: .2, mole: 0, sente: [2.5, 17, 17], m: [[0, 0], [.55, .1], [1.05, .32], [1.4, .65]], t: 'Sente presa e perigo fora da vista.' },
  { k: 'choque', cam: 2, n: 'Choque', um: 'choque', d: ONI, ato: 'A', esp: 4.4, arr: .42, mole: 0, m: [[0, 0], [.55, 0]], t: 'Atacar: deixa tonto quem está perto.' },
  { k: 'presas', cam: 0, n: 'Presas', um: 'presas', d: CARN, ato: 'A', esp: 1.9, arr: .42, mole: 0, m: [[0, 0], [.45, 0]], t: 'Mordem forte desse lado. Atacar: dá o bote.' },
  { k: 'garra', cam: 1, n: 'Garras', um: 'garras', d: CARN, ato: 'A', esp: 1.3, arr: .38, mole: 0, m: [[0, 0], [.5, -.05], [.95, -.28], [1.1, -.62]], t: 'Atacar: rasgam quem estiver desse lado.' },
  { k: 'flagelo', cam: 0, n: 'Cauda veloz', um: 'cauda veloz', d: CARN, arr: .8, mole: 1, m: [[0, 0], [.45, .16], [.9, -.14], [1.35, .16], [1.8, -.12], [2.3, 0]], t: 'Empurra para o lado contrário. Arrancada maior.' },
  { k: 'olho', cam: 1, n: 'Olho de caça', um: 'olho de caça', d: CARN, arr: .3, mole: 0, sente: [5, 13, 20], m: [[0, 0], [.55, 0]], t: 'Enxerga bem mais longe.' },
  { k: 'bocarra', cam: 0, n: 'Bocarra', um: 'bocarra', d: RARA, ato: 'A', esp: 1.9, arr: .42, mole: 0, m: [[0, 0], [.6, 0]], t: 'Engole até os um pouco maiores que você.' },
  { k: 'raio', cam: 0, n: 'Raio', um: 'raio', d: RARA, ato: 'A', esp: 5, arr: .42, mole: 0, m: [[0, 0], [.7, 0]], t: 'Atacar: um estalo fere e deixa tontos todos em volta.' },
  { k: 'cristal', cam: 0, n: 'Cristal', um: 'couro de cristal', d: RARA, ato: 'D', esp: 6, arr: .38, mole: 0, m: null, t: 'Metade do dano. Defender: devolve a mordida.' },
  { k: 'jato', cam: 0, n: 'Jato', um: 'jato', d: RARA, arr: .5, mole: .9, m: [[0, -.25], [.5, -.42], [.95, 0], [.5, .42], [0, .25]], t: 'A arrancada mais forte do mar.' },
  // peças que mudam o jeito de jogar. Só se acrescenta no fim: a ordem é a dos salvamentos e dos links.
  { k: 'tinta', cam: 0, n: 'Bolsa de tinta', um: 'bolsa de tinta', d: HERB, ato: 'D', esp: 7.5, arr: .4, mole: 0, m: [[0, -.22], [.34, -.34], [.55, 0], [.34, .34], [0, .22]], t: 'Defender: nuvem escura. Quem caça perde você de vista.' },
  { k: 'balao', cam: 1, n: 'Balão', um: 'balão', d: HERB, ato: 'D', esp: 8, arr: .4, mole: 0, m: [[0, -.2], [.3, -.36], [.5, 0], [.3, .36], [0, .2]], t: 'Defender: infla, e ninguém engole. Mas mal nada.' },
  { k: 'cauda', cam: 1, n: 'Cauda que solta', um: 'cauda que solta', d: HERB, ato: 'D', esp: 13, arr: .5, mole: .7, m: [[0, 0], [.4, .1], [.8, -.1], [1.2, .08], [1.5, 0]], t: 'Defender: larga a ponta para o caçador morder. Cresce de novo.' },
  { k: 'isca', cam: 1, n: 'Isca de luz', um: 'isca de luz', d: CARN, arr: .2, mole: 0, m: [[0, 0], [.5, .25], [1, .3], [1.45, 0]], t: 'Atrai bichos curiosos no escuro, e caçadores também.' },
  { k: 'camufla', cam: 1, n: 'Camuflagem', um: 'camuflagem', d: ONI, arr: .3, mole: 0, m: [[0, -.3], [.2, -.34], [.35, 0], [.2, .34], [0, .3]], t: 'Parado, você some no fundo. Mexeu, aparece.' },
  { k: 'eco', cam: 1, n: 'Estalo', um: 'estalo', d: ONI, ato: 'E', esp: 9, arr: .42, mole: 0, m: [[0, 0], [.45, 0]], t: 'Botão Estalo: mostra tudo em volta. Caçador perto escuta.' }];
const TIPO = Object.fromEntries(PECAS.map((p, i) => [p.k, i])), NP = PECAS.length;
// Cinco encaixes: frente, ombros, lados, quadris e cauda. Os do meio valem pelos dois lados do corpo.
// Cada gomo a mais traz outro par de lados, e o de trás vai para a ponta do último gomo.
const GOMOS = 3, ANG = [0, .85, 1.6, 2.35, Math.PI], ENCAIXE = ['na frente', 'nos ombros', 'dos lados', 'nos quadris', 'atrás', 'no primeiro gomo', 'no segundo gomo', 'no terceiro gomo'], NE = ANG.length, LUGARES = [2, 2, 3, 3, 4, 4, 5, 5, 5, 5];
const gomosDe = g => g.seg | 0, lugaresDe = (nivel, seg) => LUGARES[nivel] + seg;

// ---------- O bicho como números ----------
// g = { cor, asp, pinta, olhos, base (jeito de nadar de nascença), jeito [coragem, medo, carne, fôlego], p: [[tipo, encaixe], ...] }
// Sem gomos o código é o da versão 3, igual ao de antes. Com gomos é o da 4, que guarda o número deles num byte e cada parte em dois: cabe crescer.
const OLHOS = 3, BASES = 3, VERSAO = 3, VERSAO_G = 4, MAX_CODIGO = 64, ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
function soma16(b) { let a = 1, c = 7; for (const v of b) { a = (a + v) % 251; c = (c + a) % 251; } return [a, c]; }
function codifica(g) {
  const seg = gomosDe(g), b = seg ? [VERSAO_G, g.cor, g.asp, g.pinta | g.olhos << 2 | g.base << 4, seg, ...g.jeito, g.p.length, ...g.p.flat()] : [VERSAO, g.cor, g.asp, g.pinta | g.olhos << 2 | g.base << 4, ...g.jeito, g.p.length, ...g.p.map(([t, e]) => t << 3 | e)]; b.push(...soma16(b)); let s = '';
  for (let i = 0; i < b.length; i += 3) { const n = b[i] << 16 | (b[i + 1] || 0) << 8 | (b[i + 2] || 0), q = Math.min(4, Math.ceil((b.length - i) * 4 / 3)); for (let k = 0; k < q; k++) s += ABC[n >> 18 - 6 * k & 63]; }
  return s;
}
const corpoVale = (p, seg = 0) => Array.isArray(p) && Number.isInteger(seg) && seg >= 0 && seg <= GOMOS && p.length <= NE + seg && new Set(p.map(q => q[1])).size === p.length && new Set(p.map(q => q[0])).size === p.length && p.every(([t, e]) => Number.isInteger(t) && t >= 0 && t < NP && Number.isInteger(e) && e >= 0 && e < NE + seg) && p.filter(q => PECAS[q[0]].d === RARA).length < 2;
// Lê um código vindo de fora. Qualquer coisa fora do formato devolve null, nunca um bicho pela metade.
function decodifica(s) {
  if (typeof s !== 'string' || s.length < 14 || s.length > MAX_CODIGO || !/^[A-Za-z0-9_-]+$/.test(s) || s.length % 4 === 1) return null; const b = [];
  for (let i = 0; i < s.length; i += 4) { let n = 0; const q = Math.min(4, s.length - i); for (let k = 0; k < 4; k++) n = n << 6 | (k < q ? ABC.indexOf(s[i + k]) : 0); for (let k = 0; k < q - 1; k++) b.push(n >> 16 - 8 * k & 255); }
  const V = b[0] === VERSAO_G; if (b.length < 11 || b[0] !== VERSAO && !V || (b[3] >> 2 & 3) >= OLHOS || b[3] >> 4 >= BASES || b.length !== (V ? 12 + 2 * b[9] : 11 + b[8])) return null; const conf = soma16(b.slice(0, -2)); if (b[b.length - 2] !== conf[0] || b[b.length - 1] !== conf[1]) return null;
  const g = { cor: b[1], asp: b[2], pinta: b[3] & 3, olhos: b[3] >> 2 & 3, base: b[3] >> 4, jeito: V ? b.slice(5, 9) : b.slice(4, 8), p: V ? Array.from({ length: b[9] }, (_, i) => [b[10 + 2 * i], b[11 + 2 * i]]) : b.slice(9, -2).map(v => [v >> 3, v & 7]) }; if (V) g.seg = b[4]; return corpoVale(g.p, gomosDe(g)) && codifica(g) === s ? g : null;
}

// ---------- Do encaixe à física ----------
const forma = g => { const asp = .8 + g.asp / 255 * .9; return { a: Math.sqrt(asp) * 1.04, b: 1 / Math.sqrt(asp) }; };
const gomos = (f, n) => { const v = []; let x = -f.a * .62 - .42; for (let k = 0; k < n; k++) { v.push({ x, a: .62 - .05 * k, b: f.b * (.9 - .12 * k) }); x -= .84 - .05 * k; } return v; }; // da cabeça para a cauda
const verga = (x, y, cv) => { const a = cv * (x < 0 ? .34 : .16) * -x, c = Math.cos(a), s = Math.sin(a); return [x * c - y * s, x * s + y * c]; }; // o corpo dobra ao virar; a pintura usa a mesma conta
const foraDoCorpo = (f, x, y) => { const k = Math.hypot(x / f.a, y / f.b); return k < 1e-6 ? -1 : Math.hypot(x, y) * (1 - 1 / k); }; // distância da pele; negativo = dentro
const naPele = (f, x, y) => { const k = Math.hypot(x / f.a, y / f.b) || 1; return [x / k, y / k]; };
const compr = p => { let L = 0; for (let i = 1; i < p.length; i++) L += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return L; };
function reparte(p, n) { // n pontos igualmente espaçados
  const L = compr(p), s = [p[0].slice()]; let i = 1, acum = 0;
  for (let k = 1; k < n - 1; k++) {
    const alvo = L * k / (n - 1);
    while (i < p.length - 1 && acum + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]) < alvo) { acum += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); i++; }
    const d = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]) || 1, t = lim((alvo - acum) / d, 0, 1);
    s.push([p[i - 1][0] + (p[i][0] - p[i - 1][0]) * t, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * t]);
  }
  s.push(p[p.length - 1].slice()); return s;
}
const prontas = new Map();
function peca(asp, tipo, enc, seg = 0) { // uma parte posta num encaixe, com a força que a água faz nela
  const ch = ((asp * 64 + tipo) * 16 + enc) * 16 + seg; let p = prontas.get(ch); if (p) return p;
  const G = seg ? gomos(forma({ asp }), seg) : null, no = enc >= NE ? enc - NE : enc === 4 && seg ? seg - 1 : -1, f = no >= 0 ? G[no] : forma({ asp }), cx = no >= 0 ? G[no].x : 0;
  const d = PECAS[tipo], a = enc >= NE ? 1.75 : ANG[enc], central = enc === 0 || enc === 4, [bx, by] = naPele(f, Math.cos(a), Math.sin(a)), dir = central ? a : a + (Math.PI - a) * (enc === 3 ? .45 : enc >= NE ? .25 : enc === 2 ? .2 : 0), c = Math.cos(dir), s = Math.sin(dir);
  let o; if (d.m) o = d.m.map(([u, v]) => { const V = enc === 4 ? -v : v; return [bx + u * c - V * s, by + u * s + V * c]; }); else { o = []; const meio = central ? 1 : .62; for (let i = 0; i < 7; i++) { const q = a + (i / 6 - .5) * 2 * meio, [x, y] = naPele(f, Math.cos(q), Math.sin(q)), k = i === 0 || i === 6 ? 1.02 : 1.24; o.push([x * k, y * k]); } } if (cx) o = o.map(([x, y]) => [x + cx, y]);
  const fechada = !!d.m && d.m[0][1] !== 0, casca = !d.m, base = fechada ? [(o[0][0] + o[4][0]) / 2, (o[0][1] + o[4][1]) / 2] : o[0], L = compr(o); let area = 0; o.forEach(([x, y], i) => { const [u, v] = o[(i + 1) % o.length]; area += x * v - u * y; }); area = casca ? .1 : Math.abs(area) / 2;
  const eixo = reparte(fechada ? [base, o[2]] : o, 7), C = compr(eixo); p = { tipo, enc, no, d, o, L, C, eixo, base, dir, central, casca, fechada, mole: d.mole, larg: fechada ? area / C : .1, area, passo: TAU / Math.max(1.5, C * .95) };
  p.r0 = rema(p, 0); p.r1 = rema(p, 1); prontas.set(ch, p); return p;
}
// A onda que corre pela parte, da raiz para a ponta. A tela e a física usam a mesma.
const amplitude = (pt, s) => pt.mole * .3 * Math.min(s, 1.5) * (.6 + .4 * s / pt.C);
const BATE = TAU * 2;
// Força média num ciclo, pela resistência da água em cada pedacinho (de lado a água segura o dobro do que ao comprido).
function rema(pt, U) {
  let Fx = 0, torque = 0, lateral = 0, gasto = 0; const e = pt.eixo, ds = pt.C / 6, cn = 1 + 1.7 * pt.larg, ct = .34 + .5 * pt.larg;
  for (let i = 0; i < 6; i++) {
    const s = ds * (i + .5), X = (e[i][0] + e[i + 1][0]) / 2, Y = (e[i][1] + e[i + 1][1]) / 2;
    const tx = (e[i + 1][0] - e[i][0]) / ds, ty = (e[i + 1][1] - e[i][1]) / ds, nx = -ty, ny = tx;
    const A = amplitude(pt, s), dA = (amplitude(pt, s + .05) - A) / .05;
    for (let k = 0; k < 12; k++) {
      const q = pt.passo * s - TAU * k / 12, c = Math.cos(q), vd = -A * BATE * c, inc = A * pt.passo * c + dA * Math.sin(q);
      let gx = tx + inc * nx, gy = ty + inc * ny; const m = Math.hypot(gx, gy); gx /= m; gy /= m;
      const hx = -gy, hy = gx, vx = vd * nx + U, vy = vd * ny, vn = vx * hx + vy * hy, vt = vx * gx + vy * gy;
      const remo = 1 - .38 * Math.sign(vd * nx) * Math.abs(nx); // ao puxar para trás a parte abre; ao voltar, dobra
      const fx = -(cn * remo * vn * hx + ct * vt * gx) * ds / 12, fy = -(cn * remo * vn * hy + ct * vt * gy) * ds / 12;
      Fx += fx; torque += X * fy - Y * fx; lateral += Math.abs(vd * ny) * cn * Math.abs(X) * ds / 12; gasto += cn * vd * vd * ds / 12;
    }
  }
  return { Fx, torque, lateral, gasto };
}
const FORCA = 5, CILIOS = 1.02, VISTA = 9.6; // CILIOS é o nado de quem ainda não tem peça nenhuma: era .62, e o começo ficava lento
// Cópias repetidas melhoram a parte: 2 iguais, nível 2; 4 iguais, nível 3.
const nivelDe = n => n >= 4 ? 3 : n >= 2 ? 2 : n >= 1 ? 1 : 0;
function mede(g, saco) {
  const f = forma(g), seg = gomosDe(g), segs = gomos(f, seg), fim = seg ? segs[seg - 1].x - segs[seg - 1].a : -f.a, cascaG = new Array(seg).fill(false), partes = g.p.map(([t, e]) => peca(g.asp, t, e, seg)), setor = new Uint8Array(24), grau = p => saco ? Math.max(1, nivelDe(saco[p.tipo])) : 1, tem = k => { const p = partes.find(p => p.d.k === k); return p ? .6 + .4 * grau(p) : 0; };
  let gasto = 0, emp = 0, freio = .55 + .5 * f.b * f.b, tor = .95, inercia = .8 + .35 * f.a * f.a, massa = 1, maior = Math.max(1, -fim), visao = VISTA + (g.olhos === 0 ? 1.3 : 0), perigo = g.olhos === 2 ? 15 : 11, presa = g.olhos === 1 ? 13 : 0; const ferroes = [];
  for (const s of segs) { freio += .1 * f.b; massa += .2; inercia += .085 * s.x * s.x; } // crescer pesa e vira mais devagar
  const graus = {}; for (const p of partes) graus[p.tipo] = grau(p); for (const p of partes) gasto += p.r0.gasto * (p.central ? 1 : 2);
  const ritmo = Math.min(1, Math.sqrt((FORCA + 7 * partes.filter(p => p.mole > .5).length) / (gasto + .001))); // músculo tem limite
  for (const p of partes) {
    const n = p.central ? 1 : 2, d = p.d; emp += n * p.r0.Fx * ritmo * (1 + .13 * (grau(p) - 1)); freio += n * Math.max(0, p.r0.Fx - p.r1.Fx) * .27 * d.arr; tor += (p.central ? p.r0.lateral * .1 : Math.abs(p.r0.torque) * 1.5) * ritmo;
    for (const [x, y] of p.eixo) inercia += n * (1 + 1.7 * p.larg) * (x * x + y * y) * p.C / 7 * .05 * d.arr;
    massa += n * (p.L * .05 + p.area * .2); for (const [x, y] of p.o) maior = Math.max(maior, Math.hypot(x, y));
    if (d.sente) { const q = 1 + .25 * (grau(p) - 1); visao += d.sente[0] * q; perigo = Math.max(perigo, d.sente[1] * q); presa = Math.max(presa, d.sente[2] * q); }
    if (d.k === 'espinho') for (const s of p.central ? [1] : [1, -1]) for (const k of [-.3, 0, .3]) { const a = p.dir + k, l = .8, x = p.base[0] + Math.cos(a) * l, y = p.base[1] + Math.sin(a) * l; ferroes.push({ x, y: y * s, dx: Math.cos(a), dy: Math.sin(a) * s, f: .8 * (1 + .25 * (grau(p) - 1)) }); }
    if (p.casca && p.no >= 0) cascaG[p.no] = true; else if (p.casca) { const meio = p.central ? 1 : .62; for (let k = 0; k < 24; k++) { const a = (k + .5) / 24 * TAU; if (Math.abs(difAng(a, ANG[p.enc])) < meio || !p.central && Math.abs(difAng(a, -ANG[p.enc])) < meio) setor[k] = 1; } }
  }
  const U = (CILIOS + emp) / freio, fl = tem('flagelo'), ja = tem('jato');
  return { f, seg, segs, fim, cascaG, estala: partes.filter(p => p.d.ato === 'E'), isca: tem('isca'), camufla: tem('camufla'), partes, graus, ferroes, setor, ritmo, emp, freio, nado: lim(U * (g.base === 1 ? 1.09 : 1), .2, 2.15) * 8.6, giro: lim(4.3 * tor / inercia * (g.base === 0 ? 1.2 : 1), 1.6, 6.8), couro: (1 - .2 * suave(90, 20, g.asp)) * (1 - .08 * seg), tau: lim(.34 * massa / freio, .14, .6), casca: Math.min(1, setor.reduce((a, b) => a + b, 0) / 24 + .12 * cascaG.filter(Boolean).length), ferrao: ferroes.length ? 1 + .25 * (graus[TIPO.espinho] - 1) : 0, maior, massa,
    visao: Math.min(visao, 19), perigo, presa, alga: 1 + .5 * tem('raspador'), mord: partes.filter(p => p.d.k === 'presas' || p.d.k === 'bocarra'), bocarra: tem('bocarra'), cristal: tem('cristal'), veneno: tem('veneno'),
    fio: partes.filter(p => p.d.k === 'tentaculo'), ataca: partes.filter(p => p.d.ato === 'A'), defende: partes.filter(p => p.d.ato === 'D'), corre: 1.95 + .28 * fl + .65 * ja, folego: (g.base === 2 ? 1.95 : 2.4) - .35 * fl - .6 * ja };
}

// ---------- Hereditariedade ----------
const CACA = 0, PASTA = 1, FAMILIA = 3; // caçadores, pastadores e a família de quem já subiu
const DOTIPO = [HERB, ONI, CARN, RARA].map(d => PECAS.map((p, i) => i).filter(i => PECAS[i].d === d));
const sorteia = (r, v) => v[Math.floor(r() * v.length)];
function tipoNovo(r, grupo, cam) { const q = r(), d = grupo === CACA ? (q < .62 ? CARN : q < .9 ? ONI : HERB) : (q < .58 ? HERB : q < .92 ? ONI : CARN); return sorteia(r, DOTIPO[d].filter(t => PECAS[t].cam <= cam)); }
function encaixaNovo(g, t, r) { if (g.p.some(q => q[0] === t)) return; const livres = Array.from({ length: NE + gomosDe(g) }, (_, i) => i).filter(e => !g.p.some(q => q[1] === e)); if (livres.length) g.p.push([t, sorteia(r, livres)]); }
const sino = r => r() + r() + r() - 1.5; // quase uma curva normal
function filhote(g, r, grupo, cam = 2) {
  const byte = (v, s) => lim(Math.round(v + sino(r) * s), 0, 255), f = { cor: (g.cor + Math.round(sino(r) * 4) + 255) % 255, asp: lim(Math.round((g.asp + sino(r) * 24) / 8) * 8, 0, 248), pinta: r() < .02 ? Math.floor(r() * 4) : g.pinta, olhos: r() < .05 ? Math.floor(r() * OLHOS) : g.olhos, base: r() < .05 ? Math.floor(r() * BASES) : g.base, jeito: g.jeito.map(v => byte(v, 42)), seg: lim(gomosDe(g) + (r() < .14 ? (r() < .6 ? 1 : -1) : 0), 0, Math.min(GOMOS, cam)), p: [] };
  for (const [t, e] of g.p) { if (PECAS[t].d === RARA || r() < .07) continue; const t2 = r() < .07 ? tipoNovo(r, grupo, cam) : t, e2 = r() < .1 ? Math.floor(r() * (NE + f.seg)) : e; if (e2 < NE + f.seg && !f.p.some(q => q[1] === e2 || q[0] === t2)) f.p.push([t2, e2]); }
  if (f.p.length < 4 + f.seg && r() < ([.45, .3, .18, .1][f.p.length] ?? .1)) encaixaNovo(f, tipoNovo(r, grupo, cam), r);
  return f;
}
// As espécies de cada camada, sempre as mesmas: cor, desenho, corpo e olhos dizem quem é, e nunca se é fácil ou perigoso.
// O passo de 137,5 graus põe cores bem diferentes lado a lado e mistura caçadores e pastadores por toda a roda.
const ESPECIES = CAMADAS_N().map((_, c) => { const de = (i, n) => Array.from({ length: n }, (_, k) => { const q = c * 7 + i + k; return { cor: Math.round(q * 137.508 % 360 / 360 * 255) % 255, pinta: (q * 3 + c) % 4, olhos: (q + c) % 3, base: (q * 2 + c) % 3, asp: 24 + 8 * (q * 11 % 24) }; }); return [de(0, 5), de(5, 2)]; });
function CAMADAS_N() { return [0, 1, 2, 3]; }
function primeiro(r, grupo, cam = 0) { // primeira geração: corpos simples, devagar e distraídos
  const e = sorteia(r, ESPECIES[cam][grupo === CACA ? 1 : 0]), g = { cor: (e.cor + Math.round(sino(r) * 5) + 255) % 255, asp: lim(e.asp + 8 * Math.round(sino(r) * 2), 0, 248), pinta: e.pinta, olhos: e.olhos, base: e.base, jeito: (grupo === CACA ? [110 + r() * 60, 70, 190 + r() * 40, 90 + r() * 60] : [60 + r() * 60, 30 + r() * 50, 20 + r() * 50, 90 + r() * 60]).map(Math.round), p: [] };
  g.seg = Math.min(GOMOS, Math.floor(r() * (cam + 1))); if (grupo === CACA) g.p.push([TIPO.presas, 0]); if (r() < .5) encaixaNovo(g, tipoNovo(r, grupo, cam), r); return g;
}

// O filhote de dois bichos: cada traço vem de um dos pais, e a cor fica no meio do caminho.
const meioDaCor = (a, b, k) => { const d = ((b - a + 383) % 255) - 128; return Math.round(a + d * k + 255) % 255; };
function mistura(a, b, r) { const q = k => r() < .5 ? a[k] : b[k]; return { cor: meioDaCor(a.cor, b.cor, .15 + r() * .7), asp: lim(Math.round((q('asp') * .7 + (a.asp + b.asp) * .15 + sino(r) * 20) / 8) * 8, 0, 248), pinta: q('pinta'), olhos: q('olhos'), base: q('base'), seg: 0 }; }
const NOMES = ['Zuca', 'Bilu', 'Pipa', 'Tuta', 'Caju', 'Nino', 'Dengo', 'Mimo', 'Jujuba', 'Tico', 'Fubá', 'Lilo', 'Moqueca', 'Bento', 'Pitu', 'Cacau'];

// ---------- O mar ----------
// y cresce para baixo: o fundo está em 0 e a superfície lá em cima. Cada camada tem bichos do seu tamanho; "pede" é o tamanho que aguenta passar.
const TAM = [10, 13, 17, 22, 28, 35, 44, 55, 69, 86], ULTIMO = TAM.length - 1;
const CAMADAS = [{ n: 'O fundo', alt: 2200, lo: 10, hi: 22, pede: 0 }, { n: 'O paredão', alt: 4000, lo: 20, hi: 35, pede: 3 }, { n: 'O mar azul', alt: 6500, lo: 33, hi: 55, pede: 5 }, { n: 'A zona de luz', alt: 10000, lo: 52, hi: 86, pede: 7 }];
{ let y = 0; for (const c of CAMADAS) { c.base = y; y -= c.alt; c.topo = y; } }
const SUPERFICIE = CAMADAS[3].topo, camadaDe = y => y > CAMADAS[0].topo ? 0 : y > CAMADAS[1].topo ? 1 : y > CAMADAS[2].topo ? 2 : 3;
const chao = x => -(70 + 38 * Math.sin(x / 330) + 24 * Math.sin(x / 121 + 1) + 9 * Math.sin(x / 47 + 2));
const REND = [.5, .2, .13, .085, .058, .045, .038, .033, .029, 0], GENTE = 34, LONGE = 38;
let serie = 0;
function bicho(J, g, r, x, y, ger, grupo) {
  const m = mede(g);
  return { id: ++serie, cam: 0, g, m, r, adulto: r, x, y, vx: 0, vy: 0, ang: J.r() * TAU, w: 0, ger, grupo, idade: 0, dura: 42 + J.r() * 34, hp: 1, fase: J.r() * 9, curva: 0, forca: .5, mov: { ang: J.r() * TAU, forca: .4 }, pensa: J.r() * .2, gana: 0, susto: 0, fugiu: 0, mord: 0, ferida: 0, inv: 0, surto: 0, descanso: 0, tonto: 0, fechado: 0, ericado: 0, bote: 0, arma: 0, inflado: 0, oculto: 0, semCauda: 0, ouviu: 0, espera: [], casco: m.casca > .08 ? 1 : 0, pontos: 0, energia: .6 + J.r() * .3, boca: 0, barriga: 0, cacando: 0, filhos: 0, rara: null };
}
function novoJogo(semente, op = {}) {
  const r = sorteio(semente), J = { r, semente, t: 0, nome: op.nome || 'Bicho', maxCam: 0, mortes: 0, marcas: [], novidade: 0, clima: null, climas: [], semClima: !!op.semClima, semRara: !!op.semRara, calma: 50 + r() * 15, porte: 1, porteT: 0, S: TAM[0], nivel: 0, prog: 0, estado: 'nada', pais: op.pais || [], familia: [], parenteEm: 28, visita: null, vencidos: [], chamarizes: [], eco: null, naTinta: false, bichos: [], comida: [], ovos: [], pecas: [], nuvens: [], ev: [], dieta: .5, comeu: 0, cred: 0, achadas: 0, saco: new Array(NP).fill(0), raras: 0, cont: { planta: 0, carne: 0, grande: 0, mordido: 0, nasceu: 0, comidos: 0, partes: 0, parentes: 0, visitas: 0, chefes: 0 }, ger: 1, inicio: null, morte: null, vazio: 0, maiorVazio: 0 };
  J.eu = bicho(J, { cor: 24, asp: 88, pinta: 1, olhos: 0, base: 0, jeito: [128, 128, 128, 128], ...op.corpo, p: [] }, TAM[0], 0, -330, 1, 2); Object.assign(J.eu, { ang: -Math.PI / 2, hp: 3, eu: true, idade: 99 });
  enche(J); J.inicio = retrato(J); return J;
}
function enche(J, genes) { // povoa em volta do jogador
  const r = J.r; for (let i = 0; i < GENTE; i++) { const grupo = i % 5 === 0 ? CACA : PASTA, [x, y] = lugar(J, J.S, grupo === PASTA), cam = camadaDe(y), tam = tamanhoNovo(J, grupo, y), v = genes && genes.filter(q => q[1] === grupo), g = v && v.length ? sorteia(r, v)[0] : primeiro(r, grupo, cam), b = bicho(J, g, tam, x, y, J.ger, grupo); b.cam = cam; b.hp = vidaDe(J, b); J.bichos.push(b); }
  for (let i = 0; i < 26; i++) alga(J, i < 16);
}
// a escala do lugar: os bichos acompanham você só dentro dos limites da camada
const escala = (J, y) => { const c = CAMADAS[camadaDe(y)]; return lim(J.S, c.lo, c.hi); };
const dietaDe = J => J.comeu < 3 ? ONI : J.dieta < .34 ? HERB : J.dieta > .66 ? CARN : ONI;
// lugar fora da vista, dentro do mar; com cam, só nessa camada (ou null)
function lugar(J, rr, perto, cam) {
  const S = J.S, e = J.eu;
  for (let k = 0; k < 16; k++) { const a = J.r() * TAU, d = S * (perto ? 7 + J.r() * 24 : 20 + J.r() * 15), x = e.x + Math.cos(a) * d, y = e.y + Math.sin(a) * d; if (y > chao(x) - rr * 1.3 || y < SUPERFICIE + rr * 2) continue; if (cam === undefined || camadaDe(y) === cam) return [x, y]; }
  if (cam !== undefined) return null; const x = e.x + (J.r() < .5 ? -1 : 1) * S * (21 + J.r() * 14); return [x, lim(e.y, SUPERFICIE + rr * 2, chao(x) - rr * 1.4)];
}
function tamanhoNovo(J, grupo, y) { const S = escala(J, y), r = J.r, po = J.porteT > J.t ? J.porte : 1; if (grupo === CACA) return S * po * (1.34 + r() * (J.nivel ? .55 : .25)); return S * (r() < .7 ? .42 + r() * .33 : .82 + r() * .3); }
const vidaDe = (J, b) => lim((b.grupo === CACA ? 2.7 : 1.5) * (b.adulto / J.S) ** 1.5, .2, 9) * (b.rara !== null ? 1.35 : 1) * (1 + .1 * b.m.seg);
// Quem vai deixar filhotes: seis candidatos ao acaso, ganha o que viveu melhor.
const proveito = b => b.pontos / (b.idade + 12) * 30 + b.idade * .02 + b.fugiu * 1.5;
function escolhePai(J, grupo) { let m = null; const v = J.bichos.filter(b => b.grupo === grupo && b.idade > 4 && !b.chefe); if (!v.length) return null; for (let i = 0; i < 6; i++) { const b = sorteia(J.r, v); if (!m || proveito(b) > proveito(m)) m = b; } return m; }
function povoa(J) {
  const meta = GENTE, caca = J.bichos.filter(b => b.grupo === CACA && b.adulto > escala(J, b.y) * .9).length; if (J.bichos.length + J.ovos.length >= meta) return;
  const quer = (J.nivel === 0 ? 4 : Math.round(meta * .24)) * (J.porteT > J.t && J.porte < 1 ? .55 : 1), grupo = caca + J.ovos.filter(o => o.grupo === CACA).length < quer ? CACA : PASTA;
  const pai = escolhePai(J, grupo); let [x, y] = lugar(J, J.S); if (pai && Math.hypot(pai.x - J.eu.x, pai.y - J.eu.y) > J.S * 14 && J.r() < .5) { x = pai.x; y = pai.y; }
  const cam = camadaDe(y), g = filhote(pai ? pai.g : primeiro(J.r, grupo, cam), J.r, grupo, cam), tam = tamanhoNovo(J, grupo, y); if (pai) pai.filhos++;
  // de vez em quando nasce um portador: leva uma parte rara à vista de todos
  let rara = null; if (!J.semRara && J.t > 60 && !J.bichos.some(b => b.rara !== null) && !J.ovos.some(o => o.rara !== null) && J.r() < .014) { const t = sorteia(J.r, DOTIPO[RARA]), e = t === TIPO.jato ? 4 : t === TIPO.cristal ? 1 : 0; g.p = g.p.filter(q => q[1] !== e); g.p.push([t, e]); rara = t; J.raras++; }
  J.ovos.push({ x, y, t: 2.2, g, ger: (pai ? pai.ger : J.ger) + 1, grupo, tam: rara !== null && grupo === PASTA ? escala(J, y) * 1.05 : tam, pai: pai ? pai.id : 0, rara });
}
function alga(J, perto) {
  const [x, y] = lugar(J, J.S, perto), n = 3 + Math.floor(J.r() * 5), S = escala(J, y);
  for (let i = 0; i < n; i++) { const X = x + sino(J.r) * S * 2.2, Y = y + sino(J.r) * S * 2.2; if (Y < chao(X) - S * .6 && Y > SUPERFICIE + S) J.comida.push({ x: X, y: Y, r: S * (.17 + J.r() * .1), carne: 0, v: Math.min(1, (S / J.S) ** 1.3), f: J.r() * 9, vx: 0, vy: 0, t: 0 }); }
}
function carne(J, x, y, r, n, v) { for (let i = 0; i < n; i++) { const a = J.r() * TAU, d = J.r() * r; J.comida.push({ x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, r: J.S * (.2 + J.r() * .1), carne: 1, v, f: J.r() * 9, vx: Math.cos(a) * r * 1.6, vy: Math.sin(a) * r * 1.6, t: 0 }); } }

// ---------- A família: descendentes de quem já mora na lagoa ----------
// De vez em quando um deles aparece, traz um presente, nada junto e espanta caçadores. Nunca morde nem é mordido.
function chegaParente(J) {
  const r = J.r, a = sorteia(r, J.familia), q = lugar(J, J.S, false, camadaDe(J.eu.y)); if (!q) return; const perto = k => lim(Math.round(k + sino(r) * 6), 0, 255);
  const g = { ...a.g, cor: perto(a.g.cor), asp: lim(Math.round((a.g.asp + sino(r) * 20) / 8) * 8, 0, 248), seg: Math.min(gomosDe(a.g), camadaDe(J.eu.y)), p: a.g.p.filter(([t, e]) => PECAS[t].d !== RARA && e < NE).slice(0, 3) }, b = bicho(J, g, J.S * .55, q[0], q[1], J.ger, FAMILIA);
  Object.assign(b, { cam: camadaDe(q[1]), adulto: J.S * .8, hp: 9, energia: 9, dura: 110, parente: { id: a.id, de: a.n, nome: sorteia(r, NOMES.filter(n => n !== a.n && n !== J.nome)), achou: 0, ajuda: 0 } }); J.bichos.push(b);
}
// ---------- A visita: o bicho de outra pessoa entra neste mar, como aliado ou como chefão ----------
function poeVisita(J, v, modo) { J.visita = { ...v, modo, em: J.t + 4 }; }
function chegaVisita(J) {
  const v = J.visita, q = lugar(J, J.S, false, camadaDe(J.eu.y)); if (!q) return; J.visita = null; const chefe = v.modo === 'chefe', g = { ...v.g, p: v.g.p.slice() }, b = bicho(J, g, J.S * (chefe ? 1.45 : .95), q[0], q[1], J.ger, chefe ? CACA : FAMILIA); b.m = mede(g, v.p); b.marcas = v.m; b.casco = b.m.casca > .08 ? 1 : 0; b.cam = camadaDe(q[1]); b.dura = b.energia = 1e9;
  if (chefe) { b.chefe = { n: v.n, chave: v.chave, desde: J.t, hp: 6 + J.nivel * .2 }; b.hp = b.chefe.hp; J.ev.push({ k: 'chefe', b, x: b.x, y: b.y }); } else b.parente = { id: 0, de: '', nome: v.n, visita: true, fica: 200, achou: 0, ajuda: 0 }; J.bichos.push(b);
}
function pensaChefe(J, b) { // não desiste, mas recua depois de cada mordida: é a sua chance
  const e = J.eu, S = J.S, c = b.chefe, d = Math.hypot(e.x - b.x, e.y - b.y), vai = (x, y, f) => { b.mov = { ang: Math.atan2(y - b.y, x - b.x), forca: f }; }; b.adulto = S * 1.45; b.cam = camadaDe(e.y);
  if (!c.fim && (e.morto || J.t > c.desde + 150)) { c.fim = true; J.ev.push({ k: 'chefeFoi', b, venceu: e.morto }); } if (c.fim) { vai(2 * b.x - e.x, 2 * b.y - e.y, .8); b.presa = null; b.cacando = 0; if (d > S * 17) b.sumiu = true; return; }
  if (b.gana < 0) { b.presa = null; const a = Math.atan2(b.y - e.y, b.x - e.x) + .7; vai(e.x + Math.cos(a) * S * 7, e.y + Math.sin(a) * S * 7, .55); if (d < S * 4 && J.r() < .12) age(J, b, 'D'); return; }
  b.presa = e; b.cacando = .5; vai(e.x + e.vx * .25, e.y + e.vy * .25, .9); if (d < S * 5) { b.boca = 1; if (b.descanso <= 0) { b.surto = .4; b.descanso = 3.4; } if (J.r() < .25) age(J, b, 'A'); }
}
function venceChefe(J, b) { // o prêmio vale uma vez por visitante
  const c = b.chefe, novo = !J.vencidos.includes(c.chave); J.cont.chefes++; if (novo) { J.vencidos = J.vencidos.concat(c.chave).slice(-60); const p = b.g.p.map(q => q[0]).filter(t => J.saco[t] < 4), rara = p.find(t => PECAS[t].d === RARA); if (rara !== undefined) solta(J, rara, b.x, b.y, true); else for (const t of p.slice(0, 2)) solta(J, t, b.x, b.y); } J.ev.push({ k: 'chefeCaiu', b, novo });
}
function pensaParente(J, b) {
  const e = J.eu, S = J.S, q = b.parente, d = Math.hypot(e.x - b.x, e.y - b.y), vai = (x, y, f) => { b.mov = { ang: Math.atan2(y - b.y, x - b.x), forca: f }; };
  if (e.morto) { b.mov = { ang: b.mov.ang + (J.r() - .5) * .6, forca: .3 }; return; }
  if (!q.achou) { vai(e.x, e.y, .8); if (d < S * 4.6) { q.achou = J.t; J.cont[q.visita ? 'visitas' : 'parentes']++; b.feliz = 2; const v = b.g.p.map(p => p[0]).filter(t => J.saco[t] < 4), t = v.length ? sorteia(J.r, v) : -1; if (t >= 0) solta(J, t, b.x, b.y); J.ev.push({ k: 'parente', x: b.x, y: b.y, b, tipo: t }); } return; }
  if (J.t > q.achou + (q.fica || 48)) { if (!q.foi) { q.foi = true; b.feliz = 1.5; J.ev.push({ k: 'tchau', b, x: b.x, y: b.y }); } b.idade = 999; vai(2 * b.x - e.x, 2 * b.y - e.y, .7); return; }
  b.cam = camadaDe(e.y); let m = null, md = S * 11; for (const o of J.bichos) if (o.cacando > 0 && o.presa === e) { const k = Math.hypot(o.x - b.x, o.y - b.y); if (k < md) { md = k; m = o; } }
  if (m && J.t > q.ajuda) { vai(m.x, m.y, 1); b.surto = Math.max(b.surto, .2); if (md < (b.r + m.r) * 1.35) { q.ajuda = J.t + 9; m.gana = -5; m.presa = null; m.cacando = 0; m.susto = .9; repele(b, m, S * 14); J.ev.push({ k: 'ajuda', x: m.x, y: m.y, b }); } return; }
  const a = J.t * .5 + b.id, x = e.x - Math.cos(e.ang) * S * 1.6 + Math.cos(a) * S * 2.2, y = e.y - Math.sin(e.ang) * S * 1.6 + Math.sin(a) * S * 2.2; vai(x, y, lim(Math.hypot(x - b.x, y - b.y) / (S * 3), .12, 1));
}

// ---------- Partes que caem ----------
function solta(J, tipo, x, y, rara) { const a = J.r() * TAU; J.pecas.push({ x, y, tipo, vx: Math.cos(a) * J.S * 3, vy: Math.sin(a) * J.S * 3, t: 0, rara: !!rara, nivel: Math.max(1, nivelDe(J.saco[tipo] + 1)) }); J.ev.push({ k: 'caiu', x, y, tipo, rara: !!rara }); }
// Você come, a dieta escolhe a família; se o outro tem uma parte dessa família, é ela que cai.
function qualCai(J, b) {
  const fam = DOTIPO[dietaDe(J)].filter(t => PECAS[t].cam <= J.maxCam && J.saco[t] < 4), dele = b.g.p.map(q => q[0]).filter(t => fam.includes(t)), novas = fam.filter(t => !J.saco[t]);
  return dele.length && J.r() < .6 ? sorteia(J.r, dele) : novas.length ? sorteia(J.r, novas) : fam.length ? sorteia(J.r, fam) : -1;
}
// Derrubar um maior: uma parte dele cai na hora, de qualquer família. Se ele era enorme, caem duas.
function venceMaior(J, b) { const q = b.r / J.eu.r, v = b.g.p.map(p => p[0]).filter(t => PECAS[t].d !== RARA && PECAS[t].cam <= J.maxCam && J.saco[t] < 4).sort(() => J.r() - .5).slice(0, q > 1.5 ? 2 : 1), t = v.length ? -1 : qualCai(J, b); for (const k of v) solta(J, k, b.x, b.y); if (t >= 0) solta(J, t, b.x, b.y); J.achadas += Math.max(1, v.length); J.prog += .5 * REND[J.nivel] * q; J.ev.push({ k: 'venceuMaior', b, q }); }
const falta = J => J.achadas === 0 ? 5 : Math.min(46, 11 + 1.7 * J.achadas);
function talvezCaia(J, b, x, y) { if (J.cred < falta(J)) return false; const t = qualCai(J, b); if (t < 0) return false; J.cred = 0; J.achadas++; solta(J, t, x, y); return true; }
function soltaRara(J, b, chance) { if (b.rara === null || J.r() > chance) return; const t = b.rara; b.rara = null; b.g = { ...b.g, p: b.g.p.filter(q => q[0] !== t) }; b.m = mede(b.g); solta(J, t, b.x, b.y, true); }

// ---------- Como andam os outros ----------
const fura = b => b.m.ferrao > 0 || b.m.veneno > 0, sente = b => b.m.perigo > 12 || b.m.visao > VISTA + .5;
function retrato(J) {
  const v = J.bichos.filter(b => b.grupo === PASTA); if (!v.length) return J.inicio; const n = v.length, med = f => v.reduce((a, b) => a + f(b), 0) / n;
  const q = { n, ger: med(b => b.ger), nado: med(b => b.m.nado), medo: med(b => b.g.jeito[1]), ferrao: med(b => fura(b) ? 1 : 0), casca: med(b => b.m.casca > .08 ? 1 : 0), sente: med(b => sente(b) ? 1 : 0), partes: med(b => b.g.p.length) };
  let m = null, mm = 1e9; for (const b of v) { const d = Math.abs(b.m.nado - q.nado) / 3 + Math.abs(b.g.jeito[1] - q.medo) / 60 + Math.abs((fura(b) ? 1 : 0) - Math.round(q.ferrao)) + Math.abs((b.m.casca > .08 ? 1 : 0) - Math.round(q.casca)) + Math.abs(b.g.p.length - q.partes) / 2; if (d < mm) { mm = d; m = b; } }
  q.g = m.g; return q;
}
const mudou = (a, b) => [['nado', (b.nado / a.nado - 1) / .16, b.nado / a.nado - 1], ['medo', (b.medo - a.medo) / 38, (b.medo - a.medo) / 255], ...['ferrao', 'casca', 'sente'].map(k => [k, (b[k] - a[k]) / .2 * (b[k] < a[k] ? .35 : 1), b[k]])].map(([k, z, v]) => ({ k, z, v })).sort((p, q) => Math.abs(q.z) - Math.abs(p.z));

// ---------- Movimento ----------
function empurra(J, b, dt, alvo, forca, mult) {
  if (b.m.camufla) b.oculto = lim(b.oculto + (b.forca < .16 && b.surto <= 0 && !(b.cacando > 0) ? 1.3 * b.m.camufla : -4) * dt, 0, 1); if (b.inflado > 0) { mult *= .25; b.y -= J.S * 1.1 * dt; } if (b.semCauda > J.t) mult *= .93;
  if (b.arma > 0) { b.arma -= dt; mult *= .3; b.boca = 1; if (b.arma <= 0 && b.tonto <= 0) { b.surto = .42; b.saltou = true; } } // encolhe antes do bote: é o aviso
  if (b.saltou && b.surto <= 0) { b.saltou = false; if (b.mord <= 0) b.cansa = .9; } const torto = b.cansa > 0 ? .35 : 1; if (b.cansa > 0) { b.cansa -= dt; mult *= .5; } // errou o bote: fica torto um instante, e é a hora de dar a volta
  const S = J.S, m = b.m, esc = S ** .8 * b.r ** .2, vmax = m.nado * esc * mult * (b.surto > 0 ? (b.eu ? b.m.corre : 1.15 + .15 * b.m.corre) : 1);
  const giro = torto * m.giro * (S / b.r) ** .35 * (b.eu ? 1.6 : .95), d = difAng(alvo, b.ang), w = lim(d * 7, -giro, giro);
  b.w += (w - b.w) * Math.min(1, dt * 12); b.ang += b.w * dt; b.curva += (lim(b.w / 5, -1, 1) - b.curva) * Math.min(1, dt * 7);
  const c = Math.cos(b.ang), s = Math.sin(b.ang); let vf = b.vx * c + b.vy * s, vl = -b.vx * s + b.vy * c;
  const quer = vmax * forca * Math.max(.12, b.eu ? Math.cos(d) ** 3 : Math.cos(d)); vf += (quer - vf) * Math.min(1, dt / (b.surto > 0 ? .07 : m.tau)); vl *= Math.exp(-dt * 4);
  b.vx = vf * c - vl * s; b.vy = vf * s + vl * c; b.x += b.vx * dt; b.y += b.vy * dt;
  b.forca += (forca - b.forca) * Math.min(1, dt * 6); b.fase += dt * BATE * m.ritmo * (.3 + .7 * b.forca) * (b.surto > 0 ? 1.7 : 1);
  for (const k of ['mord', 'ferida', 'inv', 'surto', 'descanso', 'susto', 'cacando', 'barriga', 'tonto', 'fechado', 'ericado', 'bote', 'inflado']) if (b[k] > 0) b[k] -= dt;
  b.boca *= Math.exp(-dt * 7);
}
function pensa(J, b) {
  if (b.parente) { pensaParente(J, b); return; } if (b.chefe) { pensaChefe(J, b); return; }
  const turvo = J.nuvens.some(n => n.tinta), some1 = (o, d) => d > J.S * 1.4 && (o.oculto > .7 || turvo && (naTinta(J, o) || naTinta(J, b))); // o que não se vê: quem se camuflou e quem está na tinta
  if (b.grupo === CACA && b.tonto <= 0) { let c = null, dc = J.S * 12; for (const q of J.chamarizes) { const d = Math.hypot(q.x - b.x, q.y - b.y); if (q.dono !== b && d < dc) { dc = d; c = q; } } if (c) { b.presa = null; b.boca = .8; b.mov = { ang: Math.atan2(c.y - b.y, c.x - b.x), forca: 1 }; return; } }
  const [cor, medo, car, fol] = b.g.jeito.map(v => v / 255), S = J.S, r = b.r, visao = S * (5 + 3 * car + (b.m.visao - VISTA) * .6 + b.m.presa * .15) * (b.ouviu > J.t ? 2 : 1), foge = S * (1.2 + 8.5 * medo + (b.m.perigo - 11) * .15) + r; let amea = null, da = 1e9, presa = null, dp = 1e9;
  const olha = o => {
    if (o === b || o.parente) return; const d = Math.hypot(o.x - b.x, o.y - b.y) - o.r, luz = o.m.isca ? o.m.isca * (b.cam > 2 ? .5 : 1) : 0; if (some1(o, d)) return;
    if (o.r > r * 1.15 && (o.eu || o.grupo === CACA) && d < foge * (luz ? .45 : 1) && d < da && !(o.eu && dietaDe(J) === HERB && d > S * 2.5)) { da = d; amea = o; }
    if (b.grupo === CACA && o.r * (o.inflado > 0 ? 1.75 : 1) < r * (b.m.bocarra ? 1.1 : .84) && d < visao * (1 + .5 * luz) && !(o.eu && o.inv > 0)) { const q = d * (o.eu ? 1.25 - .55 * cor : 1); if (q < dp) { dp = q; presa = o; } }
  };
  olha(J.eu); for (const o of J.bichos) olha(o);
  if (presa === J.eu && b.cacando <= 0 && J.atras >= (J.nivel < 2 ? 1 : J.nivel > 6 ? 3 : 2)) presa = null; // poucos de cada vez
  if (J.eu.morto && (presa === J.eu || amea === J.eu)) presa = amea = null;
  const C = CAMADAS[b.cam], longeBorda = a => { const dy = b.y - C.topo < r * 2 + S * 2 ? 1 : (b.cam ? C.base : chao(b.x)) - b.y < r * 2 + S * 1.5 ? -1 : 0; return dy ? a + difAng(dy * Math.PI / 2, a) * .6 : a; };
  if (amea) {
    if (b.susto <= 0 && b.descanso <= 0) { b.surto = .35; b.descanso = 2.6; }
    if (amea.eu) b.visto = J.t; b.susto = .7; b.presa = null; if (da < S * 2.2 && J.r() < .35) age(J, b, 'D');
    if (b.m.camufla && da > S * 1.8 && b.energia > .1) { b.surto = 0; b.mov = { ang: b.ang, forca: 0 }; return; } // congela e some
    const a = Math.atan2(b.y - amea.y, b.x - amea.x); b.mov = { ang: longeBorda(a + Math.sin(J.t * 2 + b.id) * .25), forca: 1 }; return;
  }
  if (b.visto && J.t - b.visto > 1.2) { b.fugiu++; b.visto = 0; } // escapou de você
  if (presa && b.gana > -1) {
    if (b.gana <= 0 && b.presa !== presa) b.gana = 2.4 + 3.6 * fol; b.presa = presa; if (presa.eu) b.cacando = .5;
    const d = Math.hypot(presa.x - b.x, presa.y - b.y), t = Math.min(.5, d / (S * 14));
    if (d < (r + presa.r) * 1.7 && b.descanso <= 0) { b.arma = .28; b.descanso = 3.2; if (J.r() < .5) age(J, b, 'A'); }
    b.mov = { ang: Math.atan2(presa.y + presa.vy * t - b.y, presa.x + presa.vx * t - b.x), forca: .8 + .2 * cor }; if (d < (r + presa.r) * 1.9) b.boca = 1; return;
  }
  b.presa = null; if (b.grupo === PASTA && medo < .66) { let c = null, dc = 1e9; for (const o of J.iscas) { const d = Math.hypot(o.x - b.x, o.y - b.y); if (o !== b && d < S * 10 * o.m.isca * (b.cam > 2 ? .5 : 1) && d < dc) { dc = d; c = o; } } if (c) { b.mov = { ang: Math.atan2(c.y - b.y, c.x - b.x), forca: dc < c.r * 2.4 ? .15 : .6 }; return; } } // curioso vai atrás da luz
  let al = null, d2 = (S * 9) ** 2;
  for (const c of J.comida) { if (c.bolha || c.carne && b.grupo === PASTA) continue; const q = (c.x - b.x) ** 2 + (c.y - b.y) ** 2; if (q < d2) { d2 = q; al = c; } }
  if (al && b.grupo === PASTA || al && al.carne) b.mov = { ang: Math.atan2(al.y - b.y, al.x - b.x), forca: .6 };
  else b.mov = { ang: longeBorda(b.mov.ang + (J.r() - .5) * .9), forca: .42 };
}
const naTinta = (J, o) => J.nuvens.some(n => n.tinta && (o.x - n.x) ** 2 + (o.y - n.y) ** 2 < (n.r * .92) ** 2);
const protege = (b, x, y) => { if (b.toque) return !!b.m.cascaG[b.toque.k]; const a = Math.atan2(y - b.y, x - b.x) - b.ang; return b.m.setor[(Math.floor((a / TAU % 1 + 1) * 24)) % 24] === 1; };

// ---------- Ações das partes ----------
const pronta = (J, b, ato) => { const v = ato === 'A' ? b.m.ataca : ato === 'E' ? b.m.estala : b.m.defende; let m = 1e9; for (const p of v) m = Math.min(m, (b.espera[p.enc] || 0) - J.t); return m; };
function age(J, b, ato) { // usa todas as partes desse tipo que já descansaram
  const S = J.S, todos = J.eu.morto || b.eu ? J.bichos : [J.eu, ...J.bichos], alvos = f => todos.filter(o => o !== b && !o.morto && !o.parente && !(!b.eu && o.grupo === b.grupo) && f(o, Math.hypot(o.x - b.x, o.y - b.y))); let usou = false;
  for (const p of ato === 'A' ? b.m.ataca : ato === 'E' ? b.m.estala : b.m.defende) {
    if ((b.espera[p.enc] || 0) > J.t) continue; const k = p.d.k, forca = b.eu ? 1 : .6; b.espera[p.enc] = J.t + p.d.esp * (b.eu ? 1 : 1.7); usou = true;
    if (k === 'presas' || k === 'bocarra') { b.surto = Math.max(b.surto, .3); b.bote = .45; b.boca = 1; }
    else if (k === 'garra') { const lados = p.central ? [p.dir] : [p.dir, -p.dir]; for (const o of alvos((o, d) => d < b.r * 1.5 + o.r + S * 1.1)) { const a = difAng(Math.atan2(o.y - b.y, o.x - b.x), b.ang); if (lados.some(l => Math.abs(difAng(a, l)) < 1)) { repele(b, o, S * (b.eu && o.r > b.r * 1.12 ? 2.5 : 8)); fere(J, o, .95 * forca * (b.eu && o.r > b.r * 1.12 ? .9 * Math.min(2, fraqueza(J, b, o)) : 1), b, (o.x + b.x) / 2, (o.y + b.y) / 2, 'garra'); } } J.ev.push({ k: 'garra', b, lados }); }
    else if (k === 'tentaculo') { let m = null, md = S * 8; for (const o of alvos((o, d) => d < S * 8 && o.r < b.r * .95)) { const d = Math.hypot(o.x - b.x, o.y - b.y); if (d < md) { md = d; m = o; } } if (m) { const q = Math.min(1, md / (S * 4)); m.vx = (b.x - m.x) / md * S * 24 * q + b.vx; m.vy = (b.y - m.y) / md * S * 24 * q + b.vy; m.tonto = Math.max(m.tonto, .55); J.ev.push({ k: 'puxa', b, o: m }); } if (b.eu) for (const c of J.comida) { const d = Math.hypot(c.x - b.x, c.y - b.y); if (d < S * 6.5) c.preso = 2; } J.ev.push({ k: 'onda', x: b.x, y: b.y, r: S * 6.5, cor: '255,207,74' }); }
    else if (k === 'choque' || k === 'raio') { const R = S * (k === 'raio' ? 6 : 4); for (const o of alvos((o, d) => d < R + o.r)) { o.tonto = Math.max(o.tonto, (k === 'raio' ? 2.2 : 1.5) * (o.eu ? .35 : lim(1.1 * b.r / o.r, .5, 1))); fere(J, o, (k === 'raio' ? .85 : .3) * forca, b, o.x, o.y, 'choque'); } J.ev.push({ k: 'estalo', x: b.x, y: b.y, r: R, raio: k === 'raio' }); }
    else if (k === 'casca' || k === 'cristal') { b.fechado = k === 'cristal' ? 2.2 : 1.7; b.devolve = k === 'cristal'; }
    else if (k === 'espinho') b.ericado = 1.5;
    else if (k === 'tinta') { J.nuvens.push({ x: b.x, y: b.y, r: S * (3.9 + .5 * b.m.graus[p.tipo]), t: 0, dono: b, tinta: true }); b.surto = Math.max(b.surto, .22); for (const o of todos) if (o.presa === b) { o.presa = null; o.gana = Math.min(o.gana, -2.4); o.cacando = 0; } J.ev.push({ k: 'tinta', x: b.x, y: b.y, b }); }
    else if (k === 'balao') { b.inflado = 2.2 + .4 * b.m.graus[p.tipo]; for (const o of alvos((o, d) => d < S * 3 + b.r)) repele(b, o, S * 13); J.ev.push({ k: 'infla', x: b.x, y: b.y, b }); }
    else if (k === 'cauda') { const a = b.ang + Math.PI, l = b.r * (1.2 - b.m.fim); J.chamarizes.push({ x: b.x + Math.cos(a) * l, y: b.y + Math.sin(a) * l, vx: Math.cos(a) * S * 4, vy: Math.sin(a) * S * 4, r: b.r * .5, ang: a, t: 0, cor: b.g.cor, grupo: b.grupo, dono: b }); b.semCauda = b.espera[p.enc]; b.surto = Math.max(b.surto, .45); J.ev.push({ k: 'soltaCauda', x: b.x, y: b.y, b }); }
    else if (k === 'eco') { J.eco = { x: b.x, y: b.y, t: 0, r: S * (24 + 5 * b.m.graus[p.tipo]) }; for (const o of J.bichos) if (o.grupo === CACA && Math.hypot(o.x - b.x, o.y - b.y) < S * 13) { o.ouviu = J.t + 4; if (o.gana < 0) o.gana = 0; } J.ev.push({ k: 'eco', x: b.x, y: b.y, b }); }
    else if (k === 'veneno') { J.nuvens.push({ x: b.x, y: b.y, r: S * 3.4, t: 0, dono: b }); J.ev.push({ k: 'onda', x: b.x, y: b.y, r: S * 3.4, cor: '190,230,90' }); }
  }
  if (usou) J.ev.push({ k: 'agiu', ato, b }); return usou;
}

// ---------- Mordidas e ferrões ----------
function some(J, b) { const i = J.bichos.indexOf(b); if (i >= 0) J.bichos.splice(i, 1); b.morto = true; }
function come(J, peso, ehCarne, v) { const e = J.eu; J.comeu += peso; J.dieta += ((ehCarne ? 1 : 0) - J.dieta) * (1 - Math.exp(-peso / 11)); J.cred += peso; if (J.nivel < ULTIMO) J.prog += v * REND[J.nivel]; e.hp = Math.min(3, e.hp + v * (ehCarne ? .8 : .5)); J.maiorVazio = Math.max(J.maiorVazio, J.vazio); J.vazio = 0; }
function fere(J, b, dano, de, x, y, modo) {
  if (b.inv > 0 || b.morto || b.parente) return; if (b.fechado > 0) { J.ev.push({ k: 'casca', x, y, b }); if (b.devolve && de !== b && !de.morto && !(de.fechado > 0)) fere(J, de, .7, b, x, y, 'cristal'); return; }
  dano *= b.m.couro; if (b.m.cristal) dano *= .5; b.hp0 = b.hp0 || b.hp; b.hp -= dano; b.ferida = .35; J.ev.push({ k: 'fere', x, y, b, de, modo, dano });
  if (b.eu) { b.inv = 1.25; if (modo === 'mordida') J.cont.mordido++; if (b.hp > .001 && b.hp < 1.1 && J.marcas.length < 6 && !(J.marcado > J.t)) { J.marcado = J.t + 20; const a = difAng(Math.atan2(y - b.y, x - b.x), b.ang); J.marcas.push(Math.round(a * 100) / 100); J.ev.push({ k: 'marca' }); } if (b.m.veneno && modo === 'mordida') fere(J, de, .45 * b.m.veneno, b, x, y, 'veneno'); if (b.hp <= .001) morre(J, de); return; }
  if (modo === 'mordida' && b.m.veneno && !de.morto && de !== b) fere(J, de, .3, b, x, y, 'veneno');
  if (de.eu && b.grupo === CACA && !b.chefe && b.hp > 0 && b.tonto <= 0 && b.r > de.r * 1.12 && !(b.revida > J.t)) { b.revida = J.t + 2; b.gana = 2.6; b.presa = de; b.cacando = .5; b.susto = 0; b.descanso = 0; } // maior que você, ele revida: morder e sair
  if (de.eu) soltaRara(J, b, .3); // ferido por você, pode largar a parte rara sem morrer
  if (b.hp <= 0) { const n = Math.round(lim(3 + 4 * (b.r / J.S) ** 1.4, 3, 11)); carne(J, b.x, b.y, b.r, n, 1.5); J.ev.push({ k: 'estoura', x: b.x, y: b.y, b }); soltaRara(J, b, de.eu ? .85 : .5); if (de.eu) { J.cont.comidos++; if (b.r > J.eu.r) J.cont.grande++; J.cred += 2; if (b.chefe) venceChefe(J, b); else if (b.r > J.eu.r * 1.12) venceMaior(J, b); else talvezCaia(J, b, b.x, b.y); } else de.pontos += 1.5; some(J, b); }
}
function morre(J, de) {
  const e = J.eu; e.morto = true; J.ev.push({ k: 'morreu', x: e.x, y: e.y, de }); if (de) de.pontos += 3;
  J.mortes++; J.estado = 'ovo'; J.espera = 2.6; // renasce do ovo: as partes ficam, meia barra de crescimento se perde
}
function repele(a, b, f) { const d = Math.hypot(b.x - a.x, b.y - a.y) || 1, k = f / d; b.vx += (b.x - a.x) * k; b.vy += (b.y - a.y) * k; }
function morde(J, a, b) { // a tenta morder b
  if (a.parente || b.parente || a.morto || b.morto || a.mord > 0 || a.tonto > 0 || a.fechado > 0 || a.inflado > 0 || !(a.eu || a.grupo === CACA) || b.inv > 0) return;
  const bx = b.toque ? b.toque.x : b.x, by = b.toque ? b.toque.y : b.y, rel = difAng(Math.atan2(by - a.y, bx - a.x), a.ang), frente = Math.abs(rel) < (a.eu ? 1.25 : .8), dente = a.m.mord.find(p => Math.abs(difAng(rel, p.dir)) < .95 || !p.central && Math.abs(difAng(rel, -p.dir)) < .95); if (!frente && !dente) return;
  const q = a.r / (b.r * (b.inflado > 0 ? 1.75 : 1)), S = J.S, mx = (a.x + bx) / 2, my = (a.y + by) / 2; if (q < (a.eu ? costas(a, b) || b.tonto > 0 ? .42 : .6 : .9)) return;
  a.boca = 1;
  if (b.fechado > 0 || protege(b, a.x, a.y) && b.casco > 0) { if (b.fechado <= 0) b.casco -= b.eu ? .25 : a.bote > 0 ? 2 : 1; a.mord = .7; repele(a, b, S * 9); repele(b, a, S * 5); J.ev.push({ k: 'casca', x: mx, y: my, b }); if (b.fechado > 0 && b.devolve) fere(J, a, .7, b, mx, my, 'cristal'); return; }
  if (q > (a.m.bocarra ? .8 : a.eu ? (dente ? 1.04 : 1.12) : 1.18)) {
    if (b.eu) { a.mord = 1.4; a.gana = -5.5; repele(a, b, S * 20); fere(J, b, (dente ? 1 : .8) * (a.revida > J.t - .8 ? 1.5 : 1), a, mx, my, 'mordida'); return; }
    if (b.m.veneno && a.eu) { fere(J, a, .35, b, mx, my, 'veneno'); if (a.morto) return; }
    some(J, b); a.mord = a.eu ? .08 : .9; a.barriga = .5; J.ev.push({ k: 'engole', a, b, x: b.x, y: b.y }); soltaRara(J, b, a.eu ? .85 : .5);
    if (a.eu) { J.cont.comidos++; if (b.r > a.r) J.cont.grande++; come(J, 3 * Math.min(1, b.r / S * 2.2), true, .215 * lim((b.r / S) ** 1.3 * 2.2, .02, 2.2)); talvezCaia(J, b, b.x, b.y); } else { a.pontos += 2; a.energia = Math.min(1.6, a.energia + .6); a.gana = -4; }
  } else { const f = a.eu ? fraqueza(J, a, b) : 1; a.mord = .75; repele(a, b, S * (b.r > a.r ? 5 : 8)); if (f > 1.3) { J.ev.push({ k: 'fraco', x: mx, y: my, b }); if (b.gana < 0 || b.toque) b.tonto = Math.max(b.tonto, .3); } fere(J, b, Math.min(2.4, (dente ? .85 : a.eu && q < .9 ? .2 : .45) * (a.bote > 0 ? 1.7 : 1) * (a.eu ? 1 : .6) * f), a, mx, my, 'mordida'); }
}
// De frente, dente contra dente, o maior leva vantagem.
// O ponto fraco: por trás ou no meio do corpo, tonto de choque, sem fôlego depois de errar o bote, ou quem não viu você chegando (camuflado ou de dentro da tinta).
const costas = (a, b) => !!b.toque || Math.abs(difAng(Math.atan2(a.y - b.y, a.x - b.x), b.ang)) > 1.9;
const fraqueza = (J, a, b) => (costas(a, b) ? 1.5 : b.r > a.r * 1.12 && b.tonto <= 0 ? b.m.mord.length ? .38 : .6 : 1) * (b.tonto > 0 ? 1.4 : 1) * (b.cansa > 0 ? 1.5 : 1) * (a.oculto > .25 || naTinta(J, a) ? 1.6 : 1);
// Onde está cada gomo agora, no mar: círculos da cabeça para a cauda.
function corpoDe(b) { const c = Math.cos(b.ang), s = Math.sin(b.ang); return b.m.segs.map((g, k) => { const [x, y] = verga(g.x, 0, b.curva); return { x: b.x + (x * c - y * s) * b.r, y: b.y + (x * s + y * c) * b.r, r: b.r * g.b * .92, k }; }); }
function espeta(J, a, b) {
  if (a.parente || b.parente || b.ferroado > J.t || b.morto || a.morto) return; const c = Math.cos(a.ang), s = Math.sin(a.ang), S = J.S, eri = a.ericado > 0; let bateu = eri && Math.hypot(a.x - b.x, a.y - b.y) < a.r * 1.75 + b.r, cb = b.m.seg ? [b, ...corpoDe(b)] : [b], X = (a.x + b.x) / 2, Y = (a.y + b.y) / 2;
  if (!bateu) for (const f of a.m.ferroes) { const x = a.x + (f.x * c - f.y * s) * a.r, y = a.y + (f.x * s + f.y * c) * a.r; if (cb.some(o => (x - o.x) ** 2 + (y - o.y) ** 2 < (o.r * 1.04) ** 2)) { bateu = true; X = x; Y = y; break; } }
  if (!bateu) return; b.ferroado = J.t + (eri && a.eu && b.r > a.r * 1.12 ? 2.6 : .55); if (protege(b, X, Y) && b.casco > 0) { b.casco -= .5; J.ev.push({ k: 'casca', x: X, y: Y, b }); return; }
  // num maior, o espinho armado apara um bote e afasta: serve para escapar, não para ganhar de frente
  const maior = a.eu && b.r > a.r * 1.12, atras = maior && costas(a, b), dano = (eri ? .9 : .42) * lim(a.r / b.r, .5, 1.5) ** .5 * (maior ? atras ? 1.5 : .4 : 1); b.mord = Math.max(b.mord, maior ? eri ? .7 : .25 : eri ? 1 : .6); repele(a, b, S * (eri ? 12 : 7)); if (!b.eu && (!maior || eri)) { b.gana = Math.min(b.gana, -2); b.susto = .6; } fere(J, b, b.eu ? Math.min(.35, dano * .6) : dano, a, X, Y, 'ferrao');
}

// ---------- Um instante da gota ----------
function passo(J, dt, cmd) {
  const e = J.eu, S0 = TAM[J.nivel], S1 = TAM[Math.min(ULTIMO, J.nivel + 1)]; J.t += dt; J.vazio += dt;
  if (J.estado === 'ovo') { J.espera -= dt; if (J.espera <= 0) { const c = CAMADAS[camadaDe(e.y)], x = e.x + S0 * 30 * (J.r() < .5 ? -1 : 1), y = Math.min(chao(x) - S0 * 3, c.base - S0 * 8); Object.assign(e, { x, y, vx: 0, vy: 0, morto: false, hp: 3, inv: 2.6, tonto: 0, g: { ...e.g, cor: lim(e.g.cor + Math.round(sino(J.r) * 8), 0, 255) }, casco: e.m.casca > .08 ? 1 : 0 }); J.marcas = []; J.prog *= .5; J.estado = 'nada'; J.ev.push({ k: 'chocou', x, y }); } }
  else if (J.estado === 'nada') {
    J.S += (S0 + (S1 - S0) * Math.min(1, J.prog) - J.S) * Math.min(1, dt * 2.5); e.r = J.S; const livre = e.tonto <= 0;
    if (cmd.correr && e.descanso <= 0 && livre) { e.surto = .36; e.descanso = e.m.folego; J.ev.push({ k: 'arranque', x: e.x, y: e.y }); }
    if (cmd.estalar && livre) age(J, e, 'E'); if (cmd.atacar && livre) age(J, e, 'A'); if (cmd.defender && livre) age(J, e, 'D');
    const f = !livre ? 0 : e.surto > 0 ? 1 : cmd.forca, a = cmd.forca > .05 ? cmd.ang : e.rumo ?? e.ang; if (cmd.forca > .05) e.rumo = cmd.ang;
    empurra(J, e, dt, f > .02 ? a : e.ang, f, e.fechado > 0 ? .4 : 1); if (e.casco < 1 && e.m.casca > .08) e.casco = Math.min(1, e.casco + dt * .12);
    if (J.prog >= 1 && J.nivel < ULTIMO) { J.prog = 0; J.nivel++; e.hp = 3; J.ev.push({ k: J.nivel < ULTIMO ? 'cresceu' : 'pronto' }); }
    const cam = camadaDe(e.y); if (cam > J.maxCam) { J.maxCam = cam; J.ev.push({ k: 'camada', cam }); if (!J.semGomo && gomosDe(e.g) < Math.min(GOMOS, cam)) { e.g = { ...e.g, seg: gomosDe(e.g) + 1 }; e.m = mede(e.g, J.saco); J.ev.push({ k: 'gomo', seg: e.g.seg }); } }
    // se você come mas ninguém morre por perto, um vizinho troca de corpo e larga uma parte
    if (J.cred >= falta(J) + 2.5) { let m = null, md = J.S * 15; for (const b of J.bichos) { if (b.parente) continue; const d = Math.hypot(b.x - e.x, b.y - e.y); if (d > J.S * 3 && d < md) { md = d; m = b; } } if (m) talvezCaia(J, m, m.x, m.y); }
  }
  const S = J.S; clima(J, dt); J.iscas = J.bichos.filter(b => b.m.isca); if (e.m.isca && !e.morto) J.iscas.push(e); J.naTinta = J.nuvens.length > 0 && naTinta(J, e); if (J.eco && (J.eco.t += dt) > 3.2) J.eco = null;
  for (let i = J.chamarizes.length - 1; i >= 0; i--) { const q = J.chamarizes[i]; q.t += dt; q.vx *= Math.exp(-dt * 2); q.vy *= Math.exp(-dt * 2); q.x += q.vx * dt; q.y += q.vy * dt; const m = J.bichos.find(b => b.grupo === CACA && b !== q.dono && (b.x - q.x) ** 2 + (b.y - q.y) ** 2 < (b.r + q.r) ** 2); if (m) { m.barriga = .5; m.boca = 1; m.gana = -4.5; m.presa = null; m.cacando = 0; J.ev.push({ k: 'petisco', x: q.x, y: q.y, carne: 1 }); } if (m || q.t > 5) J.chamarizes.splice(i, 1); }
  for (let i = J.pecas.length - 1; i >= 0; i--) { const p = J.pecas[i]; p.t += dt; p.vx *= Math.exp(-dt * 2); p.vy *= Math.exp(-dt * 2); p.x += p.vx * dt; p.y += p.vy * dt; const dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy); if (!e.morto && d < S * 3) { p.vx += dx / d * S * 30 * dt; p.vy += dy / d * S * 30 * dt; } if (!e.morto && d < S * 1.3) { J.pecas.splice(i, 1); const antes = nivelDe(J.saco[p.tipo]); J.saco[p.tipo]++; J.cont.partes++; e.m = mede(e.g, J.saco); J.novidade = J.t; J.ev.push({ k: 'peca', tipo: p.tipo, rara: p.rara, sobe: nivelDe(J.saco[p.tipo]) > antes ? nivelDe(J.saco[p.tipo]) : 0 }); } else if (p.t > (p.rara ? 45 : 30) || d > S * 45) { J.pecas.splice(i, 1); if (!p.rara) { J.achadas = Math.max(0, J.achadas - 1); J.cred += falta(J) * .6; } } }
  for (let i = J.nuvens.length - 1; i >= 0; i--) { const n = J.nuvens[i]; n.t += dt; if (n.t > (n.tinta ? 5.2 : 4.2)) { J.nuvens.splice(i, 1); continue; } if (n.tinta) continue; for (const b of n.dono.eu ? J.bichos.slice() : e.morto ? [] : [e]) if (b.grupo !== n.dono.grupo && Math.hypot(b.x - n.x, b.y - n.y) < n.r + b.r * .5 && !(b.ardeu > J.t)) { b.ardeu = J.t + .6; fere(J, b, b.eu ? .3 : .42, n.dono, b.x, b.y, 'veneno'); if (!b.eu) { b.gana = -2; b.vx *= .5; b.vy *= .5; } } }
  // comida
  for (let i = J.comida.length - 1; i >= 0; i--) {
    const c = J.comida[i]; c.t += dt; c.vx *= Math.exp(-dt * 3); c.vy *= Math.exp(-dt * 3); c.x += (c.vx + Math.sin(J.t * .7 + c.f) * S * .12) * dt; c.y += (c.vy + Math.cos(J.t * .6 + c.f) * S * .12 - (c.bolha ? S * 2.6 : 0)) * dt; const dx = c.x - e.x, dy = c.y - e.y, d = Math.hypot(dx, dy);
    if (!e.morto && (c.preso > 0 || d < S * (e.m.maior + .8))) {
      if (d < S * 1.25) { J.comida.splice(i, 1); e.boca = Math.max(e.boca, .7); if (c.bolha) { e.hp = Math.min(3, e.hp + .5); J.ev.push({ k: 'bolha', x: c.x, y: c.y }); continue; } if (c.carne) { J.cont.carne++; come(J, .7, true, .07 * c.v); } else { J.cont.planta++; come(J, c.v, false, .044 * e.m.alga * c.v); } J.ev.push({ k: 'petisco', x: c.x, y: c.y, carne: c.carne }); continue; }
      let pega = c.preso > 0; // o tentáculo agarra o que encosta
      if (!pega && e.m.fio.length) { const cs = Math.cos(e.ang), sn = Math.sin(e.ang), lx = (dx * cs + dy * sn) / S, ly = (-dx * sn + dy * cs) / S; for (const p of e.m.fio) for (const [x, y] of p.o) if ((x - lx) ** 2 + (y - ly) ** 2 < .3 || !p.central && (x - lx) ** 2 + (y + ly) ** 2 < .3) pega = true; }
      if (pega) { c.preso = c.preso || 1; c.vx += (-dx / d * S * 15 + e.vx - c.vx) * Math.min(1, dt * 9); c.vy += (-dy / d * S * 15 + e.vy - c.vy) * Math.min(1, dt * 9); } else if (d < S * 2.3) { c.vx -= dx / d * S * 16 * dt; c.vy -= dy / d * S * 16 * dt; }
    }
    if (d > S * 40 || c.carne && c.t > 16 || c.bolha && c.t > 14) J.comida.splice(i, 1);
  }
  if (J.comida.length < 105) alga(J, J.r() < .35);
  // os outros
  J.atras = J.bichos.reduce((n, b) => n + (b.cacando > 0 && b.presa === e ? 1 : 0), 0);
  for (let i = J.bichos.length - 1; i >= 0; i--) {
    // um golpe dentro deste laço pode ter tirado mais de um: daí a conferência
    const b = J.bichos[i]; if (!b) continue; b.idade += dt; b.energia -= dt * (b.grupo === CACA ? .015 : .011) * b.m.massa; if (b.r < b.adulto) b.r = Math.min(b.adulto, b.r + b.adulto * dt * .07);
    if (b.gana > 0) { b.gana -= dt; if (b.gana <= 0) b.gana = -4.5; } else if (b.gana < 0) b.gana = Math.min(0, b.gana + dt);
    if ((b.pensa -= dt) <= 0) { b.pensa = .1 + J.r() * .09; pensa(J, b); if (J.clima && J.clima.agua > .05) b.mov = { ang: J.clima.dir + Math.PI, forca: 1 }; }
    empurra(J, b, dt, b.mov.ang, b.tonto > 0 ? 0 : b.mov.forca, (b.fechado > 0 ? .4 : 1) * (b.grupo === CACA ? Math.min(.8, .72 + .01 * J.nivel) : .73));
    const C = CAMADAS[b.cam], piso = (b.cam ? C.base : chao(b.x)) - b.r * .9; if (b.y > piso) { b.y = piso; if (b.vy > 0) b.vy *= -.3; } else if (b.y < C.topo + b.r) { b.y = C.topo + b.r; if (b.vy < 0) b.vy *= -.3; } const d = Math.hypot(b.x - e.x, b.y - e.y);
    if (b.grupo === PASTA) for (let k = J.comida.length - 1; k >= 0; k--) { const c = J.comida[k]; if (!c.carne && !c.bolha && (c.x - b.x) ** 2 + (c.y - b.y) ** 2 < (b.r + S * .2) ** 2) { J.comida.splice(k, 1); b.pontos += .22 * b.m.alga; b.energia = Math.min(1.5, b.energia + .1 * b.m.alga); b.boca = 1; break; } }
    if (b.sumiu || !b.chefe && (b.idade > b.dura * (b.rara !== null ? 2.5 : 1) || b.grupo === CACA && b.r < escala(J, b.y) * .9 && b.idade > 20 || b.energia <= 0 || b.r < escala(J, b.y) * .27) && d > S * 18) { some(J, b); continue; }
    if (d > S * LONGE) { const q = lugar(J, b.r, false, b.cam); if (q) { b.x = q[0]; b.y = q[1]; b.visto = 0; } else some(J, b); }
  }
  // encontros
  const v = e.morto ? J.bichos.slice() : [e, ...J.bichos];
  for (let i = 0; i < v.length; i++) for (let j = i + 1; j < v.length; j++) {
    const a = v[i], b = v[j]; if (a.morto || b.morto) continue; let dx = b.x - a.x, dy = b.y - a.y, ra = a.r, rb = b.r; const al = a.r * ((a.m.ferrao ? 2 : 1) - (a.m.seg ? a.m.fim : 0)) + b.r * ((b.m.ferrao ? 2 : 1) - (b.m.seg ? b.m.fim : 0)); if (Math.abs(dx) > al || Math.abs(dy) > al) continue; let d = Math.hypot(dx, dy); if (d > al) continue;
    a.toque = b.toque = null; let falta1 = d - ra - rb; // gomo também se toca: a cabeça de um no corpo do outro
    if (b.m.seg) for (const o of corpoDe(b)) { const q = Math.hypot(o.x - a.x, o.y - a.y); if (q - a.r - o.r < falta1) { falta1 = q - a.r - o.r; d = q; dx = o.x - a.x; dy = o.y - a.y; ra = a.r; rb = o.r; b.toque = o; a.toque = null; } }
    if (a.m.seg) for (const o of corpoDe(a)) { const q = Math.hypot(b.x - o.x, b.y - o.y); if (q - b.r - o.r < falta1) { falta1 = q - b.r - o.r; d = q; dx = b.x - o.x; dy = b.y - o.y; ra = o.r; rb = b.r; a.toque = o; b.toque = null; } }
    if (a.grupo !== b.grupo) { if (a.m.ferrao) espeta(J, a, b); if (b.m.ferrao) espeta(J, b, a); } const so = (ra + rb) * .93;
    if (d < so && !a.morto && !b.morto) { if (a.grupo !== b.grupo) { if (!a.toque) morde(J, a, b); if (!b.toque) morde(J, b, a); } if (!a.morto && !b.morto) { const f = (so - d) / (d || 1) * .5 * Math.min(1, dt * 14), ma = b.r / (a.r + b.r), mb = 1 - ma; a.x -= dx * f * ma * 2; a.y -= dy * f * ma * 2; b.x += dx * f * mb * 2; b.y += dy * f * mb * 2; } }
  }
  // ovos e filhotes
  J.nasc = (J.nasc || 0) - dt; if (J.nasc <= 0) { J.nasc = .45; if (J.visita && J.t > J.visita.em && J.estado === 'nada' && !J.clima) chegaVisita(J); if (!(J.clima && J.clima.t > 0)) povoa(J); if (J.familia.length && J.t > J.parenteEm && J.estado === 'nada' && !J.clima && !J.bichos.some(b => b.parente)) { J.parenteEm = J.t + 150 + J.r() * 70; chegaParente(J); } }
  for (let i = J.ovos.length - 1; i >= 0; i--) { const o = J.ovos[i]; if ((o.t -= dt) <= 0) { J.ovos.splice(i, 1); const b = bicho(J, o.g, o.tam * .6, o.x, o.y, o.ger, o.grupo); b.cam = camadaDe(o.y); b.adulto = o.tam; b.rara = o.rara; b.hp = vidaDe(J, b); b.pai = o.pai; J.bichos.push(b); J.cont.nasceu++; J.ev.push({ k: 'nasceu', x: o.x, y: o.y, b }); } }
  J.ger = J.bichos.reduce((a, b) => a + b.ger, 0) / (J.bichos.length || 1);
  // o fundo, as águas frias entre as camadas e a superfície
  if (!e.morto) {
    const fundo = chao(e.x) - e.r * .9; if (e.y > fundo) { e.y = fundo; if (e.vy > 0) e.vy *= -.25; }
    for (let c = 1; c <= CAMADAS.length; c++) { const y = CAMADAS[c - 1].topo, pede = c < CAMADAS.length ? CAMADAS[c].pede : ULTIMO; if (J.nivel < pede && e.y < y + e.r * 1.1 && e.y > y - S * 6) { if (e.vy < -S) J.ev.push({ k: 'frio', x: e.x, y, cam: c, pede }); e.y = y + e.r * 1.1; e.vy = Math.max(e.vy, S * 4); } }
    if (e.y < SUPERFICIE + e.r * .6 && J.estado === 'nada') { J.estado = 'subiu'; J.ev.push({ k: 'subiu', x: e.x, y: e.y }); }
  }
}
// ---------- Catástrofes: raras, sem hora marcada, e quem morre morre pelo corpo que tem ----------
const CHANCE = .0019, AVISO = 6;
function clima(J, dt) {
  const e = J.eu, S = J.S;
  if (!J.clima) {
    if (J.semClima || J.estado !== 'nada' || J.nivel < 1 || J.t < J.calma || J.r() > CHANCE * dt) return;
    comecaClima(J, J.climas.length ? (J.climas[J.climas.length - 1].k === 'ar' ? 'agua' : 'ar') : J.r() < .5 ? 'ar' : 'agua');
  }
  const c = J.clima; if (!c) return; c.t += dt; if (c.t < 0) { c.aviso = 1 + c.t / AVISO; return; }
  c.aviso = 1; if (!c.puxa) c.puxa = lim(.6 * J.bichos.reduce((a, b) => a + b.m.nado, 0) / (J.bichos.length || 1), 3.4, 6.6);
  if (!c.antes) { const v = J.bichos; c.antes = { caca: v.filter(b => b.grupo === CACA && b.r > S * 1.15).length, todos: v.length, r: v.reduce((a, b) => a + b.r / S, 0) / v.length, nado: v.reduce((a, b) => a + b.m.nado, 0) / v.length, perseguia: v.find(b => b.cacando > 0 && b.presa === e) || null }; J.ev.push({ k: 'clima', c }); }
  const dura = c.k === 'ar' ? 17 : 13.5, mata = b => { c.mortos.push({ r: b.r / S, caca: b.grupo === CACA && b.r > S * 1.15, nado: b.m.nado }); if (b === c.antes.perseguia || b.presa === e && b.cacando > 0) c.salvou = true; J.ev.push({ k: 'estoura', x: b.x, y: b.y, b, clima: c.k }); if (c.k === 'ar') carne(J, b.x, b.y, b.r, Math.round(lim(3 * b.r / S, 1, 6)), 2); soltaRara(J, b, .6); some(J, b); };
  if (c.k === 'ar') {
    c.calor = suave(0, 2.5, c.t) * suave(dura, dura - 3, c.t);
    if (J.r() < dt * 1.5) { const x = e.x + (J.r() - .5) * S * 20, y = Math.min(chao(x) - S, e.y + S * (6 + J.r() * 8)); for (let i = 0; i < 3; i++) J.comida.push({ x: x + sino(J.r) * S * 1.5, y: y + i * S * 1.3, r: S * (.35 + J.r() * .25), bolha: 1, carne: 0, v: 0, f: J.r() * 9, vx: 0, vy: 0, t: 0 }); }
    for (let i = J.bichos.length - 1; i >= 0; i--) { const b = J.bichos[i]; if (b.parente || b.chefe) continue; const q = b.r / S * (.62 + .25 * b.m.massa + .13 / b.m.ritmo); b.hp -= c.calor * dt * (.5 * Math.max(0, q - 1.02) + .01); if (q > 1.02) b.ferida = Math.max(b.ferida, .12); if (b.hp <= 0) mata(b); }
    if (!e.morto && J.estado === 'nada') e.hp -= c.calor * dt * .15 * Math.sqrt(e.m.massa); // as bolhas devolvem o ar
  } else {
    const t = c.t / 4.5 % 1; c.agua = Math.sin(Math.PI * lim(t / .78, 0, 1)) ** .6 * (c.t < dura ? 1 : 0); const F = c.agua * c.puxa;
    const leva = (b, pode) => { const k = lim((S / b.r) ** .2, .8, 1.15), f = F * k * S, dx = Math.cos(c.dir), dy = Math.sin(c.dir); b.x += dx * f * dt; b.y += dy * f * dt; const contra = -(b.vx * dx + b.vy * dy); return Math.max(0, 1 - contra * pode / (f * .93 + .01) - .06) * c.agua; };
    for (let i = J.bichos.length - 1; i >= 0; i--) { const b = J.bichos[i]; if (b.parente || b.chefe) continue; const p = leva(b, 1); b.hp -= p * dt * .42 * lim((S / b.r) ** .5, .7, 1.3); if (p > .25) b.ferida = Math.max(b.ferida, .1); if (b.hp <= 0) mata(b); }
    if (!e.morto && J.estado === 'nada') { const p = leva(e, 1.12); c.arrasta = p; e.hp -= p * dt * .34; }
    for (const a of J.comida) { a.x += Math.cos(c.dir) * F * S * .8 * dt; a.y += Math.sin(c.dir) * F * S * .8 * dt; }
  }
  if (e.hp <= 0 && !e.morto && J.estado === 'nada') { e.hp = 0; c.levou = true; morre(J, null); }
  if (c.t >= dura) {
    const v = J.bichos, d = { caca: v.filter(b => b.grupo === CACA && b.r > S * 1.15).length, todos: v.length, r: v.reduce((a, b) => a + b.r / S, 0) / (v.length || 1), nado: v.reduce((a, b) => a + b.m.nado, 0) / (v.length || 1) };
    c.depois = d; J.climas.push(c); J.clima = null; J.calma = J.t + 130; J.porte = c.k === 'ar' ? .87 : 1.06; J.porteT = J.t + 50; J.ev.push({ k: 'climaFim', c });
  }
}
function comecaClima(J, k) { J.clima = { k, t: -AVISO, aviso: 0, calor: 0, agua: 0, dir: J.r() * TAU, mortos: [], em: J.t, ger: J.ger }; J.ev.push({ k: 'climaAviso', c: J.clima }); }
// ---------- A história da partida, só com o que aconteceu ----------
const junta = v => v.length < 2 ? v.join('') : v.slice(0, -1).join(', ') + ' e ' + v[v.length - 1];
const ROMANO = ['', '', ' II', ' III', ' IV', ' V', ' VI', ' VII', ' VIII', ' IX', ' X'], nomeDe = J => J.nome + (ROMANO[J.mortes + 1] ?? ' ' + (J.mortes + 1)); // cada ovo que choca é o próximo da linhagem
const limpaNome = (v, max = 12) => (typeof v === 'string' ? v : '').replace(/[^\p{L}\p{N} '-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, max);
function historia(J) {
  const l = [], c = J.cont, G = Math.round(J.ger), dita = J.eu.g.p.map(([t, e]) => PECAS[t].um + ' ' + ENCAIXE[e]), nome = J.comeu < 3 ? 'bicho' : DIETAS[dietaDe(J)], eu = nomeDe(J);
  l.push(dita.length ? `${eu} virou um ${nome} com ${junta(dita)}.` : `${eu} ficou um ${nome} sem nenhuma parte.`);
  if (J.pais.length) l.push(`Nasceu de ${junta(J.pais.map(p => p.n))}.`);
  const m = mudou(J.inicio, retrato(J))[0], n = c.comidos, d = Math.round(m.v * 10), dez = `${d} em cada 10 têm`;
  if (G >= 3 && m.z > .45) l.push(`Em ${G} gerações, os outros ${{ nado: 'ficaram ' + Math.round(m.v * 100) + '% mais rápidos', medo: 'aprenderam a fugir de mais longe', ferrao: 'se armaram: ' + dez + ' espinho ou veneno', casca: 'se fecharam: ' + dez + ' casca', sente: 'ficaram atentos: ' + dez + ' olhos ou sensores' }[m.k]}.`);
  else l.push(n ? `Comeu ${n} ${n > 1 ? 'bichos' : 'bicho'} e o mar chegou à geração ${G}.` : `Viveu de algas até a geração ${G}.`);
  const s = J.climas.concat(J.clima && J.clima.antes ? [J.clima] : []).sort((x, y) => (y.salvou ? 99 : 0) + y.mortos.length - (x.salvou ? 99 : 0) - x.mortos.length)[0];
  if (s) { const k = s.mortos.filter(q => q.caca).length, q = s.k === 'ar' ? 'A água sem ar' : 'A correnteza', T = s.mortos.length; l.push(s.salvou ? `${q} levou o caçador que vinha atrás de ${J.nome}.` : k > 1 ? `${q} levou ${k} caçadores de uma vez.` : T ? `${q} levou ${T} ${T > 1 ? 'bichos' : 'bicho'}, e ${J.nome} ficou.` : `${q} passou e não levou ninguém.`); if (s.levou) l[l.length - 1] = `${q} levou ${T ? T + (T > 1 ? ' bichos' : ' bicho') + ' e ' : ''}${J.nome}, mas o ovo chocou.`; }
  else if (c.grande) l.push(`Derrubou ${c.grande} ${c.grande > 1 ? 'bichos maiores' : 'bicho maior'}.`); else if (c.mordido) l.push(`Os caçadores morderam ${c.mordido} ${c.mordido > 1 ? 'vezes' : 'vez'}.`);
  if (J.mortes) l.push(`A linhagem passou por ${J.mortes + 1} vidas.`); if (c.parentes) l.push(`${c.parentes} ${c.parentes > 1 ? 'parentes nadaram' : 'parente nadou'} ao lado de ${J.nome}.`); if (c.chefes) l.push(`Venceu ${c.chefes} ${c.chefes > 1 ? 'chefões de visita' : 'chefão de visita'}.`); return l;
}
// Troca o corpo: só vale com partes que você tem e nos lugares que já abriram.
function monta(J, p, seg = gomosDe(J.eu.g)) {
  const n = new Array(NP).fill(0); for (const [t] of p) n[t]++; if (seg > J.maxCam || !corpoVale(p, seg) || p.length > lugaresDe(J.nivel, seg) || n.some((k, t) => k > J.saco[t])) return false;
  const e = J.eu; e.g = { ...e.g, seg, p: p.map(q => q.slice()) }; e.m = mede(e.g, J.saco); e.casco = e.m.casca > .08 ? 1 : 0; e.inv = Math.max(e.inv, 1.2); return true;
}
// O jeito de quem jogou vira o jeito do bicho, para um dia poder visitar outra gota.
function meuBicho(J) { const c = J.cont, b = v => lim(Math.round(v * 255), 0, 255); return { ...J.eu.g, jeito: [b(.45 + c.grande * .1 + J.dieta * .3), b(.25 + .5 / (1 + c.mordido)), b(J.dieta), b(.6)] }; }
// ---------- Guardar e continuar ----------
function guarda(J) {
  const g = (grupo, n) => J.bichos.filter(b => b.grupo === grupo && !b.chefe).sort((a, b) => proveito(b) - proveito(a)).slice(0, n).map(b => codifica({ ...b.g, p: b.g.p.filter(q => PECAS[q[0]].d !== RARA) })), n = v => Math.round(v * 1000) / 1000;
  return { v: 2, pais: J.pais.map(p => ({ ...p })), nome: J.nome, marcas: J.marcas.slice(), nivel: J.nivel, prog: n(J.prog), x: Math.round(J.eu.x), y: Math.round(J.eu.y), t: Math.round(J.t), dieta: n(J.dieta), comeu: Math.round(J.comeu), cred: n(J.cred), achadas: J.achadas, maxCam: J.maxCam, mortes: J.mortes, vencidos: J.vencidos.slice(), ger: n(J.ger), eu: codifica(J.eu.g), saco: J.saco.slice(), cont: { ...J.cont }, pasto: g(PASTA, 14), caca: g(CACA, 5), inicio: { nado: n(J.inicio.nado), medo: n(J.inicio.medo), ferrao: n(J.inicio.ferrao), casca: n(J.inicio.casca), sente: n(J.inicio.sente), g: codifica(J.inicio.g) }, climas: J.climas.slice(-6).map(c => ({ k: c.k, n: c.mortos.length, c: c.mortos.filter(q => q.caca).length, s: !!c.salvou, l: !!c.levou })) };
}
// As partes que se tem. Quem salvou antes das peças novas tem uma lista mais curta: o resto entra como zero.
const leSaco = v => Array.isArray(v) && v.length >= 17 && v.length <= NP && v.every(k => Number.isInteger(k) && k >= 0 && k <= 999) ? v.concat(new Array(NP - v.length).fill(0)) : null;
// Os pais, para quem nasceu de dois moradores da lagoa. Save antigo não tem: fica vazio.
const lePais = v => Array.isArray(v) ? v.slice(0, 2).map(p => p && { id: Number.isFinite(p.id) ? p.id : 0, n: limpaNome(p.n, 18), c: p.c }).filter(p => p && p.n && decodifica(p.c)) : [];
// Lê o que foi guardado no aparelho. Se algo estiver fora do lugar, devolve null e o jogo começa do zero.
function continua(d, semente) {
  const num = (v, a, b) => typeof v === 'number' && v >= a && v <= b, int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b; if (!d || d.v !== 2 || !int(d.nivel, 0, ULTIMO) || !num(d.prog, 0, 1) || !num(d.x, -1e7, 1e7) || !num(d.y, SUPERFICIE, 0) || !num(d.t, 0, 1e7) || !num(d.dieta, 0, 1) || !num(d.comeu, 0, 1e7) || !num(d.cred, 0, 1e4) || !int(d.achadas, 0, 1e4) || !int(d.maxCam, 0, 3) || !int(d.mortes, 0, 1e5) || !num(d.ger, 1, 1e5)) return null;
  d = { ...d, saco: leSaco(d.saco) }; if (!d.saco || !Array.isArray(d.pasto) || !Array.isArray(d.caca) || d.pasto.length > 14 || d.caca.length > 5 || !d.cont || !d.inicio || !Array.isArray(d.climas) || d.climas.length > 6) return null;
  const eu = decodifica(d.eu), ini = decodifica(d.inicio.g), le = (v, grupo) => v.map(c => [decodifica(c), grupo]).filter(q => q[0]); if (!eu || !ini || eu.p.some(q => !d.saco[q[0]]) || gomosDe(eu) > d.maxCam || eu.p.length > lugaresDe(d.nivel, gomosDe(eu))) return null; for (const k of ['nado', 'medo', 'ferrao', 'casca', 'sente']) if (!num(d.inicio[k], 0, 1e3)) return null;
  const nome = limpaNome(d.nome); if (!nome || !Array.isArray(d.marcas) || d.marcas.length > 6 || !d.marcas.every(v => num(v, -4, 4))) return null; const J = novoJogo(semente, { nome, pais: lePais(d.pais) }); Object.assign(J, { nivel: d.nivel, prog: Math.min(d.prog, .99), t: d.t, dieta: d.dieta, comeu: d.comeu, cred: d.cred, achadas: d.achadas, marcas: d.marcas.slice(), maxCam: d.maxCam, mortes: d.mortes, ger: d.ger, saco: d.saco.slice(), calma: d.t + 60, S: TAM[d.nivel], bichos: [], comida: [], ovos: [] }); for (const k in J.cont) if (int(d.cont[k], 0, 1e7)) J.cont[k] = d.cont[k];
  J.S += (TAM[Math.min(ULTIMO, d.nivel + 1)] - J.S) * J.prog; const e = J.eu; Object.assign(e, { g: eu, m: mede(eu, J.saco), r: J.S, x: d.x, y: Math.min(d.y, chao(d.x) - J.S), inv: 3 }); e.casco = e.m.casca > .08 ? 1 : 0;
  J.climas = d.climas.filter(c => c && (c.k === 'ar' || c.k === 'agua') && int(c.n, 0, 99) && int(c.c, 0, c.n)).map(c => ({ k: c.k, salvou: !!c.s, levou: !!c.l, mortos: Array.from({ length: c.n }, (_, i) => ({ caca: i < c.c })) })); J.parenteEm = d.t + 20; J.vencidos = Array.isArray(d.vencidos) ? d.vencidos.filter(v => int(v, 0, 2 ** 32)).slice(-60) : []; enche(J, [...le(d.pasto, PASTA), ...le(d.caca, CACA)]); J.inicio = { ...d.inicio, g: ini, ger: 1 }; J.ev.length = 0; return J;
}
// Monta sozinho: só para a abertura e as partidas de teste.
const GOSTO = { flagelo: [4, 3], jato: [4, 3], nadadeira: [2, 3, 4], presas: [0, 1], bocarra: [0, 1], garra: [1, 0, 2], casca: [4, 2, 3, 1], cristal: [4, 2], espinho: [2, 4, 3, 1], veneno: [4, 3, 2], raspador: [0, 1], pelos: [2, 3, 1], olho: [1, 2, 0], antena: [1, 2, 0], tentaculo: [1, 0, 2], choque: [2, 3, 1, 0], raio: [0, 2, 1], tinta: [3, 4, 2], balao: [2, 3, 1], cauda: [4, 3], isca: [1, 0, 2], camufla: [2, 3, 1], eco: [1, 0, 2] };
const PREFERE = ['flagelo', 'nadadeira', 'presas', 'espinho', 'raspador', 'casca', 'garra', 'veneno', 'tinta', 'choque', 'cauda', 'balao'];
function montaSozinho(J, acaso) {
  const seg = gomosDe(J.eu.g), todos = Array.from({ length: NE + seg }, (_, i) => i);
  const t = []; J.saco.forEach((n, i) => { if (n) for (let k = 0; k < 1; k++) t.push([i, (acaso ? J.r() : 0) + (PECAS[i].d === RARA ? -9 : PREFERE.indexOf(PECAS[i].k) < 0 ? 5 : PREFERE.indexOf(PECAS[i].k) * .4) + k * 4]); });
  t.sort((a, b) => a[1] - b[1]); const p = []; let rara = false; for (const [i] of t) { if (p.length >= lugaresDe(J.nivel, seg)) break; if (PECAS[i].d === RARA) { if (rara) continue; rara = true; } const v = (acaso ? todos.sort(() => J.r() - .5) : GOSTO[PECAS[i].k].concat([2, 5, 6, 3, 7, 1, 0, 4]).filter(e => e < NE + seg)).find(e => !p.some(q => q[1] === e)); if (v !== undefined) p.push([i, v]); }
  return monta(J, p);
}
// O filhote já nasce com uma parte comum de um dos pais.
function herda(J, t) { if (!Number.isInteger(t) || !PECAS[t] || PECAS[t].d === RARA) return false; J.saco[t]++; J.cont.partes++; return monta(J, [[t, GOSTO[PECAS[t].k][0]]]); }
// Um piloto simples: joga a abertura e as partidas de teste. estilo: 'herb', 'oni' ou 'carn'.
function piloto(J, hab = 1, estilo = 'oni') {
  const e = J.eu, S = J.S; let fx = 0, fy = 0, perigo = 0, alvo = null, m = 1e9, correr = false, atacar = false, defender = false; const quer = estilo === 'herb' ? [1, 0] : estilo === 'carn' ? [.28, 1] : J.dieta > .55 ? [1, .45] : [.55, 1], ata = pronta(J, e, 'A') <= 0, def = pronta(J, e, 'D') <= 0;
  for (const b of J.bichos) {
    if (b.parente) continue; const d = Math.hypot(b.x - e.x, b.y - e.y) - b.r - e.r;
    if (b.grupo === CACA && b.r > e.r * (e.m.bocarra ? 1.24 : 1.08) && d < S * 6.5 * hab) { const k = (1 - d / (S * 6.5 * hab)) ** 2 * (b.cacando > 0 ? 2.2 : 1) * (b.tonto > 0 ? .2 : 1); fx -= (b.x - e.x) / (d + e.r + b.r) * k; fy -= (b.y - e.y) / (d + e.r + b.r) * k; perigo = Math.max(perigo, k); if (d < S * 1.8 && b.cacando > 0) { correr = true; if (def) defender = true; if (ata && d < S * 1.5) atacar = true; } }
    else if (quer[1] && b.r < e.r * (e.m.bocarra ? 1.2 : .88) && d < S * 11) { const q = (d / S + (fura(b) ? 3.5 * hab : 0) + 2) / (1.5 + b.r / S) / quer[1]; if (q < m) { m = q; alvo = b; } }
  }
  for (const c of J.comida) { const k = c.bolha ? 0 : c.carne ? (estilo === 'herb' ? 0 : 1.4) : .9 * quer[0]; if (!k) continue; const q = (Math.hypot(c.x - e.x, c.y - e.y) / S + 1) / k; if (q < m) { m = q; alvo = c; } }
  for (const p of J.pecas) { const d = Math.hypot(p.x - e.x, p.y - e.y) / S; if (d < 16 && d / 5 < m) { m = d / 5; alvo = p; } }
  const cam = camadaDe(e.y), pede = cam < 3 ? CAMADAS[cam + 1].pede : ULTIMO; if (J.nivel >= pede) alvo = { x: e.x + S * 2 * Math.sin(J.t * .3), y: e.y - S * 9 }; else if (e.y < CAMADAS[cam].topo + S * 14 && !(J.clima && J.clima.t > 0)) fy += .35;
  if (J.clima && J.clima.calor > 0) { let q = 1e9; for (const c of J.comida) if (c.bolha) { const d = Math.hypot(c.x - e.x, c.y - e.y); if (d < q) { q = d; alvo = c; } } }
  let ax = 0, ay = 0; if (alvo) { const d = Math.hypot(alvo.x - e.x, alvo.y - e.y) || 1; ax = (alvo.x - e.x) / d; ay = (alvo.y - e.y) / d; if (alvo.g && d < S * 4.5) { if (hab > .4) correr = true; if (ata) atacar = true; } }
  if (J.clima && J.clima.agua > .1) { ax = ax * .25 - Math.cos(J.clima.dir) * 1.6 * hab; ay = ay * .25 - Math.sin(J.clima.dir) * 1.6 * hab; correr = hab > .6; }
  const k = perigo > .12 ? 2.6 : 1; ax = ax * (perigo > .5 ? .2 : 1) + fx * k; ay = ay * (perigo > .5 ? .2 : 1) + fy * k; if (!ax && !ay) { ax = Math.cos(J.t * .1); ay = Math.sin(J.t * .1); }
  const ang = Math.atan2(ay, ax); return { ang, forca: Math.abs(difAng(ang, e.ang)) > 1.2 ? .35 : 1, correr, atacar, defender };
}
