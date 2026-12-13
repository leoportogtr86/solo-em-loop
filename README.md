# Solo em Loop

**Abra o app: [Solo em Loop no GitHub Pages](https://leoportogtr86.github.io/solo-em-loop/)**

Treine um solo de guitarra sem ficar procurando o mesmo ponto em um vídeo do YouTube ou do seu aparelho.

1. Escolha **YouTube** e cole o link, ou **Arquivo local** e selecione seu vídeo.
2. Marque **A** no início e **B** no fim da frase. Os campos em segundos permitem ajustar os pontos.
3. Escolha a velocidade. Em vídeos locais, as opções vão de 0,25× a 2×; no YouTube, dependem do vídeo.
4. Em **Loop**, a frase volta direto. Em **Modo treino**, ela toca, pausa pelo tempo selecionado para você repetir na guitarra e então volta para A.
5. Dê nome ao trecho e salve. As marcações e anotações ficam neste navegador, separadas por vídeo. Para reabrir um trecho local, selecione o mesmo arquivo.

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
- `src/video-player.ts`: contrato comum de reprodução.
- `src/player.ts`: adaptação da API oficial do player do YouTube.
- `src/local-player.ts`: reprodução de arquivos com o player nativo e descarte da URL temporária.
- `src/rewind.ts`: verificação da retomada de reprodução ao voltar ao ponto A.
- `src/library.ts`: persistência dos trechos e notas no navegador.
- `src/shortcuts.ts`: mapeamento dos atalhos e preservação do comportamento dos controles nativos.
- `src/view.ts` e `src/style.css`: apresentação.
- `src/app.ts`: liga as ações da interface às regras, ao player e à biblioteca.
- `test/`: testes automatizados da lógica.
- `docs/`: saída estática publicada pelo GitHub Pages. Para atualizar: rode os testes, gere o build e copie o conteúdo de `dist/` para `docs/`, mantendo `docs/.nojekyll`.

## Limites e privacidade

Não há login, backend do app ou download de vídeo do YouTube. Só carregamos o player oficial do YouTube quando você abre um link; a reprodução faz conexões com o YouTube. Vídeos privados, bloqueados para incorporação, transmissões ao vivo em andamento ou restrições do navegador podem impedir o uso. Ao voltar ao ponto A, o app permite que o player do YouTube busque os dados que faltarem. Isso não recarrega a página nem troca o player, mas pode provocar uma breve pausa. O app não guarda cópias do vídeo, e o loop não é quadro a quadro. Se o navegador bloquear o reinício automático, toque no Play nativo e inicie o treino outra vez.

Arquivos locais abrem diretamente no navegador, sem upload e sem conversão. MP4 (H.264 + AAC) é a opção mais compatível; WebM, MOV, M4V, OGV e MKV, entre outros, dependem dos codecs do arquivo e do navegador. O app não guarda o vídeo: só usa nome, tamanho e data de modificação para reencontrar as marcações quando você o seleciona novamente. Se renomear ou editar o arquivo, o navegador poderá tratá-lo como outro vídeo.

As anotações não são enviadas a um servidor e não sincronizam entre aparelhos. Se limpar os dados do site, elas serão removidas.

[Referência oficial da API do player](https://developers.google.com/youtube/iframe_api_reference).
