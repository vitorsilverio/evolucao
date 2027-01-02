// Junta as fontes numa página só: npm run monta. Com --confere, só diz se site/index.html está em dia.
import { readFileSync, writeFileSync } from 'node:fs';
const raiz = new URL('..', import.meta.url), le = (f) => readFileSync(new URL(f, raiz), 'utf8');
export function pagina() {
  let h = le('fontes/modelo.html');
  const letra = ([nome, peso, arquivo]) => `@font-face{font-family:"${nome}";font-weight:${peso};font-display:swap;src:url(data:font/woff2;base64,${readFileSync(new URL(`fontes/letras/${arquivo}-normal.woff2`, raiz)).toString('base64')}) format("woff2")}`;
  h = h.replace('/*PAPEL*/', () => [['Londrina Solid', 400, 'londrina-solid-latin-400'], ['Londrina Solid', 900, 'londrina-solid-latin-900'], ['Nunito', 600, 'nunito-latin-600'], ['Nunito', 800, 'nunito-latin-800']].map(letra).join('\n') + '\n' + le('fontes/papel.css').trim());
  for (const f of ['nucleo', 'cofre', 'lagoa', 'visita', 'apoio', 'pintura', 'tela']) h = h.replace(`/*${f.toUpperCase()}*/`, () => le(`fontes/${f}.js`).trim());
  return h;
}
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replaceAll('\\', '/').split('/').at(-1))) {
  if (process.argv.includes('--confere')) { if (pagina() !== le('site/index.html')) { console.error('site/index.html não está em dia: rode npm run monta'); process.exit(1); } }
  else { writeFileSync(new URL('site/index.html', raiz), pagina()); console.log('site/index.html', Math.round(pagina().length / 1024) + ' KB'); }
}
