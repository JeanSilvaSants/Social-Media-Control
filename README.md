# Social Media Control

App para organizar os posts de inglês do [@callmejeansilva](https://www.instagram.com/callmejeansilva/) no Instagram e no TikTok.

**Real English. Real Conversations.**

## O que o app faz

- **Números:** seguidores, visualizações, metas e os posts que mais funcionaram.
- **Posts:** biblioteca de vídeos e carrosséis, com capa e texto para copiar.
- **Calendário:** datas sugeridas, marcadas e publicadas.

O app só organiza. Ele não publica nada nas redes.

## Importante: ele não funciona sozinho fora do Claude

O app foi feito como uma página do Claude, e os dados e arquivos ficam guardados lá, não neste repositório.

Se você baixar o projeto e abrir `app/index.html` no navegador, o visual aparece e o botão **Ver com exemplo** mostra números inventados na aba Números. Já os seus posts, o calendário e o botão de salvar não funcionam.

Para funcionar em outro lugar, seria preciso trocar estas partes do Claude por outros serviços:

| No código | Para que serve |
| --- | --- |
| `window.claude.use('db')` | guardar números, posts e datas |
| `window.claude.use('assets')` e `/_blob/` | guardar e mostrar vídeos e imagens |
| `window.claude.use('downloads')` | baixar os arquivos |

## O que tem aqui

- `app/index.html`: o app inteiro (página, visual e código).
- `app/img/`: os pôsteres do topo da página.
- `vercel.json`: diz ao Vercel para publicar só a pasta `app`.
- `textos/`: os textos prontos para Instagram e TikTok.

## Como o site é publicado

O Vercel coloca no ar o que está no ramo `main`. Os outros ramos geram só uma versão de teste (Preview).

## O que fica de fora

Este repositório é público. Por isso, não coloque aqui métricas, dados pessoais, senhas ou chaves. Os vídeos também ficam de fora, porque são pesados.

## Como os dados são organizados

| Coleção | O que guarda |
| --- | --- |
| `meses` | seguidores, visualizações e visitas ao perfil, por dia e por rede |
| `pecas` | cada vídeo ou carrossel: título, situação, capa, arquivos, textos e anotações |
| `posts` | cada peça em uma rede: data, estado (sugerida, marcada ou publicada) e resultados |
| `config` | metas e situação da leitura automática dos números |
