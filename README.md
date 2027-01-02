# Evolução

Um jogo de navegador em que um bicho nasce no fundo do mar e evolui até alcançar a superfície. Você come, ganha partes dos outros, monta o corpo e decide quando subir.

**Jogar:** https://evolucao.vitorsilverio.dev

Esta é uma versão inicial, com arte de papel recortado e ainda sem som.

## Como se joga

- **Criar:** você escolhe a forma, os olhos, o jeito de nadar, a cor e o nome. Nenhuma escolha fecha caminho.
- **Comer:** quem vive de algas ganha partes de defesa, como espinhos, casca e veneno. Quem caça ganha presas, garras e velocidade. Quem come de tudo fica no meio.
- **Montar:** as partes se soltam dos outros bichos e se encaixam em cinco lugares do corpo. Cada camada nova do mar dá um gomo, com mais um lugar, até oito. Peça repetida sobe de nível e muda de forma. As raras vêm por sorte, e quem as carrega brilha em dourado.
- **Subir:** o mar tem quatro camadas, e cada uma pede um tamanho. Dá para ficar onde estiver bom ou voltar.
- **Os outros também evoluem:** quem escapa deixa filhotes, e o mar muda conforme o que você come.
- **Catástrofes:** são raras, sem hora marcada, e podem virar o jogo.

Morrer não apaga nada: do ovo nasce o próximo da linhagem, com o mesmo corpo e as mesmas partes.

O jogo é mais de celular: um polegar no joystick, o outro nos botões de correr, atacar e defender. No computador, setas ou WASD nadam, espaço corre, J ataca e K defende.

## Como funciona

A página publicada é uma só, [`site/index.html`](site/index.html), sem dependências e sem servidor. Ela é montada a partir de [`fontes/`](fontes):

- `nucleo.js`: as regras e a física, sem nada de tela. É o que os testes jogam.
- `cofre.js`: o único lugar que salva e lê. São cinco bichos, guardados no aparelho de quem joga.
- `lagoa.js`: onde moram os que chegaram à superfície. `visita.js`: o bicho que viaja por link, só com números, e o texto que leva os bichos para outro aparelho.
- `pintura.js`, `papel.css` e `letras/`: todo o desenho, em papel recortado.
- `tela.js` e `modelo.html`: menus, joystick, botões e o relógio.
- `apoio.js`: o código Pix e o QR code dos Créditos.

O nado sai do corpo: cada parte empurra ou freia conforme a forma e o lugar em que foi encaixada.

## Desenvolvimento

É preciso o Node 22 ou mais novo:

```sh
npm ci
npm run monta        # junta as fontes em site/index.html
npm test             # regras, salvamento, página e apoio
npm run test:tela    # precisa do Google Chrome instalado
npm run simula -- onivoro 2   # partidas inteiras, perto de um minuto cada
```

Mudou algo em `fontes/`, rode `npm run monta` e mande as duas coisas no mesmo commit: um teste confere. As simulações longas ficam em Actions, Simulações, e só rodam à mão.

Cada merge no `main` publica o site no GitHub Pages.

## Licença

[PolyForm Noncommercial 1.0.0](LICENSE): você pode ver, jogar, modificar e compartilhar o código sem fins comerciais. Uso comercial só com autorização do autor.

O jogo não leva imagem, som nem biblioteca de terceiros: tudo o que aparece é desenhado pelo código. As letras são [Londrina Solid](https://github.com/marcelommp/Londrina-Typeface) e [Nunito](https://github.com/googlefonts/nunito), sob a SIL Open Font License 1.1, que está em `fontes/letras/`. O gerador de QR code veio do [Elementos](https://github.com/vitorsilverio/elementos), do mesmo autor. O `playwright-core`, usado só nos testes e fora da página, é da Microsoft, sob a licença Apache 2.0.
