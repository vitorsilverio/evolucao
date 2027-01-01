// ===== Tela: joystick, botões, menus e o relógio. =====
(() => {
  const $ = i => document.getElementById(i), tela = $('jogo'), cria = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
  let J = null, vaga = 0, modo = 'capa', W, H, D, corte = 2, tela0 = 0, lento = 1, tFim = 0, ultimoGuardar = 0;
  Pintura.prepara(tela);
  function ajeita() { W = innerWidth || 320; H = innerHeight || 550; D = Math.min(devicePixelRatio || 1, corte); const w = Math.round(W * D), h = Math.round(H * D); if (tela.width !== w || tela.height !== h) { tela.width = w; tela.height = h; } Pintura.medida(W, H, D); base0(); }
  const guardaJogo = () => { if (J && (J.estado === 'nada' || J.estado === 'ovo')) { const d = guarda(J); if (J.morador) d.morador = true; Cofre.guarda(vaga, d); ultimoGuardar = J.t; } };

  // ---------- recados ----------
  let fila = [], recadoAte = 0, fixo = null; const falados = {};
  const recado = (txt, s = 3.2, tom = '') => { if (fila.length < 4 && !fila.some(f => f.txt === txt)) fila.push({ txt, s, tom }); }, uma = (k, ...r) => { if (!falados[k]) { falados[k] = 1; recado(...r); } };
  function recados(t) { const el = $('recado'); if (fixo) { if (el.textContent !== fixo.txt) { el.textContent = fixo.txt; el.className = fixo.tom; } el.hidden = false; recadoAte = 0; return; } if (t < recadoAte) return; const f = fila.shift(); if (f) { el.textContent = f.txt; el.className = f.tom; el.hidden = false; recadoAte = t + f.s; } else if (!el.hidden) el.hidden = true; }

  // ---------- painel ----------
  const vidas = [...$('vida').children]; let visto = {}; const poeSe = (k, v, f) => { if (visto[k] !== v) { visto[k] = v; f(v); } };
  function painel() {
    const e = J.eu; poeSe('b', Math.round((J.nivel < ULTIMO ? Math.min(1, J.prog) : 1) * 50) / 50, v => { $('barra').style.transform = `scaleX(${v})`; }); poeSe('n', J.nivel, v => { $('tam').textContent = `Tamanho ${v + 1} de ${ULTIMO + 1}`; });
    vidas.forEach((v, i) => poeSe('v' + i, Math.round(Math.max(0, Math.min(1, e.hp - i)) * 10) / 10, q => v.style.setProperty('--c', q * 100 + '%')));
    poeSe('nome', nomeDe(J), v => { $('quem').textContent = v; }); const d = dietaDe(J); poeSe('d', J.comeu < 3 ? '' : DIETAS[d], v => { $('dietaNome').textContent = v ? v[0].toUpperCase() + v.slice(1) : 'Dieta'; }); poeSe('dv', Math.round(J.dieta * 40) / 40, v => { $('agulha').style.left = v * 100 + '%'; });
    for (const [id, ato, v] of [['atacar', 'A', e.m.ataca], ['defender', 'D', e.m.defende]]) {
      poeSe(id, v.map(p => p.tipo).join(), () => { const b = $(id); b.hidden = !v.length; if (v.length) Pintura.iconeEm(b.querySelector('canvas'), v[0].tipo); });
      if (v.length) { let q = 1; for (const p of v) q = Math.min(q, Math.max(0, ((e.espera[p.enc] || 0) - J.t) / p.d.esp)); poeSe(id + 'q', Math.round(q * 30) / 30, x => { $(id).style.setProperty('--q', x); }); }
    }
    poeSe('cq', Math.round(Math.max(0, e.descanso / e.m.folego) * 30) / 30, x => { $('correr').style.setProperty('--q', x); }); poeSe('novas', J.semVer || 0, v => { $('corpo').classList.toggle('novo', v > 0); });
  }

  // ---------- telas ----------
  const TELAS = ['capa', 'creditos', 'apoio', 'vagas', 'nasce', 'monta', 'outros', 'pausa', 'fim'];
  function vai(m) { if (modo === 'joga' && m !== 'joga') { Pintura.congela(); guardaJogo(); } modo = m; TELAS.forEach(t => { $(t).hidden = t !== m; }); $('hud').hidden = m !== 'joga'; if (m !== 'joga') { $('recado').hidden = true; recadoAte = 0; } soltaTudo(); }
  const miudo = g => ({ g, m: mede(g), id: 3, grupo: 1, eu: false, fase: 1, curva: 0, forca: .6, boca: 0, barriga: 0, ferida: 0, surto: 0, susto: 0, tonto: 0, fechado: 0, ericado: 0 });
  let vivos = []; // retratos que se mexem na tela atual: [canvas, bicho, opções]
  function capa() { const u = Cofre.ultima; $('seguir').hidden = u < 0; if (u >= 0) { const d = Cofre.ler(u); $('seguir').textContent = 'Continuar com ' + limpaNome(d.nome); $('seguir').onclick = () => abre(u); } $('novo').className = u < 0 ? 'forte' : ''; $('novo').textContent = u < 0 ? 'Criar meu bicho' : 'Meus bichos'; $('novo').onclick = () => u < 0 ? nascer(0) : vagas(); vivos = []; vai('capa'); }
  function vagas() {
    const ul = $('lista'); ul.textContent = ''; vivos = [];
    for (let i = 0; i < Cofre.VAGAS; i++) {
      const li = cria('li'), d = Cofre.ler(i), jogo = d && continua(d, 1); if (jogo) {
        const b = cria('button', 'vaga'), c = cria('canvas'), tx = cria('span'); tx.append(cria('b', '', nomeDe(jogo)), cria('small', '', `Tamanho ${jogo.nivel + 1}, ${DIETAS[dietaDe(jogo)]}. ${d.morador ? 'Já chegou à superfície' : CAMADAS[camadaDe(jogo.eu.y)].n}`)); b.append(c, tx); b.onclick = () => abre(i); const x = cria('button', 'lixo'); x.setAttribute('aria-label', 'Apagar ' + jogo.nome); x.onclick = () => confirma(li, i, jogo.nome); li.append(b, x); vivos.push([c, { ...miudo(jogo.eu.g), eu: true, grupo: 2, m: jogo.eu.m, marcas: jogo.marcas }]);
      } else if (Cofre.estragada(i)) { const b = cria('button', 'vaga vazia'); b.append(cria('span', '', 'Este lugar não abriu. Toque para liberar.')); b.onclick = () => confirma(li, i, 'o que está aqui'); li.append(b); }
      else { const b = cria('button', 'vaga vazia'); b.append(cria('span', '', 'Lugar livre: criar um bicho')); b.onclick = () => nascer(i); li.append(b); }
      ul.append(li);
    }
    const n = Cofre.moradores().length; $('avisoCofre').textContent = Cofre.seguro ? (n ? `${n} ${n > 1 ? 'bichos já chegaram' : 'bicho já chegou'} à superfície.` : 'Ficam guardados neste aparelho.') : 'Este navegador não deixa guardar: ao fechar, os bichos somem.'; vai('vagas');
  }
  function confirma(li, i, nome) { li.textContent = ''; const p = cria('p', '', `Apagar ${nome} para sempre?`), s = cria('button', 'perigo', 'Apagar'), n = cria('button', '', 'Manter'); s.onclick = () => { Cofre.apaga(i); vagas(); }; n.onclick = vagas; li.className = 'certeza'; li.append(p, n, s); n.focus(); }
  function abre(i) { const jogo = continua(Cofre.ler(i), (Math.random() * 2 ** 31) | 0); if (!jogo) { vagas(); return; } vaga = i; J = jogo; J.morador = !!Cofre.ler(i).morador; J.visitas = J.nivel; entra(); recado(`${nomeDe(J)} está de volta.`, 2.6); }
  function entra() { Pintura.limpa(); fila = []; fixo = null; lento = 1; visto = {}; J.semVer = 0; gerDita = J.ger; vai('joga'); ultimoGuardar = J.t; }

  // ---------- criar o bicho ----------
  const NOMES = ['Zuca', 'Bilu', 'Pipa', 'Tuta', 'Caju', 'Nino', 'Dengo', 'Mimo', 'Jujuba', 'Tico', 'Fubá', 'Lilo', 'Moqueca', 'Bento', 'Pitu', 'Cacau'], CORES = [24, 48, 92, 140, 190, 232];
  const ESCOLHAS = { forma: [['Redondo', 24, 'Aguenta mais pancada, nada menos.'], ['Médio', 88, 'Um pouco de tudo.'], ['Comprido', 200, 'Corta a água, mas vira devagar.']], olhos: [['Dois', 0, 'Enxergam um pouco mais longe.'], ['Um só', 1, 'Percebe presas no escuro.'], ['Quatro', 2, 'Sentem caçadores mais cedo.']], nado: [['Cílios', 0, 'Vira muito bem.'], ['Rabinho', 1, 'Nada um pouco mais rápido.'], ['Babados', 2, 'A arrancada volta mais cedo.']] };
  let feito = null;
  function nascer(i) { vaga = i; sorteiaBicho(); vai('nasce'); }
  function sorteiaBicho() { const s = v => v[Math.floor(Math.random() * v.length)]; feito = { cor: s(CORES), asp: s(ESCOLHAS.forma)[1], olhos: s(ESCOLHAS.olhos)[1], base: s(ESCOLHAS.nado)[1], pinta: Math.floor(Math.random() * 4) }; $('nomeBicho').value = s(NOMES); pintaEscolhas(); $('efeito').textContent = 'Nenhuma escolha fecha caminho: o resto ele ganha no mar.'; }
  function pintaEscolhas() {
    for (const [id, campo] of [['forma', 'asp'], ['olhos', 'olhos'], ['nado', 'base']]) { const d = $('op-' + id); d.textContent = ''; for (const [n, v, t] of ESCOLHAS[id]) { const b = cria('button', feito[campo] === v ? 'sim' : '', n); b.setAttribute('aria-pressed', feito[campo] === v); b.onclick = () => { feito[campo] = v; $('efeito').textContent = `${n}: ${t[0].toLowerCase() + t.slice(1)}`; pintaEscolhas(); }; d.append(b); } }
    const d = $('op-cor'); d.textContent = ''; CORES.forEach((c, i) => { const b = cria('button', 'cor' + (feito.cor === c ? ' sim' : '')); b.style.background = `hsl(${c / 255 * 360} 76% 64%)`; b.setAttribute('aria-label', 'Cor ' + (i + 1)); b.onclick = () => { feito.cor = c; pintaEscolhas(); }; d.append(b); }); const m = cria('button', 'cor pinta'); m.textContent = '✦'; m.setAttribute('aria-label', 'Trocar o desenho da pele'); m.onclick = () => { feito.pinta = (feito.pinta + 1) % 4; pintaEscolhas(); }; d.append(m);
    vivos = [[$('berco'), { ...miudo({ ...feito, jeito: [128, 128, 128, 128], p: [] }), eu: true, grupo: 2, forca: .9 }, { r: 34 }]];
  }
  $('sorteia').onclick = sorteiaBicho; $('nascer').onclick = () => { const nome = limpaNome($('nomeBicho').value) || NOMES[0]; $('nomeBicho').blur(); J = novoJogo((Math.random() * 2 ** 31) | 0, { nome, corpo: { ...feito } }); entra(); guardaJogo(); recado('Arraste o polegar na água para nadar.', 3.4); recado('Coma algas ou bichos menores, como preferir.', 3.4); recado('O que você come decide que partes caem.', 3.4); }; $('desiste').onclick = capa; $('voltaCapa').onclick = capa;

  // ---------- créditos e apoio: o apoio só se abre daqui ----------
  function pintaQR(c, q, s = 6) { const l = (q.n + 8) * s, g = c.getContext('2d'); c.width = c.height = l; g.fillStyle = '#fff'; g.fillRect(0, 0, l, l); g.fillStyle = '#06202a'; for (let y = 0; y < q.n; y++) for (let x = 0; x < q.n; x++) if (q.m[y * q.n + x]) g.fillRect((x + 4) * s, (y + 4) * s, s, s); }
  function copiaDe(id, v, feito, campo) { const b = $(id), nome = b.textContent; b.onclick = async () => { try { await navigator.clipboard.writeText(v); b.textContent = feito; setTimeout(() => { b.textContent = nome; }, 3000); } catch { const e = $(campo); e.hidden = false; e.value = v; e.focus(); e.select(); } }; }
  { const abreTela = t => () => { vivos = []; vai(t); $(t).scrollTop = 0; }; $('verCred').onclick = $('saiApoio').onclick = abreTela('creditos'); $('apoiar').onclick = abreTela('apoio'); $('saiCred').onclick = () => capa(); $('apoiar').hidden = !APOIO.vale; $('pix').hidden = !APOIO.temPix; $('gh').hidden = !APOIO.temSponsors; if (APOIO.temSponsors) $('sponsors').href = APOIO.sponsors;
    if (APOIO.temPix) { const cod = codigoPix(APOIO); pintaQR($('qrpix'), qrcode(cod, '')); $('pixp').textContent = `Quem recebe: ${APOIO.nome}. Copie o código e cole no aplicativo do banco, em Pix Copia e Cola, ou aponte a câmera de outro aparelho.`; copiaDe('copiapix', cod, 'Código copiado', 'pixe'); copiaDe('copiachave', APOIO.chave, 'Chave copiada', 'pixe'); } }

  // ---------- montar o corpo ----------
  const LUGAR = [[[0, -1]], [[-.78, -.62], [.78, -.62]], [[-1, .1], [1, .1]], [[-.72, .78], [.72, .78]], [[0, 1.08]]]; let corpoNovo = [], mao = null, antesM = null;
  function abreMonta() { corpoNovo = J.eu.g.p.map(q => q.slice()); mao = null; antesM = J.eu.m; J.semVer = 0; vai('monta'); pintaMonta('Toque numa parte e depois num lugar do corpo.'); }
  const provaG = p => ({ ...J.eu.g, p }), medeP = p => mede(provaG(p), J.saco);
  function compara(a, b) {
    const f = [], p = (x, y) => Math.round((y / x - 1) * 100), n = p(a.nado, b.nado), g = p(a.giro, b.giro); if (Math.abs(n) > 2) f.push([`Nado ${n > 0 ? '+' : '−'}${Math.abs(n)}%`, n > 0]); if (Math.abs(g) > 4) f.push([`Curva ${g > 0 ? '+' : '−'}${Math.abs(g)}%`, g > 0]); if (Math.abs(b.visao - a.visao) > .3) f.push([b.visao > a.visao ? 'Vê mais longe' : 'Vê menos', b.visao > a.visao]); if (Math.abs(b.casca - a.casca) > .03) f.push([`Casca em ${Math.round(b.casca * 100)}%`, b.casca > a.casca]); return f;
  }
  function pintaMonta(aviso) {
    const max = LUGARES[J.nivel], m = medeP(corpoNovo); $('titMonta').textContent = `O corpo de ${J.nome}`; $('conta').textContent = `${corpoNovo.length} de ${max} lugares usados` + (max < NE ? '. Crescer abre mais.' : '.'); vivos = [[$('boneco'), { ...miudo(provaG(corpoNovo)), m, eu: true, grupo: 2, forca: .8, marcas: J.marcas }, { cima: true, r: 27 }]];
    const pal = $('encaixes'); pal.textContent = ''; LUGAR.forEach((v, e) => v.forEach(([x, y]) => { const q = corpoNovo.find(q => q[1] === e), b = cria('button', 'encaixe' + (q ? ' cheio' : '') + (mao !== null ? ' pisca' : '')); b.style.left = `calc(50% + ${x * 84}px)`; b.style.top = `calc(50% + ${y * 82}px)`; b.dataset.e = e; b.setAttribute('aria-label', (q ? PECAS[q[0]].n + ' ' : 'Lugar livre ') + ENCAIXE[e]); if (q) { const c = cria('canvas'); b.append(c); b.style.borderColor = Pintura.FAM[PECAS[q[0]].d]; requestAnimationFrame(() => Pintura.iconeEm(c, q[0])); } b.onclick = () => toca(e); pal.append(b); }));
    const t = $('tem'); const rola = t.scrollLeft; t.textContent = ''; let n = 0; J.saco.forEach((k, tipo) => { if (!k) return; n++; const p = PECAS[tipo], usa = corpoNovo.some(q => q[0] === tipo), b = cria('button', 'parte' + (mao === tipo ? ' sim' : '') + (usa ? ' usada' : '')), c = cria('canvas'), g = nivelDe(k); b.style.setProperty('--f', Pintura.FAM[p.d]); b.append(c, cria('span', '', p.n + (g > 1 ? ' ' + 'I'.repeat(g) : ''))); b.dataset.t = tipo; b.onclick = () => { mao = mao === tipo ? null : tipo; pintaMonta(mao === null ? '' : p.t); }; t.append(b); requestAnimationFrame(() => Pintura.iconeEm(c, tipo)); }); t.scrollLeft = rola; if (!n) t.append(cria('p', '', 'Ainda sem partes. Coma: elas caem dos outros bichos.'));
    if (aviso !== undefined) $('explica').textContent = aviso; const el = $('fichas'); el.textContent = ''; for (const [x, bom] of compara(antesM, m)) el.append(cria('li', bom ? 'bom' : 'ruim', x));
  }
  function toca(e) {
    const q = corpoNovo.find(q => q[1] === e); if (mao === null) { if (q) { corpoNovo = corpoNovo.filter(x => x !== q); pintaMonta(`${PECAS[q[0]].n}: tirada. Ela continua sua.`); } else pintaMonta('Escolha uma parte aqui embaixo primeiro.'); return; }
    const p = corpoNovo.filter(x => x[1] !== e && x[0] !== mao); if (PECAS[mao].d === RARA && p.some(x => PECAS[x[0]].d === RARA)) { pintaMonta('Só cabe uma parte rara por vez. Toque na outra para tirar.'); return; } if (p.length >= LUGARES[J.nivel]) { pintaMonta('Os lugares acabaram. Toque num lugar já ocupado para trocar.'); return; }
    p.push([mao, e]); corpoNovo = p; const n = PECAS[mao].n; mao = null; pintaMonta(`${n} ${ENCAIXE[e]}.`);
  }
  // também dá para arrastar a parte até o corpo
  let arr = null; $('tem').addEventListener('pointerdown', e => { const b = e.target.closest('.parte'); if (b) arr = { id: e.pointerId, t: +b.dataset.t, x: e.clientX, y: e.clientY, ja: false }; });
  addEventListener('pointermove', e => { if (!arr || arr.id !== e.pointerId) return; if (!arr.ja && arr.y - e.clientY > 14) { arr.ja = true; mao = arr.t; pintaMonta(PECAS[arr.t].t); const f = $('fantasma'); f.hidden = false; Pintura.iconeEm(f, arr.t); } if (arr.ja) { const f = $('fantasma'); f.style.left = e.clientX + 'px'; f.style.top = e.clientY - 26 + 'px'; } });
  const fimArr = e => { if (!arr || arr.id !== e.pointerId) return; const a = arr; arr = null; $('fantasma').hidden = true; if (!a.ja || e.type !== 'pointerup') return; let m = null, d = 52; for (const b of $('encaixes').children) { const r = b.getBoundingClientRect(), q = Math.hypot(r.left + r.width / 2 - e.clientX, r.top + r.height / 2 - e.clientY + 26); if (q < d) { d = q; m = b; } } mao = a.t; if (m) toca(+m.dataset.e); else { mao = null; pintaMonta(''); } }; addEventListener('pointerup', fimArr); addEventListener('pointercancel', fimArr);
  $('pronto').onclick = () => { if (!monta(J, corpoNovo)) { pintaMonta('Essa montagem não coube.'); return; } const a = J.eu.m.ataca.length, d = J.eu.m.defende.length; vai('joga'); if (a) uma('atk', 'Botão novo: atacar.', 2.6); if (d) uma('def', 'Botão novo: defender.', 2.6); guardaJogo(); }; $('corpo').onclick = abreMonta;

  // ---------- os outros também mudam ----------
  function frase(m) { const v = Math.round(m.v * 100), d = Math.round(m.v * 10); return { nado: v > 0 ? `Nadam ${v}% mais rápido` : `Nadam ${-v}% mais devagar`, medo: m.v > 0 ? 'Fogem de mais longe' : 'Ficaram mais distraídos', ferrao: m.z > 0 ? `${d} em cada 10 têm espinho ou veneno` : 'Perderam espinhos', casca: m.z > 0 ? `${d} em cada 10 têm casca` : 'Perderam a casca', sente: m.z > 0 ? `${d} em cada 10 têm sentidos melhores` : 'Ficaram menos atentos' }[m.k]; }
  function abreOutros() {
    const a = J.inicio, b = retrato(J), m = mudou(a, b).filter(x => Math.abs(x.z) > .45).slice(0, 2), n = J.cont.comidos; $('agora').textContent = `Geração ${Math.round(b.ger)}`; $('mudou').textContent = m.length ? m.map(frase).join('. ') + '.' : 'Ainda são quase iguais aos primeiros.'; $('porque').textContent = n ? `${J.nome} comeu ${n} ${n > 1 ? 'bichos' : 'bicho'}. Quem escapou deixou filhotes.` : 'Quem viveu mais deixou mais filhotes.';
    let g = b.g; if (m.length && m[0].z > 0) { const valor = { nado: x => x.m.nado, medo: x => x.g.jeito[1], ferrao: x => x.m.ferrao + x.m.veneno, casca: x => x.m.casca, sente: x => x.m.perigo + x.m.visao }[m[0].k], v = J.bichos.filter(x => x.grupo === 1).sort((x, y) => valor(x) - valor(y)); if (v.length) g = v[Math.floor(v.length * .75)].g; } vivos = [[$('foto0'), miudo(a.g)], [$('foto1'), miudo(g)]]; vai('outros');
  }
  $('segue').onclick = () => vai('joga'); $('pausar').onclick = () => { if (modo !== 'joga') return; $('ate').textContent = ''; for (const l of historia(J)) $('ate').append(cria('p', '', l)); vivos = []; vai('pausa'); }; $('volta').onclick = () => vai('joga'); $('sai').onclick = vagas;
  function acaba() { const h = historia(J); $('titFim').textContent = `${nomeDe(J)} chegou à superfície!`; $('historia').textContent = ''; for (const l of h) $('historia').append(cria('p', '', l)); $('marca').textContent = `Depois de ${Math.round(J.t / 60)} minutos no mar.`; vivos = []; modo = 'salto'; vai('fim'); }
  $('fica').onclick = () => { const e = J.eu; e.y = SUPERFICIE + J.S * 9; e.vy = 0; J.estado = 'nada'; e.feliz = 0; Pintura.limpa(); vai('joga'); guardaJogo(); recado('O mar continua seu. Desça quando quiser.', 3.2); }; $('outro').onclick = vagas;

  // ---------- joystick e botões: cada dedo cuida de uma coisa ----------
  let joy = null, age1 = {}, teclas = {}; const RJ = 46, pau = $('pau'), bola = $('bola'); function base0() { pau.style.left = '78px'; pau.style.top = H - 88 + 'px'; }
  function soltaTudo() { joy = null; age1 = {}; pau.classList.remove('ativo'); bola.style.transform = ''; base0(); }
  tela.addEventListener('pointerdown', e => { e.preventDefault(); if (modo !== 'joga' || joy) return; try { tela.setPointerCapture(e.pointerId); } catch { /* segue sem captura */ } const x = lim(e.clientX, 62, W - 62), y = lim(e.clientY, 120, H - 62); joy = { id: e.pointerId, x, y, dx: e.clientX - x, dy: e.clientY - y }; pau.style.left = x + 'px'; pau.style.top = y + 'px'; pau.classList.add('ativo'); mexe(); });
  function mexe() { const d = Math.hypot(joy.dx, joy.dy), k = d > RJ ? RJ / d : 1; bola.style.transform = `translate(${joy.dx * k}px,${joy.dy * k}px)`; }
  tela.addEventListener('pointermove', e => { if (!joy || joy.id !== e.pointerId) return; joy.dx = e.clientX - joy.x; joy.dy = e.clientY - joy.y; const d = Math.hypot(joy.dx, joy.dy); if (d > RJ * 1.7) { const k = (d - RJ * 1.7) / d; joy.x += joy.dx * k; joy.y += joy.dy * k; joy.dx *= 1 - k; joy.dy *= 1 - k; pau.style.left = joy.x + 'px'; pau.style.top = joy.y + 'px'; } mexe(); });
  const larga = e => { if (joy && joy.id === e.pointerId) { joy = null; pau.classList.remove('ativo'); bola.style.transform = ''; base0(); } }; tela.addEventListener('pointerup', larga); tela.addEventListener('pointercancel', larga);
  for (const id of ['correr', 'atacar', 'defender']) { const b = $(id); b.addEventListener('pointerdown', e => { e.preventDefault(); if (modo === 'joga') age1[id] = 1; }); b.addEventListener('click', e => { if (e.detail === 0 && modo === 'joga') age1[id] = 1; }); }
  addEventListener('contextmenu', e => e.preventDefault()); const T = { ' ': 'correr', j: 'atacar', k: 'defender' };
  addEventListener('keydown', e => { if (e.target.tagName === 'INPUT' || e.target.tagName === 'BUTTON' && (e.key === ' ' || e.key === 'Enter')) return; const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; teclas[k] = 1; if (T[k] && !e.repeat) { age1[T[k]] = 1; e.preventDefault(); } if (k === 'Escape') { if (modo === 'joga') $('pausar').click(); else if (modo === 'pausa') vai('joga'); } }); addEventListener('keyup', e => { delete teclas[e.key.length === 1 ? e.key.toLowerCase() : e.key]; }); addEventListener('blur', () => { teclas = {}; soltaTudo(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && modo === 'joga') $('pausar').click(); tela0 = 0; }); addEventListener('pagehide', guardaJogo);
  function comando() {
    const c = { ang: J.eu.ang, forca: 0, correr: !!age1.correr, atacar: !!age1.atacar, defender: !!age1.defender }; age1 = {}; const kx = (teclas.ArrowRight || teclas.d ? 1 : 0) - (teclas.ArrowLeft || teclas.a ? 1 : 0), ky = (teclas.ArrowDown || teclas.s ? 1 : 0) - (teclas.ArrowUp || teclas.w ? 1 : 0);
    if (kx || ky) { c.ang = Math.atan2(ky, kx); c.forca = 1; } else if (joy) { const d = Math.hypot(joy.dx, joy.dy); if (d > 7) { c.ang = Math.atan2(joy.dy, joy.dx); c.forca = Math.min(1, .25 + d / RJ * .8); } } return c;
  }

  // ---------- acontecimentos viram recado ----------
  let gerDita = 1, pedeMonta = 0, pedeOutros = false; const conta = (n, u, v) => n === 1 ? '1 ' + u : n + ' ' + v, tremer = ms => { if (navigator.vibrate) try { navigator.vibrate(ms); } catch { /* sem vibração */ } };
  function letreiro(t) { const l = $('letreiro'); l.textContent = t; l.classList.remove('passa'); void l.offsetWidth; l.classList.add('passa'); }
  function ouve() {
    for (const e of J.ev) {
      Pintura.aconteceu(e, J); if (modo !== 'joga') continue;
      if (e.k === 'fere' && e.b.eu) { tremer(40); if (e.modo === 'ferrao') uma('espinho', 'Espinhos! Ataque por onde não furam.'); if (e.modo === 'veneno') uma('veneno', 'Esse tem veneno: morder arde.'); }
      if (e.k === 'casca') uma(e.b.eu ? 'casca' : 'casca2', e.b.eu ? 'Sua casca segurou a mordida.' : 'Tem casca: morda de novo ou por outro lado.', 2.8);
      if (e.k === 'caiu') { if (e.rara) recado(`Parte rara solta: ${PECAS[e.tipo].n}!`, 3, 'aviso'); else uma('caiu', 'Uma parte se soltou. Nade até ela.'); }
      if (e.k === 'peca') { const p = PECAS[e.tipo]; J.semVer = (J.semVer || 0) + 1; tremer(20); recado(e.sobe > 1 ? `${p.n} subiu para o nível ${e.sobe}.` : `Nova parte: ${p.n}.`, 2.6, e.rara ? 'aviso' : ''); if (!falados.monta) { falados.monta = 1; pedeMonta = .9; } }
      if (e.k === 'cresceu') { const a = LUGARES[J.nivel] > LUGARES[J.nivel - 1]; recado(`${J.nome} cresceu!${a ? ' Mais um lugar no corpo.' : ''}`, 2.8, 'aviso'); const c = CAMADAS.findIndex(c => c.pede === J.nivel && c.pede); if (c > 0) recado(`Já aguenta subir: ${CAMADAS[c].n}. Só se quiser.`, 3.6); if (J.nivel % 3 === 2) pedeOutros = true; guardaJogo(); }
      if (e.k === 'pronto') { recado(`${J.nome} já pode alcançar a superfície. Sem pressa.`, 4, 'aviso'); }
      if (e.k === 'camada') letreiro(CAMADAS[e.cam].n); if (e.k === 'frio') recado(e.pede === ULTIMO && e.cam === 4 ? 'A superfície só se abre no tamanho 10.' : `Água fria demais. Volte no tamanho ${e.pede + 1}.`, 2.6);
      if (e.k === 'marca') recado(`${J.nome} ganhou uma cicatriz.`, 2.4); if (e.k === 'morreu') { fila = []; recadoAte = 0; recado(`${J.nome} ${e.de ? 'virou comida' : 'não resistiu'}. Do ovo nasce ${nomeDe(J)}.`, 3.2, 'aviso'); } if (e.k === 'chocou') recado('Mesmo corpo, mesmas partes. Perdeu meia barra.', 3);
      if (e.k === 'climaAviso') fixo = { txt: e.c.k === 'ar' ? 'A água está ficando parada…' : 'A água começou a puxar…', tom: 'aviso' }; if (e.k === 'clima') fixo = { txt: e.c.k === 'ar' ? 'Faltou ar! Passe pelas bolhas.' : 'Correnteza! Nade contra os riscos.', tom: 'perigo' };
      if (e.k === 'climaFim') { fixo = null; const c = e.c, k = c.mortos.filter(q => q.caca).length, n = c.mortos.length; recado(n ? `Passou. Levou ${conta(n, 'bicho', 'bichos')}${k ? `, ${conta(k, 'caçador', 'caçadores')}` : ''}.` : 'Passou, e todos aguentaram.', 3.4); }
    } J.ev.length = 0;
  }
  function dicas() {
    const e = J.eu; if (J.t > 14) uma('correr', 'Botão correr: uma arrancada.', 2.8); if (!falados.cacador && J.bichos.some(b => b.cacando > 0 && b.presa === e)) uma('cacador', 'Um caçador te viu. Fuja ou enfrente.', 2.8, 'perigo'); if (!falados.rara && J.bichos.some(b => b.rara !== null && Math.hypot(b.x - e.x, b.y - e.y) < J.S * 20)) uma('rara', 'Brilho dourado: esse carrega uma parte rara.', 3.4, 'aviso');
    if (J.estado === 'nada' && J.ger > gerDita + 4 && !fila.length && !fixo) { gerDita = J.ger; const m = mudou(J.inicio, retrato(J))[0]; if (Math.abs(m.z) > .8) recado(`Geração ${Math.round(J.ger)} do mar: ${frase(m).replace(/^./, c => c.toLowerCase())}.`, 3.2); }
  }

  // ---------- relógio ----------
  let soma = 0, qn = 0, ruim = 0;
  function quadro(agora) {
    requestAnimationFrame(quadro); const real = tela0 ? (agora - tela0) / 1000 : 1 / 60; tela0 = agora; let dt = Math.min(.05, Math.max(.001, real)); const t = agora / 1000;
    if (real < .25) { soma += real; if (++qn === 80) { if (soma / qn > .0215) { if (++ruim >= 2 && corte > 1.1) { corte = corte > 1.5 ? 1.5 : 1.1; if (corte < 1.5) Pintura.poupa(true); ajeita(); ruim = 0; } } else ruim = 0; soma = qn = 0; } }
    if (innerWidth !== W || innerHeight !== H) ajeita(); if (modo === 'capa') { demo(dt); return; }
    if (modo === 'joga') {
      lento += ((J.estado === 'ovo' ? .4 : 1) - lento) * Math.min(1, dt * 8); dt *= lento; const c = comando(), n = Math.ceil(dt / .02); for (let i = 0; i < n && J.estado !== 'subiu'; i++) passo(J, dt / n, i ? { ang: c.ang, forca: c.forca } : c);
      ouve(); painel(); recados(t); dicas(); Pintura.cena(J, dt); if (J.t - ultimoGuardar > 8) guardaJogo();
      if (J.estado === 'subiu') { tFim = 0; if (!J.morador) { J.morador = true; Cofre.novoMorador({ n: nomeDe(J), c: codifica(meuBicho(J)), p: J.saco.slice(), m: J.marcas.slice(), h: historia(J), em: Date.now() }); } const d = guarda(J); d.y = Math.round(SUPERFICIE + J.S * 9); d.morador = true; Cofre.guarda(vaga, d); modo = 'salto'; $('hud').hidden = true; $('recado').hidden = true; }
      else if (pedeMonta > 0 && (pedeMonta -= dt) <= 0) { if (J.estado === 'nada' && J.atras === 0) abreMonta(); else pedeMonta = .5; } else if (pedeOutros && J.estado === 'nada' && J.atras === 0 && !J.clima) { pedeOutros = false; abreOutros(); }
    } else if (modo === 'salto') { tFim += dt; Pintura.salto(J, tFim); if (tFim > 3.4) acaba(); }
    else { if (modo === 'fim') { tFim += dt; Pintura.salto(J, tFim); } else Pintura.parado(); for (const [c, b, o] of vivos) { b.fase += dt * 9; if (c.isConnected) Pintura.retratoEm(c, b, t, o); } }
  }
  // abertura: o mar vive sozinho, com um bicho pilotado
  let D0 = null, cD = null, uD = 0; function demo(dt) {
    if (!D0) { D0 = novoJogo((Math.random() * 1e9) | 0, { semClima: true, corpo: { cor: CORES[Math.floor(Math.random() * 6)], asp: 88, olhos: 0, base: 1, pinta: 1 } }); for (const k of ['nadadeira', 'antena']) D0.saco[TIPO[k]] = 1; montaSozinho(D0); Pintura.limpa(); }
    uD -= dt; if (uD <= 0) { uD = .1; cD = piloto(D0, .9); } passo(D0, dt, cD); cD = { ang: cD.ang, forca: cD.forca }; for (const e of D0.ev) { Pintura.aconteceu(e, D0); if (e.k === 'peca') montaSozinho(D0); } D0.ev.length = 0; if (D0.nivel > 2) D0 = null; else Pintura.cena(D0, dt, { semAviso: true, perto: 1.3, cy: .5 });
  }
  [...'Evolução'].forEach((l, i) => { const s = cria('span', '', l); s.style.cssText = `font-size:${.56 + i * .075}em;animation-delay:${-i * .18}s`; $('nome').append(s); });
  addEventListener('resize', ajeita); ajeita(); window.__evolucao = { get J() { return J; }, get modo() { return modo; }, vai, abreMonta, abreOutros, capa, vagas, acaba }; capa(); requestAnimationFrame(quadro);
})();
