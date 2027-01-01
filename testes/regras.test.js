// As regras que fazem o jogo: dieta decide partes, toda parte serve, ninguém cresce parado. Partidas inteiras ficam em simula.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import { N, joga, CORPOS } from './partida.js';
for (const [estilo, d] of [['herb', 0], ['carn', 2]]) test(`quem come como ${N.DIETAS[d]} recebe as partes dessa dieta`, () => {
  const J = joga(61, { estilo, ate: 240 }), f = J.med.familias; assert.ok(J.med.partes >= 5, `só ${J.med.partes} partes`); assert.ok(f[d] > f[2 - d], `famílias ${f}`);
});
test('os três corpos iniciais crescem, nenhum fica para trás', () => { for (let s = 0; s < 3; s++) assert.ok(joga(300 + s, { ate: 150 }).nivel >= 2, JSON.stringify(CORPOS[s])); });
test('parado não cresce, e morrer devolve o mesmo corpo na geração seguinte', () => {
  const J = joga(12, { tipo: 'parado', ate: 120 }); assert.equal(J.nivel, 0);
  const K = joga(12, { ate: 90 }), corpo = JSON.stringify(K.eu.g.p), saco = K.saco.join(), nome = N.nomeDe(K); K.prog = .8; K.eu.inv = 0; K.eu.hp = .01; K.semClima = false; N.comecaClima(K, 'ar'); for (let i = 0; i < 60 * 40 && K.estado !== 'ovo'; i++) { K.eu.hp = Math.min(K.eu.hp, .01); N.passo(K, 1 / 60, { ang: 0, forca: 0 }); } assert.equal(K.estado, 'ovo'); for (let i = 0; i < 240; i++) N.passo(K, 1 / 60, { ang: 0, forca: 0 });
  assert.equal(K.estado, 'nada'); assert.equal(JSON.stringify(K.eu.g.p), corpo); assert.equal(K.saco.join(), saco); assert.notEqual(N.nomeDe(K), nome); assert.ok(K.prog < .8);
});
test('toda parte entra no corpo em qualquer lugar e deixa a física sã; duas raras juntas não cabem', () => {
  for (let t = 0; t < N.NP; t++) for (let e = 0; e < 5; e++) { const m = N.mede({ cor: 9, asp: 88, pinta: 0, olhos: 0, base: 0, jeito: [1, 2, 3, 4], p: [[t, e]] }); assert.ok(m.nado > 1 && m.nado < 20 && m.giro > 1, `${N.PECAS[t].n} no lugar ${e}`); }
  const J = N.novoJogo(1); J.saco.fill(1); J.nivel = 9; const raras = N.PECAS.map((p, i) => i).filter((i) => N.PECAS[i].d === N.RARA); assert.equal(N.monta(J, [[raras[0], 0], [raras[1], 1]]), false); assert.equal(N.monta(J, [[raras[0], 0], [0, 1]]), true);
});
test('a falta de ar leva os grandes, e a correnteza passa', () => {
  for (const k of ['ar', 'agua']) { const J = joga(900, { ate: 150, semClima: true }); N.comecaClima(J, k); let fim = null; for (let i = 0; i < 60 * 40 && !fim; i++) { N.passo(J, 1 / 60, N.piloto(J, .6)); fim = J.ev.find((e) => e.k === 'climaFim'); J.ev.length = 0; } assert.ok(fim, k); assert.ok(fim.c.mortos.length > 0, `${k} não levou ninguém`); }
});
