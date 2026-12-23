# Letras Livres para YouTube

[English](docs/README-en.md) · [Español](docs/README-es.md) · [Русский](docs/README-ru.md) · Português

Extensão gratuita e de código aberto para **Chrome, Chromium, Brave e Edge**: analisa título e canal como pistas independentes, tenta extrair artista e música do título e busca a letra com campos separados. Quando encontra, mostra a letra na coluna ao lado do vídeo no modo normal e abaixo do player no modo teatro. Você pode corrigir artista/título, escolher outra versão e definir os idiomas de origem e destino da tradução. **Ocultar letra / Exibir letra** recolhe o conteúdo sem fechar o painel.

## Instalar

1. Baixe o projeto pelo GitHub em **Code → Download ZIP** e extraia a pasta.
2. Abra `chrome://extensions` (no Edge, `edge://extensions`; no Brave, `brave://extensions`).
3. Ative **Modo do desenvolvedor** e clique em **Carregar sem compactação**.
4. Selecione a pasta extraída que contém `manifest.json` e fixe o ícone na barra.
5. Abra uma música no YouTube com a extensão ativa. A letra aparece automaticamente quando há correspondência no LRCLIB. Confira título e artista, pois pode haver versões diferentes.
6. A busca começa automaticamente ao abrir ou trocar de vídeo, sem clique. No vídeo, clicar no ícone apenas fixa/reexibe o painel se você o ocultou. Fora de um vídeo, o ícone abre o YouTube em uma nova aba.
7. Para busca manual e tradução, clique em **Configurações** no painel da letra. A página abre em uma aba própria. Também pode ser aberta em `chrome://extensions` → Letras Livres → **Opções da extensão**.

Pode pesquisar qualquer título manualmente ou colar texto no campo. Confira artista e álbum antes de selecionar. Mantenha o painel aberto até terminar: fechá-lo pode interromper a busca ou tradução.

## Fontes, tradução e privacidade

A busca consulta [LRCLIB](https://lrclib.net/); não existem garantias de cobertura ou correspondência. Você pode colar uma letra que tenha direito de usar. **Nem todo vídeo tem letra disponível e não há garantia de tradução para todo conteúdo.** Não contorna bloqueios ou limites do YouTube.

Por padrão a tradução usa [MyMemory](https://mymemory.translated.net/), serviço de terceiros com cotas e disponibilidade próprias. Também oferece [LibreTranslate](https://docs.libretranslate.com/) instalado no seu computador em `127.0.0.1:5000`, sem chave nem assinatura; exige instalar o serviço e seus modelos. A extensão é gratuita, sem servidor contratado pelo autor; a opção MyMemory tem cota gratuita e não há garantia de disponibilidade.

Ao abrir uma página de vídeo com a extensão ativa, título e nome do canal são enviados ao LRCLIB em campos separados. O LRCLIB não informa o idioma da letra; o painel permite escolher idioma de origem e destino da tradução. A letra é enviada ao tradutor quando você clica em **Traduzir**. As preferências ficam guardadas localmente no navegador. A tradução automática pode errar, alterar versos ou quebras de linha.

## Apoie

A seção **Compre um café** no painel contém Pix e Bitcoin. O apoio é voluntário.

## Desenvolvimento

Arquivos principais: `manifest.json` declara a extensão, os serviços e os ícones PNG da barra, exportados do mesmo `icon-8bit.svg` usado como favicon; `popup.html` e `style.css` definem a interface; `popup.js` implementa pesquisa e tradução. Sem dependências de compilação. Execute `node --test --test-isolation=none` para testes automatizados. Antes de publicar, teste em uma sessão real com letras disponíveis, resultados ausentes e cotas atingidas.

Licença MIT. Este projeto não é afiliado ao YouTube ou Google.
