// ===== Lagoa: onde mora quem chegou à superfície. Só regras, sem tela; quem pinta é a Pintura. =====
// Nada aqui tem hora marcada, conta tempo ou se perde: os bichos vivem sozinhos e ninguém passa fome.
const JEITOS = [
  { n: 'Valente', t: 'Chega primeiro em tudo.', passo: 1.15, perto: 0 }, { n: 'Curioso', t: 'Vem ver onde você toca.', passo: 1, perto: 0 }, { n: 'Brincalhão', t: 'Corre atrás dos outros e pula da água.', passo: 1.1, perto: 0 },
  { n: 'Tranquilo', t: 'Boia devagar, sem pressa.', passo: .62, perto: 0 }, { n: 'Tímido', t: 'Gosta das plantas e espera os outros comerem.', passo: .85, perto: 95 }];
// Lê um morador guardado. O registro da versão anterior só tinha nome, corpo, partes, marcas, história e data.
function leMorador(m, i) {
  if (!m || typeof m !== 'object') return null; const g = decodifica(m.c), n = limpaNome(m.n), int = (v, b) => Number.isInteger(v) && v >= 0 && v <= b ? v : 0; if (!g || !n || !leSaco(m.p)) return null;
  return { id: Number.isFinite(m.id) ? m.id : Number.isFinite(m.em) ? m.em : i + 1, n: limpaNome(m.n, 18), c: m.c, p: leSaco(m.p), m: Array.isArray(m.m) ? m.m.filter(v => Number.isFinite(v) && Math.abs(v) <= 4).slice(0, 6) : [], h: Array.isArray(m.h) ? m.h.filter(l => typeof l === 'string' && l.length < 260 && /^[\p{L}\p{N} .,:%'-]+$/u.test(l)).slice(0, 6) : [], em: Number.isFinite(m.em) ? m.em : 0, pais: Array.isArray(m.pais) ? m.pais.filter(Number.isFinite).slice(0, 2) : [], f: int(m.f, 9999), e: int(m.e, 9999), ex: m.ex === true };
}
// O temperamento sai de como você jogou: quem enfrentou os grandes é valente, quem nunca foi mordido é sossegado.
function jeitoDe(m) { const g = decodifica(m.c), [cor, medo] = g.jeito; let s = 0; for (const c of m.c) s = s * 31 + c.charCodeAt(0) >>> 0; return cor > 200 ? 0 : medo > 185 ? [3, 4, 1][s % 3] : [1, 2, 2, 4, 0][s % 5]; }
const dietaDoMorador = m => { const d = decodifica(m.c).jeito[2] / 255; return DIETAS[d < .34 ? HERB : d > .66 ? CARN : ONI]; };

function novaLagoa(lista, semente) {
  const L = { r: sorteio(semente), t: 0, larg: 600, fundo: 400, bichos: [], petiscos: [], ev: [], dedo: null, visto: -99 }; for (const m of lista) entraNaLagoa(L, m); return L;
}
function medidaLagoa(L, w, fundo) { L.larg = Math.max(w * 1.25, 300 + L.bichos.length * 95); L.fundo = fundo; for (const b of L.bichos) { b.x = lim(b.x, 30, L.larg - 30); b.y = Math.min(b.y, fundo - 30); } }
function entraNaLagoa(L, m, chegando) {
  const g = decodifica(m.c), r = L.r, b = { reg: m, id: L.bichos.length + 1, g, m: mede(g, m.p), marcas: m.m, eu: true, grupo: 2, jeito: jeitoDe(m), r: 20 + (g.cor % 5), x: 40 + r() * (L.larg - 80), y: 60 + r() * Math.max(40, L.fundo - 130), vx: 0, vy: 0, ang: r() * TAU, w: 0, fase: r() * 9, curva: 0, forca: .5, boca: 0, barriga: 0, ferida: 0, surto: 0, susto: 0, tonto: 0, fechado: 0, ericado: 0, feliz: 0, alvo: null, muda: 0, carinho: 0, amigo: null, fora: false };
  if (chegando) { b.x = chegando.x; b.y = -70; b.vy = 20; b.vx = 40; b.fora = true; b.feliz = 3; } L.bichos.push(b); return b;
}
// toque na água: cai um punhado de petiscos
function jogaPetisco(L, x, y) { const r = L.r, n = 4; for (let i = 0; i < n && L.petiscos.length < 30; i++) L.petiscos.push({ x: x + (r() - .5) * 40, y: Math.max(4, y) + (r() - .5) * 20, t: 0, f: r() * 9 }); L.ev.push({ k: 'pingo', x, y: Math.max(4, y) }); }
const noDedo = (L, x, y) => { let m = null, d = 1e9; for (const b of L.bichos) { const q = Math.hypot(b.x - x, b.y - y) - b.r * b.m.maior * .7; if (q < 14 && q < d) { d = q; m = b; } } return m; };
// carinho: passar o dedo no bicho. Ele fecha os olhos, solta corações e, se gostar muito, pula.
function afaga(L, b, dist) { b.carinho += dist; b.feliz = Math.max(b.feliz, .7); if (b.carinho > 55) { b.carinho = 0; b.mimos = (b.mimos || 0) + 1; b.feliz = 1.6; L.ev.push({ k: 'coracao', x: b.x, y: b.y - b.r, b }); if (b.mimos % 4 === 0) { b.pula = true; b.amigo = null; } } }
function escolheAlvo(L, b, sel) {
  const r = L.r, J = b.jeito, livre = () => ({ x: 30 + r() * (L.larg - 60), y: 40 + r() * (L.fundo - 90) }); b.amigo = null; b.muda = 3 + r() * 5;
  const pai = b.reg.pais.length && r() < .55 ? L.bichos.find(o => b.reg.pais.includes(o.reg.id)) : null; if (pai) { b.amigo = pai; b.muda = 9; return; }
  if (J === 2 && L.bichos.length > 1 && r() < .6) { const v = L.bichos.filter(o => o !== b); b.amigo = v[Math.floor(r() * v.length)]; if (r() < .25) { b.pula = true; b.amigo = null; } return; }
  if (J === 1 && L.t - L.visto < 9 && L.dedo) { b.alvo = { x: L.dedo.x + (r() - .5) * 70, y: L.dedo.y + (r() - .5) * 50 }; b.muda = 2; return; }
  b.alvo = livre(); if (J === 3) b.alvo.y = 34 + r() * 70; if (J === 4) b.alvo = { x: lim(Math.round(b.alvo.x / 130) * 130 + 20, 30, L.larg - 30), y: L.fundo - 50 - r() * 40 }; if (J === 0) b.alvo.x = b.x < L.larg / 2 ? L.larg - 50 : 50;
}
function passoLagoa(L, dt, sel, lugarSel) {
  L.t += dt;
  for (let i = L.petiscos.length - 1; i >= 0; i--) { const p = L.petiscos[i]; p.t += dt; p.y = Math.min(L.fundo - 16, p.y + 16 * dt); p.x += Math.sin(L.t * 1.4 + p.f) * 8 * dt; if (p.t > 40) L.petiscos.splice(i, 1); }
  for (const b of L.bichos) {
    for (const k of ['feliz', 'surto', 'barriga']) if (b[k] > 0) b[k] -= dt; b.boca *= Math.exp(-dt * 6);
    if (b.fora) { b.vy += 430 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.ang = Math.atan2(b.vy, b.vx); b.x = lim(b.x, 20, L.larg - 20); if (b.y > 6 && b.vy > 0) { b.fora = false; b.vy *= .45; L.ev.push({ k: 'agua', x: b.x, b }); } continue; }
    b.muda -= dt; let tx, ty, f = .5; const quieto = b === sel;
    let c = null, d = 620; if (!quieto) for (const p of L.petiscos) { const q = Math.hypot(p.x - b.x, p.y - b.y) * (b.jeito === 0 ? .6 : 1); if (q < d && !(JEITOS[b.jeito].perto && p.t < 5 && L.bichos.some(o => o !== b && Math.hypot(o.x - p.x, o.y - p.y) < JEITOS[b.jeito].perto))) { d = q; c = p; } }
    if (quieto && lugarSel) { const q = Math.hypot(lugarSel.x - b.x, lugarSel.y - b.y); tx = lugarSel.x + Math.cos(L.t * .7) * 26; ty = lugarSel.y + Math.sin(L.t * 1.1) * 12; f = lim(q / 90, .22, 1); }
    else if (b.pula) { tx = b.x + Math.cos(b.ang) * 60; ty = b.y > 80 && !b.toma ? b.y - 30 : -60; f = 1.5; if (b.y < 26) { b.pula = false; b.fora = true; b.vy = -235 - L.r() * 50; b.vx = (Math.cos(b.ang) < 0 ? -1 : 1) * 75; L.ev.push({ k: 'agua', x: b.x, b }); continue; } }
    else if (c) { tx = c.x; ty = c.y; f = 1; if (Math.hypot(c.x - b.x, c.y - b.y) < b.r * 1.2) { L.petiscos.splice(L.petiscos.indexOf(c), 1); b.boca = 1; b.barriga = .5; b.feliz = .9; L.ev.push({ k: 'comeu', x: c.x, y: c.y, b }); } else if (Math.hypot(c.x - b.x, c.y - b.y) < b.r * 3) b.boca = Math.max(b.boca, .8); }
    else { if (b.muda <= 0 || !b.alvo && !b.amigo) escolheAlvo(L, b); if (b.amigo) { const q = Math.hypot(b.amigo.x - b.x, b.amigo.y - b.y); tx = b.amigo.x - Math.cos(b.amigo.ang) * 46; ty = b.amigo.y - Math.sin(b.amigo.ang) * 46; f = lim(q / 120, .25, .95); } else if (b.alvo) { tx = b.alvo.x; ty = b.alvo.y; if (Math.hypot(tx - b.x, ty - b.y) < 34) { f = .12; b.muda -= dt * 2; } } else continue; }
    const dif = difAng(Math.atan2(ty - b.y, tx - b.x), b.ang), w = lim(dif * 4, -3.4, 3.4); b.w += (w - b.w) * Math.min(1, dt * 7); b.ang += b.w * dt; b.curva += (lim(b.w / 4, -1, 1) - b.curva) * Math.min(1, dt * 6); b.forca += (Math.min(1, f) - b.forca) * Math.min(1, dt * 4);
    const v = (34 + 6 * b.m.nado) * f * JEITOS[b.jeito].passo * Math.max(.2, Math.cos(dif)); b.vx += (Math.cos(b.ang) * v - b.vx) * Math.min(1, dt * 3.4); b.vy += (Math.sin(b.ang) * v - b.vy) * Math.min(1, dt * 3.4);
    for (const o of L.bichos) if (o !== b && !o.fora) { const dx = b.x - o.x, dy = b.y - o.y, q = Math.hypot(dx, dy) || 1, s = (b.r + o.r) * (o === sel ? 2.3 : 1.25); if (q < s) { b.vx += dx / q * (s - q) * 5 * dt; b.vy += dy / q * (s - q) * 5 * dt; } }
    b.x = lim(b.x + b.vx * dt, 24, L.larg - 24); b.y = lim(b.y + b.vy * dt, b.pula ? 0 : 22, L.fundo - 40); b.fase += dt * BATE * b.m.ritmo * (.25 + .6 * b.forca);
  }
}

