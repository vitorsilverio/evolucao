// Leitor de QR code só para os testes: lê a grade de quadradinhos como uma câmera leria, com correção de erros.
// Foi escrito a partir da norma (ISO 18004), sem usar nada do gerador da página.
const EXP = [], LOG = [];
for (let k = 0, v = 1; k < 255; k++) { EXP[k] = EXP[k + 255] = v; LOG[v] = k; v = (v << 1) ^ (v & 128 ? 0x11d : 0); }
const vezes = (a, b) => (a && b ? EXP[LOG[a] + LOG[b]] : 0), avalia = (p, x) => p.reduce((s, c) => vezes(s, x) ^ c, 0);

// Nível M, por versão: [palavras de correção por bloco, [blocos, palavras de dados em cada um]...]
const M = [, [10, [1, 16]], [16, [1, 28]], [26, [1, 44]], [18, [2, 32]], [24, [2, 43]], [16, [4, 27]], [18, [4, 31]], [22, [2, 38], [2, 39]], [22, [3, 36], [2, 37]], [26, [4, 43], [1, 44]], [30, [1, 50], [4, 51]], [22, [6, 36], [2, 37]], [22, [8, 37], [1, 38]], [24, [4, 40], [5, 41]], [24, [5, 41], [5, 42]], [28, [7, 45], [3, 46]], [28, [10, 46], [1, 47]], [26, [9, 43], [4, 44]], [26, [3, 44], [11, 45]], [26, [3, 41], [13, 42]], [26, [17, 42]], [28, [17, 46]], [28, [4, 47], [14, 48]], [28, [6, 45], [14, 46]], [28, [8, 47], [13, 48]]];
// Nível L, só das versões que o jogo usa com ele
const L_ = { 17: [28, [1, 107], [5, 108]], 18: [30, [5, 120], [1, 121]], 19: [28, [3, 113], [4, 114]], 20: [28, [3, 107], [5, 108]], 21: [28, [4, 116], [4, 117]], 22: [28, [2, 111], [7, 112]], 23: [30, [4, 121], [5, 122]], 24: [30, [6, 117], [4, 118]], 25: [26, [8, 106], [4, 107]], 26: [28, [10, 114], [2, 115]], 27: [30, [8, 122], [4, 123]], 28: [30, [3, 117], [10, 118]] };
const ALINHA = [, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50], [6, 30, 54], [6, 32, 58], [6, 34, 62], [6, 26, 46, 66], [6, 26, 48, 70], [6, 26, 50, 74], [6, 30, 54, 78], [6, 30, 56, 82], [6, 30, 58, 86], [6, 34, 62, 90], [6, 28, 50, 72, 94], [6, 26, 50, 74, 98], [6, 30, 54, 78, 102], [6, 28, 54, 80, 106], [6, 32, 58, 84, 110], [6, 30, 58, 86, 114], [6, 34, 62, 90, 118], [6, 26, 50, 74, 98, 122]];

function conserta(b, ec) {                  // Berlekamp-Massey, Chien e Forney. Devolve quantas palavras consertou, ou -1
  const n = b.length, S = Array.from({ length: ec }, (_, k) => avalia(b, EXP[k]));
  if (S.every((s) => !s)) return 0;
  let C = [1], B = [1], L = 0, m = 1, bb = 1;
  for (let k = 0; k < ec; k++) {
    let d = S[k]; for (let i = 1; i <= L; i++) d ^= vezes(C[i] || 0, S[k - i]);
    if (!d) { m++; continue; }
    const T = [...C], q = vezes(d, EXP[255 - LOG[bb]]);
    for (let i = 0; i < B.length; i++) C[i + m] = (C[i + m] || 0) ^ vezes(q, B[i]);
    if (2 * L <= k) { L = k + 1 - L; B = T; bb = d; m = 1; } else m++;
  }
  if (L * 2 > ec) return -1;
  const onde = []; for (let p = 0; p < n; p++) { let s = 0; for (let i = 0; i < C.length; i++) s ^= vezes(C[i] || 0, EXP[((255 - p) * i) % 255]); if (!s) onde.push(p); }
  if (onde.length !== L) return -1;
  const O = Array.from({ length: ec }, (_, k) => { let s = 0; for (let i = 0; i <= k; i++) s ^= vezes(S[k - i], C[i] || 0); return s; });
  for (const p of onde) {
    const xi = (255 - p) % 255; let num = 0, den = 0;
    for (let i = 0; i < ec; i++) num ^= vezes(O[i], EXP[(xi * i) % 255]);
    for (let i = 1; i < C.length; i += 2) den ^= vezes(C[i] || 0, EXP[(xi * (i - 1)) % 255]);
    b[n - 1 - p] ^= vezes(vezes(num, EXP[255 - LOG[den]]), EXP[p % 255]);
  }
  return S.map((_, k) => avalia(b, EXP[k])).every((s) => !s) ? L : -1;
}

export function leQR(m, n) {                // m[y*n+x] = 1 no escuro. Devolve { texto, erros: o pior bloco, folga: quantos ele aguenta }
  const v = (n - 17) / 4, em = (x, y) => m[y * n + x];
  // os 15 bits do formato, junto do canto de cima à esquerda
  let f = 0; const F = []; for (let x = 0; x < 6; x++) F.push([x, 8]); F.push([7, 8], [8, 8], [8, 7]); for (let y = 5; y >= 0; y--) F.push([8, y]);
  for (const [x, y] of F) f = (f << 1) | em(x, y);
  let nivel = -1, masc = -1;
  for (let d = 0; d < 32; d++) { let r = d; for (let k = 0; k < 10; k++) r = (r << 1) ^ (r >> 9 ? 0x537 : 0); const c = ((d << 10) | r) ^ 0x5412; let e = c ^ f, q = 0; while (e) { q += e & 1; e >>= 1; } if (q <= 3) { nivel = d >> 3; masc = d & 7; } }
  if (nivel !== 0 && nivel !== 1) throw new Error(`nível ${nivel}, e devia ser M ou L`);
  const [ec, ...grupos] = (nivel ? L_ : M)[v];
  const fixo = (x, y) => x < 9 && y < 9 || x > n - 9 && y < 9 || x < 9 && y > n - 9 || x === 6 || y === 6
    || ALINHA[v].some((a) => ALINHA[v].some((b) => !(a === 6 && b === 6 || a === 6 && b === n - 7 || a === n - 7 && b === 6) && Math.abs(x - a) < 3 && Math.abs(y - b) < 3)) || v > 6 && (x > n - 12 && y < 6 || y > n - 12 && x < 6);
  const inverte = [(x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, (x) => x % 3 === 0, (x, y) => (x + y) % 3 === 0, (x, y) => (Math.floor(y / 2) + Math.floor(x / 3)) % 2 === 0, (x, y) => (x * y) % 2 + (x * y) % 3 === 0, (x, y) => ((x * y) % 2 + (x * y) % 3) % 2 === 0, (x, y) => ((x + y) % 2 + (x * y) % 3) % 2 === 0][masc];
  const bits = []; let sobe = true;
  for (let d = n - 1; d > 0; d -= 2) { if (d === 6) d--; for (let k = 0; k < n; k++) for (const x of [d, d - 1]) { const y = sobe ? n - 1 - k : k; if (!fixo(x, y)) bits.push(em(x, y) ^ (inverte(x, y) ? 1 : 0)); } sobe = !sobe; }
  const cw = []; for (let k = 0; k + 8 <= bits.length; k += 8) cw.push(parseInt(bits.slice(k, k + 8).join(''), 2));
  const blocos = grupos.flatMap(([q, t]) => Array.from({ length: q }, () => ({ t, b: [] }))), maior = Math.max(...blocos.map((o) => o.t)); let i = 0;
  for (let k = 0; k < maior; k++) for (const o of blocos) if (k < o.t) o.b.push(cw[i++]);
  for (let k = 0; k < ec; k++) for (const o of blocos) o.b.push(cw[i++]);
  let erros = 0; for (const o of blocos) { const e = conserta(o.b, ec); if (e < 0) throw new Error('danos demais'); erros = Math.max(erros, e); }
  const dados = blocos.flatMap((o) => o.b.slice(0, o.t)).map((c) => c.toString(2).padStart(8, '0')).join(''); let p = 0, texto = '';
  const pega = (q) => { const r = parseInt(dados.slice(p, p + q) || '0', 2); p += q; return r; };
  for (;;) {
    const modo = dados.length - p < 4 ? 0 : pega(4); if (!modo) break;
    if (modo === 4) { let q = pega(v > 9 ? 16 : 8); while (q--) texto += String.fromCharCode(pega(8)); }
    else if (modo === 1) { let q = pega(v > 26 ? 14 : v > 9 ? 12 : 10); while (q > 0) { const t = Math.min(3, q); texto += String(pega([0, 4, 7, 10][t])).padStart(t, '0'); q -= t; } }
    else throw new Error(`modo ${modo}`);
  }
  return { texto, erros, folga: ec >> 1, nivel: nivel ? 'L' : 'M' };
}
