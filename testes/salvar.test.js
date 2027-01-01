// O que foi salvo volta igual, e dado estragado nunca derruba o jogo
import test from 'node:test';
import assert from 'node:assert/strict';
import { N, joga } from './partida.js';
const J = joga(4242, { ate: 200 }), d = N.guarda(J), copia = () => JSON.parse(JSON.stringify(d)), r = N.sorteio(5);
test('salvar e continuar devolve o mesmo bicho, e o jogo segue', () => {
  const K = N.continua(copia(), 9); assert.ok(K); for (const k of ['nome', 'nivel', 'maxCam', 'mortes']) assert.equal(K[k], J[k]); assert.equal(N.codifica(K.eu.g), N.codifica(J.eu.g)); assert.equal(K.saco.join(), J.saco.join()); assert.equal(K.marcas.join(), J.marcas.join());
  for (let i = 0; i < 600; i++) N.passo(K, 1 / 60, N.piloto(K, .6)); assert.ok(Number.isFinite(K.eu.x + K.eu.y));
});
test('4 mil salvamentos estragados: cada um é recusado ou abre um jogo são', () => {
  const lixo = [null, 0, -1, NaN, 1e99, '', 'x', [], {}, true, '<b>a</b>', [null]], chaves = Object.keys(d);
  for (let i = 0; i < 4000; i++) { const c = copia(); let alvo = c, k = chaves[r() * chaves.length | 0]; if (c[k] && typeof c[k] === 'object' && r() < .6) { alvo = c[k]; const q = Object.keys(alvo); k = q[r() * q.length | 0] ?? 0; } alvo[k] = lixo[r() * lixo.length | 0]; const L = N.continua(c, i); if (L) { if (i % 20 === 0) for (let n = 0; n < 60; n++) N.passo(L, 1 / 60, { ang: 0, forca: 1 }); assert.ok(Number.isFinite(L.eu.x + L.eu.y + L.S), `campo ${k}`); } }
});
test('códigos de bicho ao acaso são recusados, e os do jogo vão e voltam', () => {
  const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_ç<'; for (let i = 0; i < 20000; i++) { const s = Array.from({ length: r() * 30 | 0 }, () => A[r() * A.length | 0]).join(''), g = N.decodifica(s); if (g) assert.equal(N.codifica(g), s); }
  for (const b of J.bichos) { const s = N.codifica(b.g); assert.ok(s.length <= 64); assert.equal(N.codifica(N.decodifica(s)), s); }
});
test('o nome aceita acento e perde o que não é letra, número, espaço, hífen ou apóstrofo', () => { assert.equal(N.limpaNome('  Zé  <b>Ção</b>  '), 'Zé bÇãob'); assert.equal(N.limpaNome({}), ''); assert.ok(N.limpaNome('a'.repeat(50)).length <= 12); });
