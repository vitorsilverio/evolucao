# Evolução: guia para quem mexe no código

Escreva em português: código, comentários, commits e PRs.

- **Nada de um corpo certo.** O tutorial não empurra uma montagem, e as três dietas chegam à superfície. Parte rara é forte, mas só cabe uma por vez e nenhuma decide a partida sozinha. Mudou números, rode as simulações.
- **Sem pressa.** O jogo é para evoluir bastante antes de subir. Morrer não apaga o bicho, as partes nem o nome.
- **Regras sem tela.** `fontes/nucleo.js` roda igual no navegador e no Node. Desenho fica só em `fontes/pintura.js`, que lê o jogo e não muda nada nele.
- **Salvar** passa só por `fontes/cofre.js`, com `guarda()` e `continua()`, que confere campo por campo. Campo novo é opcional na leitura: o bicho de quem já joga nunca se perde.
- **O que vem de fora** (nome, código, salvamento) é conferido por inteiro ou recusado, e vai à tela como texto, nunca como HTML.
- **Limites:** sem custo, servidor, conta, chave, anúncio nem dependência na página. Nenhum dado pessoal além do que está nos Créditos.
- **Apoie** só se abre de dentro dos Créditos. Nunca no fim da partida nem na tela inicial.
- **Celular primeiro:** tela de 320 por 551 pontos é a principal. Nada passa da borda de 312 a 412 pontos, e andar e atacar funcionam com dois dedos ao mesmo tempo.
- **Corpo que cresce:** cada camada nova dá um gomo, até três. Gomo dá lugar e cobra peso e curva: nenhum tamanho de corpo pode ganhar sempre.
- **Cor é identidade** da espécie e da família. Nada na tela diz por cor quem é fácil ou perigoso: isso se lê no corpo, no tamanho e no jeito. Vencer um maior com a arma certa tem de funcionar e valer a pena.
- **Peças:** `PECAS` só cresce no fim, porque a ordem é a dos salvamentos e dos links.
- **Página montada:** `site/index.html` sai de `npm run monta`. Não edite à mão.
