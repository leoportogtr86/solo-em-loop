# Solo em Loop

**Abra o app: [Solo em Loop no GitHub Pages](https://leoportogtr86.github.io/solo-em-loop/)**

Treine um solo de guitarra sem ficar procurando o mesmo ponto no vídeo do YouTube.

1. Cole o link de um vídeo e dê play no player incorporado.
2. Marque **A** no início e **B** no fim da frase. Os campos em segundos permitem ajustar os pontos.
3. Escolha a velocidade entre as opções que o YouTube liberar para o vídeo.
4. Em **Loop**, a frase volta direto. Em **Modo treino**, ela toca, pausa pelo tempo selecionado para você repetir na guitarra e então volta para A.
5. Dê nome ao trecho e salve. As marcações e anotações ficam neste navegador, separadas por vídeo.

Atalhos quando o foco está fora de inputs, controles e do iframe: **Espaço** tocar/pausar; **A/B** marcar; **←** recuar dois segundos; **1/2/3** para 0,5× / 0,75× / 1×, se disponíveis.

## Desenvolvimento

Node.js 22.18+ ou 24 recomendado.

```sh
npm ci
npm test
npm run dev
npm run build
```

- `src/domain.ts`: formatos, validação do trecho e regras de repetição.
- `src/player.ts`: adaptação da API oficial do player do YouTube.
- `src/rewind.ts`: tentativa de usar o buffer existente e retorno pela rede se necessário.
- `src/library.ts`: persistência dos trechos e notas no navegador.
- `src/view.ts` e `src/style.css`: apresentação.
- `src/app.ts`: liga as ações da interface às regras, ao player e à biblioteca.
- `test/`: testes automatizados da lógica.
- `docs/`: saída estática publicada pelo GitHub Pages. Para atualizar: rode os testes, gere o build e copie o conteúdo de `dist/` para `docs/`, mantendo `docs/.nojekyll`.

## Limites e privacidade

Não há login, backend do app ou download de vídeo. Só carregamos o player oficial do YouTube quando você abre um link; a reprodução faz conexões com o YouTube. Vídeos privados, bloqueados para incorporação, transmissões ao vivo em andamento ou restrições do navegador podem impedir o uso. A primeira ida ao ponto A pode carregar dados. Ao repetir, o app tenta voltar a A sem solicitar novos dados de imediato; se o player não voltar, permite uma nova busca. O buffer pertence ao YouTube e pode ser descartado pelo player. O app não guarda cópias do vídeo, e o loop não é quadro a quadro. Se o navegador bloquear o reinício automático, toque no Play nativo e inicie o treino outra vez.

As anotações não são enviadas a um servidor e não sincronizam entre aparelhos. Se limpar os dados do site, elas serão removidas.

[Referência oficial da API do player](https://developers.google.com/youtube/iframe_api_reference).
