// Partidas inteiras, do fundo à superfície: npm run simula -- <linha> <partidas> <semente>. Leva perto de um minuto por partida.
import { joga } from './partida.js';
const linhas = { herbivoro: { estilo: 'herb' }, onivoro: {}, carnivoro: { estilo: 'carn' }, 'herbivoro-fraco': { estilo: 'herb', hab: .3 }, 'onivoro-fraco': { hab: .3 }, 'carnivoro-fraco': { estilo: 'carn', hab: .3 }, 'sem-raras': { semRara: true }, 'ao-acaso': { monta: 'acaso' }, 'sem-partes': { monta: 'nada', ate: 1200 }, tonto: { tipo: 'tonto', ate: 600 }, parado: { tipo: 'parado', ate: 300 } };
// quem devia chegar e quem não devia: é isto que diz se o equilíbrio se perdeu
const deveChegar = { herbivoro: true, onivoro: true, carnivoro: true, 'herbivoro-fraco': true, 'onivoro-fraco': true, 'carnivoro-fraco': true, 'sem-raras': true, 'sem-partes': false, tonto: false, parado: false };
const [qual = 'onivoro', n = '1', semente = '1000'] = process.argv.slice(2); if (!linhas[qual]) { console.error('linhas:', Object.keys(linhas).join(', ')); process.exit(2); }
let chegou = 0;
for (let i = 0; i < +n; i++) { const J = joga(+semente + i, linhas[qual]), m = J.med, sim = J.estado === 'subiu'; chegou += sim; console.log(`${qual} ${+semente + i}: ${sim ? 'chegou' : 'não chegou'} em ${(J.t / 60).toFixed(1)} min, tamanho ${J.nivel + 1}, ${J.mortes} mortes, ${m.partes} partes (${m.raras} raras), ${m.clima} catástrofes, ${Math.round(m.maiorNovo)} s no maior trecho sem novidade`); }
if (qual in deveChegar && chegou !== (deveChegar[qual] ? +n : 0)) { console.error(`esperava ${deveChegar[qual] ? 'que todas chegassem' : 'que nenhuma chegasse'}`); process.exit(1); }
