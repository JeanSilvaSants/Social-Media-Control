-- Aba Tendências: aceita a coleção "pesquisas". Só para banco criado antes dela.
alter table public.documentos drop constraint documentos_colecao_check;
alter table public.documentos add constraint documentos_colecao_check
  check (colecao in ('meses','posts','pecas','config','pesquisas'));
