// O jogo num Chrome de verdade, com toque. No GitHub usa o Chrome da máquina; aqui, CHROME diz onde está o navegador.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
const JOGO = new URL('../../site/index.html', import.meta.url).href; let nav;
before(async () => { nav = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME, args: ['--no-sandbox', '--disable-gpu'] } : { channel: 'chrome' }); });
after(() => nav?.close());
async function abre(largura, altura, letra = '') {
  const c = await nav.newContext({ viewport: { width: largura, height: altura }, hasTouch: true, isMobile: true }), p = await c.newPage(), erros = []; p.on('pageerror', (e) => erros.push(e.message)); p.on('request', (r) => { if (!/^(file|data|blob):/.test(r.url())) erros.push('pediu ' + r.url()); });
  // o teste não avalia a pintura: desenhar por software numa máquina sem placa de vídeo atrasaria tudo
  await p.addInitScript(() => { const P = CanvasRenderingContext2D.prototype; for (const k of ['fill', 'stroke', 'drawImage', 'fillRect']) { const o = P[k]; P[k] = function (...a) { if (performance.now() < 400) return o.apply(this, a); }; } });
  await p.goto(JOGO); if (letra) await p.addStyleTag({ content: letra }); await p.waitForFunction(() => window.__evolucao); return { c, p, erros };
}
const estado = (p) => p.evaluate(() => { const J = __evolucao.J, e = J.eu; return { nome: J.nome, vx: e.vx / J.S, vy: e.vy / J.S, bote: e.bote > 0, ericado: e.ericado > 0, surto: e.surto > 0, pau: document.getElementById('pau').className }; });
// nada passa da borda nem fica miúdo demais para o dedo
const confere = (p) => p.evaluate(() => { const r = []; for (const b of document.querySelectorAll('button,a.aba,input')) { const q = b.getBoundingClientRect(); if (!q.width || b.closest('#tem')) continue; if (q.left < -1 || q.right > innerWidth + 1) r.push(`${b.id || b.textContent} sai da tela`); if (Math.min(q.width, q.height) < 32) r.push(`${b.id || b.textContent} com ${q.width | 0}x${q.height | 0}`); } const cheia = [...document.querySelectorAll('.cheia,.carta>div')].find((e) => e.offsetParent && e.scrollWidth > e.clientWidth + 1); if (cheia) r.push('rola de lado: ' + (cheia.id || 'carta')); return r; });
const cria = async (p, nome = 'Zuca') => { await p.tap('#novo'); await p.fill('#nomeBicho', nome); await p.tap('#nascer'); await p.waitForFunction(() => __evolucao.modo === 'joga'); };

for (const [l, a] of [[312, 540], [320, 551], [360, 740], [412, 915], [551, 320], [844, 390], [1280, 800]]) test(`todas as telas cabem em ${l}x${a}`, async () => {
  const { c, p, erros } = await abre(l, a), ruins = [], ve = async (n) => ruins.push(...(await confere(p)).map((r) => `${n}: ${r}`));
  await ve('capa'); await p.tap('#verCred'); await ve('créditos'); await p.tap('#apoiar'); await ve('apoio'); await p.tap('#saiApoio'); await p.tap('#saiCred'); await p.tap('#novo'); await ve('criar'); await p.tap('#nascer'); await p.waitForFunction(() => __evolucao.modo === 'joga');
  await p.evaluate(() => { const J = __evolucao.J; J.saco.fill(1); J.nivel = 9; monta(J, [[TIPO.presas, 0], [TIPO.espinho, 4], [TIPO.nadadeira, 2]]); J.eu.inv = 99; }); await p.waitForSelector('#atacar', { state: 'visible' }); await ve('jogo');
  await p.evaluate(() => __evolucao.abreMonta()); await ve('corpo'); await p.evaluate(() => { const J = __evolucao.J; J.maxCam = 3; J.saco.fill(4); monta(J, [[TIPO.presas, 0], [TIPO.casca, 7], [TIPO.flagelo, 4], [TIPO.eco, 1], [TIPO.tinta, 5]], 3); __evolucao.abreMonta(); }); await ve('corpo com três gomos'); assert.equal(await p.evaluate(() => { const v = [...document.querySelectorAll('.encaixe,.gomo')].map((b) => b.getBoundingClientRect()); let perto = 0; v.forEach((a, i) => v.slice(i + 1).forEach((b) => { if (Math.hypot(a.x + a.width / 2 - b.x - b.width / 2, a.y + a.height / 2 - b.y - b.height / 2) < 44) perto++; })); return perto; }), 0, 'lugares em cima uns dos outros'); await p.tap('#pronto'); await p.waitForSelector('#estalar', { state: 'visible' }); await ve('jogo com quatro botões'); await p.evaluate(() => __evolucao.abreOutros()); await ve('outros'); await p.evaluate(() => __evolucao.vai('joga')); await p.tap('#pausar'); await ve('pausa'); await p.tap('#sai'); await ve('bichos'); await p.evaluate(() => __evolucao.acaba()); await ve('fim'); await p.evaluate(() => __evolucao.abreLagoa({ exemplo: false })); await ve('lagoa'); await p.evaluate(() => __evolucao.abreRecebe()); await ve('receber'); await p.evaluate(() => { const J = __evolucao.J; __evolucao.abreEnvia({ n: 'Zuca', g: meuBicho(J), p: J.saco, m: [] }, () => __evolucao.capa()); }); await ve('mandar');
  assert.deepEqual(ruins, []); assert.deepEqual(erros, []); await c.close();
});

test('com letra mais larga que a deste aparelho, créditos e apoio ainda cabem', async () => {
  const { c, p } = await abre(312, 540, '.cheia{letter-spacing:.09em}'); await p.tap('#verCred'); const ruins = await confere(p); await p.tap('#apoiar'); ruins.push(...await confere(p)); assert.deepEqual(ruins, []); await c.close();
});

test('dois dedos: o joystick continua andando enquanto o outro dedo ataca, defende e corre', async () => {
  const { c, p, erros } = await abre(320, 551); await cria(p); await p.evaluate(() => { const J = __evolucao.J; J.saco[TIPO.presas] = J.saco[TIPO.espinho] = 1; monta(J, [[TIPO.presas, 0], [TIPO.espinho, 4]]); J.eu.inv = 99; J.nivel = 3; J.semClima = true; J.bichos.length = 0; }); await p.waitForSelector('#atacar', { state: 'visible' });
  const cdp = await c.newCDPSession(p), toque = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints }), meio = async (id) => { const r = await (await p.$(id)).boundingBox(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, dedo = { x: 125, y: 460, id: 0 };
  await toque('touchStart', [{ ...dedo, x: 80 }]); await toque('touchMove', [dedo]); await p.waitForFunction(() => __evolucao.J.eu.vx > __evolucao.J.S * 2);
  let outro = 0; for (const [id, campo] of [['#atacar', 'bote'], ['#defender', 'ericado'], ['#correr', 'surto']]) { await toque('touchStart', [dedo, { ...await meio(id), id: ++outro }]); await p.waitForFunction((k) => __evolucao.J.eu[k] > 0, campo, { timeout: 4000 }).catch(async () => assert.fail(`${id} não respondeu: ${await p.evaluate(() => JSON.stringify([__evolucao.modo, __evolucao.J.t, __evolucao.J.eu.tonto, __evolucao.J.eu.descanso, __evolucao.J.eu.espera, __evolucao.J.eu.m.ataca.length]))}`)); const e = await estado(p); assert.ok(e.vx > 1, `${id} parou o bicho: ${e.vx}`); assert.equal(e.pau, 'ativo'); await toque('touchMove', [dedo]); await p.waitForTimeout(80); }
  await toque('touchMove', [{ x: 80, y: 410, id: 0 }]); await p.waitForFunction(() => __evolucao.J.eu.vy < -__evolucao.J.S); await toque('touchEnd', []); await p.waitForFunction(() => document.getElementById('pau').className === ''); assert.deepEqual(erros, []); await c.close();
});

test('fechar e abrir de novo traz o mesmo bicho; apagar pergunta antes; salvamento estragado não impede de abrir', async () => {
  const { c, p, erros } = await abre(320, 551); await cria(p, 'Zé <b>Ção</b>'); await p.evaluate(() => { const J = __evolucao.J; J.saco[3] = 2; monta(J, [[3, 0]]); dispatchEvent(new Event('pagehide')); }); const retrato = () => p.evaluate(() => { const J = __evolucao.J; return [nomeDe(J), J.nivel, J.saco.join(''), codifica(J.eu.g)].join(' '); }), antes = await retrato();
  await p.reload(); assert.equal(await p.textContent('#seguir'), 'Continuar com Zé bÇãob'); await p.tap('#seguir'); assert.equal(await retrato(), antes); assert.equal(await p.evaluate(() => document.querySelectorAll('#hud b b').length), 0);
  for (const ruim of ['{', 'null', '[]', '{"v":2}', '{"v":9}', 'x'.repeat(70000)]) { await p.evaluate((r) => { localStorage.setItem('evolucao.vaga1', r); localStorage.setItem('evolucao.ultima', '1'); localStorage.setItem('evolucao.moradores', r); }, ruim); await p.reload(); await p.tap('#novo'); assert.match(await p.evaluate(() => `${__evolucao.modo} ${document.querySelectorAll('#lista li').length}`), /vagas 5|nasce/, ruim.slice(0, 9)); }
  await p.evaluate(() => localStorage.setItem('evolucao.ultima', '0')); await p.reload(); await p.tap('#novo'); await p.tap('.lixo'); assert.match(await p.textContent('.certeza p'), /para sempre/); await p.tap('.certeza button:nth-of-type(1)'); assert.ok(await p.evaluate(() => localStorage.getItem('evolucao.vaga0'))); await p.tap('.lixo'); await p.tap('.certeza .perigo'); assert.equal(await p.evaluate(() => localStorage.getItem('evolucao.vaga0')), null); assert.deepEqual(erros, []); await c.close();
});

test('segurar Correr repete a arrancada, e soltar para', async () => {
  const { c, p, erros } = await abre(320, 551); await cria(p); await p.evaluate(() => { const J = __evolucao.J; J.semClima = true; J.bichos.length = 0; J.eu.inv = 1e9; window.vezes = 0; let antes = 0; setInterval(() => { const s = J.eu.surto > 0 ? 1 : 0; if (s && !antes) window.vezes++; antes = s; }, 8); });
  const r = await (await p.$('#correr')).boundingBox(), cdp = await c.newCDPSession(p); await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: r.x + 30, y: r.y + 30, id: 1 }] }); await p.waitForFunction(() => window.vezes >= 2, null, { timeout: 20000 }); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await p.waitForFunction(() => __evolucao.J.eu.surto <= 0); const n = await p.evaluate(() => window.vezes); await p.waitForFunction(() => __evolucao.J.eu.descanso <= 0, null, { timeout: 20000 }); await p.waitForTimeout(400); assert.equal(await p.evaluate(() => window.vezes), n); assert.deepEqual(erros, []); await c.close();
});

test('o link de visita abre a pergunta e some do endereço; link ruim só abre o jogo', async () => {
  const { c, p, erros } = await abre(320, 551), l = await p.evaluate(() => { const J = novoJogo(5); J.saco.fill(1); J.maxCam = 2; J.nivel = 6; monta(J, [[TIPO.presas, 0], [TIPO.tinta, 6]], 2); return paraVisita({ n: 'Zuca', g: meuBicho(J), p: J.saco, m: [] }); });
  await p.goto('about:blank'); await p.goto(JOGO + '#v=' + l); await p.waitForFunction(() => window.__evolucao?.modo === 'chegou'); assert.match(await p.textContent('#titC'), /Zuca/); assert.equal(await p.evaluate(() => location.hash), ''); await p.goto('about:blank'); await p.goto(JOGO + '#v=123<b>'); await p.waitForFunction(() => window.__evolucao); assert.equal(await p.evaluate(() => __evolucao.modo), 'capa'); await p.evaluate(() => __evolucao.abreLagoa({ exemplo: false })); assert.equal(await p.isVisible('#verEx'), false); assert.deepEqual(erros, []); await c.close();
});

test('ir para outro aplicativo pausa, e girar o celular não recomeça nada', async () => {
  const { c, p, erros } = await abre(320, 551); await cria(p); await p.waitForTimeout(300); const t = await p.evaluate(() => __evolucao.J.t); await p.setViewportSize({ width: 551, height: 320 }); await p.waitForTimeout(300); assert.ok(await p.evaluate((t) => __evolucao.J.t > t && document.getElementById('jogo').clientWidth === 551, t));
  await p.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }); assert.equal(await p.evaluate(() => __evolucao.modo), 'pausa'); assert.deepEqual(erros, []); await c.close();
});

test('o apoio só se abre dos Créditos, e o código copiado é o do Pix', async () => {
  const { c, p, erros } = await abre(320, 551); await p.evaluate(() => { window.copiado = ''; Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (t) => { window.copiado = t; } }, configurable: true }); });
  await p.tap('#verCred'); assert.match(await p.innerText('#creditos'), /Vítor Silvério Rodrigues[\s\S]*Claude, da Anthropic[\s\S]*Londrina Solid/); await p.tap('#apoiar'); await p.tap('#copiapix'); assert.ok(await p.evaluate(() => window.copiado === codigoPix(APOIO))); assert.equal(await p.textContent('#copiapix'), 'Código copiado'); assert.equal(await p.getAttribute('#sponsors', 'href'), 'https://github.com/sponsors/vitorsilverio');
  await p.evaluate(() => { navigator.clipboard.writeText = async () => { throw new Error('não'); }; }); await p.tap('#copiachave'); assert.equal(await p.inputValue('#pixe'), await p.evaluate(() => APOIO.chave)); assert.deepEqual(erros, []); await c.close();
});
