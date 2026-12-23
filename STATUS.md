# Estado do projeto

Atualizado em 2026-12-23.

## Feito

- A extensão detecta a navegação de vídeos do YouTube e pesquisa automaticamente a letra pelo título no LRCLIB.
- Exibe a letra no painel lateral do modo normal e abaixo do player no modo teatro.
- Inclui controle para ocultar/exibir o texto, persistido no armazenamento local, e seletor para escolher entre resultados encontrados.
- O popup continua disponível para busca manual e tradução.
- README e páginas do site atualizados para explicar o comportamento automático e o envio do título ao LRCLIB.
- A busca inicia ao abrir/trocar de vídeo, sem depender de clique. O clique no ícone não inicia uma busca: dentro de um vídeo do YouTube, fixa/reexibe o painel; fora dele, abre o YouTube em uma nova aba. Busca manual e tradução ficam na página de opções.

## Validação e pendências

- `node --check content.js`, `node --check popup.js` e validação JSON de `manifest.json` passaram.
- A suíte de testes não foi executada nesta alteração.
- Falta validar visualmente no Chrome/Chromium os layouts normal e teatro, navegação entre vídeos, resultados ausentes e mudança de versão. A busca depende da cobertura e disponibilidade do LRCLIB.
