# Estado do projeto

Atualizado em 2026-12-23.

## Feito

- A extensão detecta a navegação de vídeos do YouTube e pesquisa automaticamente a letra pelo título no LRCLIB.
- Exibe a letra no painel lateral do modo normal e abaixo do player no modo teatro.
- Inclui controle para ocultar/exibir o texto, persistido no armazenamento local, e seletor para escolher entre resultados encontrados.
- A página de opções continua disponível para busca manual e tradução.
- README e páginas do site atualizados para explicar o comportamento automático e o envio do título ao LRCLIB.
- A busca inicia ao abrir/trocar de vídeo, sem depender de clique. O clique no ícone não inicia uma busca: dentro de um vídeo do YouTube, fixa/reexibe o painel; fora dele, abre o YouTube em uma nova aba. Busca manual e tradução ficam na página de opções.
- A busca usa `track_name` e `artist_name` em campos separados. Trata o nome do canal como pista, tenta extrair artista e música dos formatos comuns do título e procura pelo título sozinho quando a dupla não corresponde. O painel permite editar os dois campos e escolher correspondências por artista/título.
- No modo normal, o painel é inserido no topo da coluna lateral; no modo teatro, abaixo do player. Adicionada escolha do idioma de tradução no próprio painel e mais idiomas no menu da página de opções.
- O LRCLIB não oferece filtro/campo de idioma nos resultados atuais; o painel oferece seletores de idioma de origem e destino para traduzir a letra. Ambos também ficam configuráveis na página de opções.

## Validação e pendências

- `node --check content.js`, `node --check popup.js` e validação JSON de `manifest.json` passaram.
- A suíte de testes não foi executada nesta alteração.
- Falta validar visualmente no Chrome/Chromium os layouts normal e teatro, navegação entre vídeos, resultados ausentes e mudança de versão. A busca depende da cobertura e disponibilidade do LRCLIB.
