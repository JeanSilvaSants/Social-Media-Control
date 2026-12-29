# Social Media Control

App para organizar os posts de inglês do [@callmejeansilva](https://www.instagram.com/callmejeansilva/) no Instagram e no TikTok.

**Real English. Real Conversations.**

## O que o app faz

- **Números:** seguidores, visualizações, metas e os posts que mais funcionaram.
- **Posts:** biblioteca de vídeos e carrosséis, com capa e texto para copiar.
- **Calendário:** datas sugeridas, marcadas e publicadas.
- **Tendências:** o que os brasileiros digitam no Google e no YouTube sobre um tema, e as pesquisas guardadas, para copiar ou compartilhar.

O app só organiza. Ele não publica nada nas redes.

## Como funciona

O site fica no Vercel. Os posts, datas, números, vídeos e capas ficam no Supabase, e só aparecem depois do login. Existe uma conta só: o banco recusa qualquer outra.

O plano grátis do Supabase pausa o projeto depois de uma semana sem uso. Se o app não abrir, entre no painel do Supabase e reative o projeto. Os dados continuam lá.

Para trocar a senha, use o painel do Supabase, em Authentication > Users.

## O que tem aqui

- `app/index.html`: o app (página, visual e código).
- `app/nuvem.js`: o login e a ligação com o Supabase.
- `app/vendor/`: a biblioteca do Supabase para o navegador.
- `supabase/base.sql`: as tabelas e as regras de acesso do banco.
- `supabase/pesquisas.sql`: ajuste para um banco criado antes da aba Tendências.
- `app/img/`: os pôsteres do topo da página.
- `vercel.json`: diz ao Vercel para publicar só a pasta `app`.
- `textos/`: os textos prontos para Instagram e TikTok.

## Como o site é publicado

O Vercel coloca no ar o que está no ramo `main`. Os outros ramos geram só uma versão de teste (Preview).

## O que fica de fora

Este repositório é público. Por isso, não coloque aqui métricas, dados pessoais, senhas ou a chave secreta do Supabase. A chave que está em `nuvem.js` é a pública, feita para ficar no site. Os vídeos também ficam de fora, porque são pesados.

## Como os dados são organizados

Tudo fica na tabela `documentos`, separado por coleção. Os vídeos e imagens ficam no espaço privado `arquivos`.

| Coleção | O que guarda |
| --- | --- |
| `meses` | seguidores, visualizações e visitas ao perfil, por dia e por rede |
| `pecas` | cada vídeo ou carrossel: título, situação, capa, arquivos, textos e anotações |
| `posts` | cada peça em uma rede: data, estado (sugerida, marcada ou publicada) e resultados |
| `pesquisas` | cada pesquisa de tendências: título, tema, data, tipo (`busca` ou `relatorio`), texto e link |
| `config` | metas e situação da leitura automática dos números |
