// O corpo que cresce, as peças que mudam o jogo e vencer quem é maior
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { N, joga } from './partida.js';
const T = N.TIPO, corpo = (p, seg = 0) => ({ cor: 9, asp: 88, pinta: 0, olhos: 0, base: 0, jeito: [1, 2, 3, 4], seg, p });
function arena(partes, seg = 0, nivel = 5) { const J = N.novoJogo(3, { semClima: true, semRara: true }); J.nivel = nivel; J.S = N.TAM[nivel]; J.maxCam = 3; J.saco.fill(2); J.bichos.length = J.comida.length = 0; Object.assign(J.eu, { r: J.S, x: 0, y: -4000, ang: 0 }); assert.ok(N.monta(J, partes.map(([k, e]) => [T[k], e]), seg)); return J; }
const cacador = (J, tam, x, y) => { const b = N.bicho(J, N.primeiro(N.sorteio(4), 0, 1), J.S * tam, x * J.S, -4000 + y * J.S, 1, 0); b.cam = 1; b.hp = N.vidaDe(J, b); b.dura = b.energia = 1e9; J.bichos.push(b); return b; };
const anda = (J, s, cmd = { ang: 0, forca: 0 }, cada) => { for (let i = 0; i < s * 60; i++) { J.nasc = 9; N.passo(J, 1 / 60, cmd); cmd = { ang: cmd.ang, forca: cmd.forca }; if (cada && cada(J)) return true; } return false; };

test('cada gomo dá um lugar, pesa e vira mais devagar; toda peça serve em todos os lugares', () => {
  let antes = null; for (let s = 0; s <= N.GOMOS; s++) { const m = N.mede(corpo([], s)); assert.equal(N.lugaresDe(9, s), 5 + s); if (antes) { assert.ok(m.giro < antes.giro, 'gira igual'); assert.ok(m.nado < antes.nado); assert.ok(m.fim < antes.fim); } antes = m; for (let t = 0; t < N.NP; t++) for (let e = 0; e < N.NE + s; e++) { const q = N.mede(corpo([[t, e]], s)); assert.ok(q.nado > 1 && q.nado < 20 && q.giro > 1, `${N.PECAS[t].n} no lugar ${e} com ${s} gomos`); } }
});
test('chegar a uma camada nova dá um gomo, e tirar o gomo não perde peça', () => {
  const J = N.novoJogo(8, { semClima: true }); J.nivel = 3; J.S = N.TAM[3]; J.saco.fill(1); J.eu.inv = 1e9; J.eu.y = -2190; anda(J, 6, { ang: -Math.PI / 2, forca: 1 }, (J) => J.maxCam > 0); assert.equal(J.maxCam, 1); assert.equal(N.gomosDe(J.eu.g), 1);
  assert.ok(N.monta(J, [[0, 4], [5, 5]], 1)); assert.equal(N.monta(J, [[0, 4], [5, 5]], 0), false); assert.equal(N.monta(J, [], 2), false, 'mais gomos do que camadas'); const tem = J.saco.join(); assert.ok(N.monta(J, [[0, 4]], 0)); assert.equal(J.saco.join(), tem);
});
test('o bicho salvo na primeira versão abre com tudo o que tinha, e pode crescer', () => {
  const d = JSON.parse(readFileSync(new URL('./salvo-da-primeira-versao.json', import.meta.url), 'utf8')), J = N.continua(d, 1); assert.ok(J); assert.equal(J.nome, d.nome); assert.equal(J.nivel, d.nivel); assert.equal(J.saco.slice(0, d.saco.length).join(), d.saco.join()); assert.equal(J.saco.length, N.NP); assert.equal(N.codifica(J.eu.g), d.eu);
  assert.ok(J.maxCam > 0); assert.ok(N.monta(J, J.eu.g.p, J.maxCam)); const K = N.continua(JSON.parse(JSON.stringify(N.guarda(J))), 2); assert.equal(N.gomosDe(K.eu.g), J.maxCam); assert.equal(K.saco.join(), J.saco.join()); assert.equal(K.eu.g.p.length, J.eu.g.p.length);
});
test('a tinta faz o caçador perder você de vista', () => {
  const solto = (defende) => { const J = arena([['tinta', 3]]), b = cacador(J, 1.5, 6, 0); anda(J, 1.2); assert.equal(b.presa, J.eu, 'nem chegou a caçar'); J.eu.inv = 1e9; J.eu.inv = 0; anda(J, .1, { ang: Math.PI, forca: 1, defender: defende }); return b.presa === J.eu; }; assert.equal(solto(false), true); assert.equal(solto(true), false);
});
test('a cauda solta leva o caçador embora, o balão não deixa engolir e a camuflagem some', () => {
  let J = arena([['cauda', 4]]), b = cacador(J, 1.5, -6, 0); anda(J, .6); anda(J, .05, { ang: 0, forca: 1, defender: true }); assert.equal(J.chamarizes.length, 1); anda(J, .4, { ang: 0, forca: 1 }); assert.notEqual(b.presa, J.eu);
  J = arena([['balao', 2]]); anda(J, .05, { ang: 0, forca: 0, defender: true }); assert.ok(J.eu.inflado > 2);
  J = arena([['camufla', 2]]); J.eu.inv = 0; anda(J, 2); assert.ok(J.eu.oculto > .9); b = cacador(J, 1.5, 5, 0); anda(J, 1.5); assert.notEqual(b.presa, J.eu); anda(J, .4, { ang: 0, forca: 1 }); assert.ok(J.eu.oculto < .1);
});
test('morder por trás vale mais que de frente, e derrubar um maior sempre solta uma peça', () => {
  const morde = (ang) => { const J = arena([['presas', 0]]), b = cacador(J, 1.4, 2.1, 0); b.ang = ang; b.pensa = 9; b.mov = { ang, forca: 0 }; b.tonto = .01; const v = b.hp; anda(J, .5, { ang: 0, forca: 1 }, () => b.hp < v); return v - b.hp; }, tras = morde(0), frente = morde(Math.PI); assert.ok(tras > frente * 1.5, `por trás ${tras}, de frente ${frente}`);
  const J = arena([['presas', 0]]), b = cacador(J, 1.4, 2.1, 0); b.ang = 0; b.hp = .1; b.pensa = 9; J.cred = 0; J.saco.fill(0); J.saco[T.presas] = 1; J.ev.length = 0; anda(J, .5, { ang: 0, forca: 1 }, () => b.morto); assert.ok(b.morto); assert.ok(J.ev.some((e) => e.k === 'venceuMaior')); assert.ok(J.pecas.length + J.cont.partes > 0);
});
test('contra um maior, o espinho armado apara um bote só: de frente ele não ganha a luta', () => {
  const J = arena([['espinho', 0]]), b = cacador(J, 1.5, 2.6, 0); b.ang = Math.PI; const v = b.hp; let vezes = 0, dano = 0; for (let i = 0; i < 90; i++) { b.x = J.eu.x + J.S * 2.4; b.y = J.eu.y; b.ang = Math.PI; b.pensa = 9; J.eu.inv = 1; J.nasc = 9; J.ev.length = 0; N.passo(J, 1 / 60, { ang: 0, forca: 0, defender: i === 0 }); for (const e of J.ev) if (e.k === 'fere' && e.b === b) { vezes++; dano += e.dano; } } assert.equal(vezes, 1); assert.ok(dano < v * .15, `tirou ${dano} de ${v}`);
});
test('errar o bote deixa o caçador torto um instante', () => { const J = arena([['presas', 0]]), b = cacador(J, 1.5, 12, 0); b.pensa = 99; b.mov = { ang: 0, forca: 1 }; b.arma = .1; J.eu.inv = 9; assert.ok(anda(J, 1.5, { ang: 0, forca: 0 }, () => b.cansa > 0)); });
test('os filhotes crescem: depois de dois minutos o mar ainda tem caçadores maiores que você', () => {
  let maiores = 0, vezes = 0; for (const s of [900, 901]) joga(s, { ate: 120, semClima: true, cada: (J) => { if (J.t > 60 && Math.floor(J.t) !== Math.floor(J.t - 1 / 60)) { vezes++; maiores += J.bichos.filter((b) => b.grupo === 0 && b.r > J.S * 1.15).length; } } }); assert.ok(maiores / vezes > 3, `média de ${(maiores / vezes).toFixed(1)}`);
});
test('cor não diz quem é perigoso: caçadores e pastadores passam pela roda inteira', () => {
  const de = (g) => N.ESPECIES.flatMap((c) => c[g].map((e) => e.cor)).sort((a, b) => a - b); for (const g of [0, 1]) { const v = de(g), vao = Math.max(...v.map((c, i) => (i ? c - v[i - 1] : c + 255 - v.at(-1)))); assert.ok(vao < 110, `grupo ${g}: ${v}`); } assert.equal(N.ESPECIES.length, 4);
});
