// As regras do jogo no Node, sem tela: as mesmas fontes que vão para a página.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const le = (f) => readFileSync(new URL(`../fontes/${f}.js`, import.meta.url), 'utf8');
export function carrega() {
  const c = { Math, console, Uint8Array }; vm.createContext(c);
  vm.runInContext(le('nucleo').replace("'use strict';", '') + ';' + ['lagoa', 'visita', 'apoio'].map(le).join(';') + ';this.N={codifica,decodifica,mede,novoJogo,passo,monta,montaSozinho,meuBicho,piloto,sorteio,nomeDe,limpaNome,guarda,continua,nivelDe,historia,comecaClima,dietaDe,bicho,filhote,primeiro,vidaDe,gomosDe,lugaresDe,GOMOS,NE,ESPECIES,paraVisita,leVisita,poeVisita,empacota,desempacota,leEntrada,leMorador,novaLagoa,medidaLagoa,passoLagoa,jogaPetisco,nivelDe2:nivelDe,PECAS,TIPO,DIETAS,TAM,ULTIMO,SUPERFICIE,NP,RARA,APOIO,codigoPix,crc16,qrcode};', c);
  return c.N;
}
