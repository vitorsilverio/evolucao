// Junta as fontes numa página só: npm run monta. Com --confere, só diz se site/index.html está em dia.
import { readFileSync, writeFileSync } from 'node:fs';
const raiz = new URL('..', import.meta.url), le = (f) => readFileSync(new URL(f, raiz), 'utf8');
export function pagina() {
  let h = le('fontes/modelo.html');
  for (const f of ['nucleo', 'cofre', 'apoio', 'pintura', 'tela']) h = h.replace(`/*${f.toUpperCase()}*/`, () => le(`fontes/${f}.js`).trim());
  return h;
}
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replaceAll('\\', '/').split('/').at(-1))) {
  if (process.argv.includes('--confere')) { if (pagina() !== le('site/index.html')) { console.error('site/index.html não está em dia: rode npm run monta'); process.exit(1); } }
  else { writeFileSync(new URL('site/index.html', raiz), pagina()); console.log('site/index.html', Math.round(pagina().length / 1024) + ' KB'); }
}
