// A página publicada sai das fontes, não pede nada a ninguém e não leva dado pessoal
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pagina } from '../ferramentas/monta.mjs';
const h = readFileSync(new URL('../site/index.html', import.meta.url), 'utf8');
test('site/index.html está em dia com as fontes', () => assert.ok(h === pagina(), 'rode npm run monta'));
test('nenhum recurso de fora: script, estilo, fonte, imagem ou pedido de rede', () => {
  assert.doesNotMatch(h, /<script[^>]+src=|<link[^>]+href="http|@import|url\((?!data:|"data:|'data:)|\bfetch\(|XMLHttpRequest|WebSocket|sendBeacon|\bimport\(/);
  const fora = [...new Set(h.match(/https?:\/\/[^\s"'`<>)]+/g))].filter((u) => !u.startsWith('http://www.w3.org/')); assert.deepEqual(fora.sort(), ['https://evolucao.vitorsilverio.dev/', 'https://github.com/sponsors/vitorsilverio', 'https://github.com/vitorsilverio/evolucao', 'https://polyformproject.org/licenses/noncommercial/1.0.0']);
});
test('nada que seja só de teste ou exemplo vai para o site', () => assert.doesNotMatch(h, /TESTE\*\/|exemplosDaLagoa\(\) \{|página de teste/));
test('nenhum e-mail, e o apoio só aparece na tela dele e nos Créditos', () => {
  assert.doesNotMatch(h, /[\w.+-]+@[\w-]+\.[a-z]{2,}/i); const corpo = h.slice(h.indexOf('<body>'), h.indexOf('<script>')), sem = corpo.replace(/<section id="(creditos|apoio)"[\s\S]*?<\/section>/g, ''); assert.doesNotMatch(sem, /apoi|\bpix\b/i);
});
