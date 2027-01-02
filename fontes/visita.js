// ===== Visita e mudança: o bicho vira número, e o número volta a ser bicho. Sem tela. =====
// Visita: só algarismos no link. Serve para aparecer no mar de outra pessoa, nunca para virar o bicho dela.
const ENDERECO = 'https://evolucao.vitorsilverio.dev/';
const LETRAS = " abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'-áàâãéêíóôõúüçÁÀÂÃÉÊÍÓÔÕÚÜÇ";
function paraVisita(v) { // v: { n, g, p (cópias de cada parte), m (marcas) }
  const c = codifica(v.g), n = [...limpaNome(v.n, 18)].map(l => LETRAS.indexOf(l)).filter(i => i >= 0), m = v.m.slice(0, 6).map(a => lim(Math.round((a + 4) / 8 * 255), 0, 255)), q = []; v.g.p.forEach(([t], i) => { q[i >> 2] = (q[i >> 2] | 0) | (Math.max(1, nivelDe(v.p[t])) - 1) << (i & 3) * 2; }); // dois bits de nível por parte
  if (!n.length) n.push(1); const b = [1, n.length, ...n, m.length, ...m, q.length, ...q, c.length, ...[...c].map(l => ABC.indexOf(l))]; b.push(...soma16(b)); let x = 0n; for (const k of b) x = x * 256n + BigInt(k); return x.toString();
}
// Qualquer coisa fora do formato devolve null. No fim escreve de novo e compara: só passa o que o jogo escreveria.
function leVisita(s) {
  if (typeof s !== 'string' || !/^[1-9]\d{39,299}$/.test(s)) return null; const b = []; let x = BigInt(s); while (x > 0n) { b.unshift(Number(x & 255n)); x >>= 8n; }
  const conf = soma16(b.slice(0, -2)); if (b[0] !== 1 || b[b.length - 2] !== conf[0] || b[b.length - 1] !== conf[1]) return null;
  let i = 1; const pega = k => { const v = b.slice(i, i + k); i += k; return v; }, nn = pega(1)[0]; if (!(nn >= 1 && nn <= 18)) return null; const n = pega(nn).map(k => LETRAS[k] ?? '').join(''), nm = pega(1)[0]; if (!(nm <= 6)) return null; const m = pega(nm).map(v => Math.round((v / 255 * 8 - 4) * 1000) / 1000), q = pega(pega(1)[0]), nc = pega(1)[0], g = decodifica(pega(nc).map(k => ABC[k] ?? '').join('')); if (!g || limpaNome(n, 18) !== n) return null;
  const p = new Array(NP).fill(0); g.p.forEach(([t], k) => { p[t] = [1, 2, 4][q[k >> 2] >> (k & 3) * 2 & 3] || 1; }); const v = { n, g, p, m, chave: b.slice(0, -2).reduce((h, k) => h * 31 + k >>> 0, 7) }; return paraVisita(v) === s ? v : null;
}
const visitaDe = m => ({ n: m.n, g: decodifica(m.c), p: m.p, m: m.m });

// Mudança: leva tudo que é seu (os 5 lugares e a lagoa) para outro endereço ou aparelho, num texto só.
function empacota(vagas, moradores) {
  const t = JSON.stringify({ vagas, moradores }).replace(/[^\x20-\x7e]/g, c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0')), b = [...t].map(c => c.charCodeAt(0)); b.push(...soma16(b)); let s = '';
  for (let i = 0; i < b.length; i += 3) { const n = b[i] << 16 | (b[i + 1] || 0) << 8 | (b[i + 2] || 0), q = Math.min(4, Math.ceil((b.length - i) * 4 / 3)); for (let k = 0; k < q; k++) s += ABC[n >> 18 - 6 * k & 63]; } return 'EVO1-' + s;
}
function desempacota(s) {
  if (typeof s !== 'string' || s.length > 120000 || !/^EVO1-[A-Za-z0-9_-]+$/.test(s)) return null; s = s.slice(5); const b = []; for (let i = 0; i < s.length; i += 4) { let n = 0; const q = Math.min(4, s.length - i); for (let k = 0; k < 4; k++) n = n << 6 | (k < q ? ABC.indexOf(s[i + k]) : 0); for (let k = 0; k < q - 1; k++) b.push(n >> 16 - 8 * k & 255); }
  const conf = soma16(b.slice(0, -2)); if (b.length < 20 || b[b.length - 2] !== conf[0] || b[b.length - 1] !== conf[1]) return null; let d; try { let t = ''; for (let i = 0; i < b.length - 2; i += 4096) t += String.fromCharCode(...b.slice(i, Math.min(b.length - 2, i + 4096))); d = JSON.parse(t); } catch { return null; }
  if (!d || !Array.isArray(d.vagas) || !Array.isArray(d.moradores) || d.vagas.length > 5 || d.moradores.length > 40) return null;
  // cada bicho passa pela mesma leitura do que foi salvo e é escrito de novo: nada além do formato entra
  const vagas = []; for (const v of d.vagas) { const J = continua(v, 1); if (!J) return null; const w = guarda(J); if (v.morador === true) w.morador = true; vagas.push(w); } const moradores = d.moradores.map(leMorador); if (moradores.some(m => !m || m.ex)) return null; return vagas.length + moradores.length ? { vagas, moradores } : null;
}
// O que a pessoa colou: um link, os números da visita ou o texto da mudança.
function leEntrada(t) {
  if (typeof t !== 'string' || t.length > 130000) return null; const e = t.match(/EVO1-[A-Za-z0-9_-]+/); if (e) { const d = desempacota(e[0]); return d && { mudanca: d }; }
  const m = t.match(/#v=(\d+)/) || t.trim().match(/^(\d+)$/), v = m && leVisita(m[1]); return v ? { visita: v } : null;
}
