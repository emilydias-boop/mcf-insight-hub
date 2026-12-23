# Consulta somente leitura: relatório diário por BU de 22/12/2026

## O que será feito

Executar exatamente esta consulta e colar a saída bruta, linha a linha, na resposta:

```sql
select * from public.relatorio_diario_bu('2026-12-22') order by bu, metrica;
```

Nada mais será lido, alterado, criado ou publicado.

## Por que precisa de aprovação

A ferramenta de leitura comum foi tentada primeiro e foi recusada:

```
ERROR: 42501: permission denied for function relatorio_diario_bu
```

Isso foi confirmado no catálogo do banco: a função pertence a `postgres` e tem EXECUTE apenas para `postgres`, `authenticated` e `service_role`. A sessão de leitura comum deste ambiente é `supabase_read_only_user`, que não tem EXECUTE na função.

O único caminho que já funcionou nas rodadas anteriores é a conexão administrativa, executando a consulta dentro de uma transação somente leitura com `rollback` no final — ou seja, nenhuma linha é gravada, nenhum dado muda.

## Como será executado

```sql
begin transaction read only;
set local role postgres;
select * from public.relatorio_diario_bu('2026-12-22') order by bu, metrica;
rollback;
```

- Transação somente leitura: o banco recusa qualquer escrita.
- `rollback` no final: nada é confirmado.
- Nenhum `GRANT`, nenhuma migration, nenhum DDL/DML, nenhuma alteração de código, nenhuma publicação.

## Resultado esperado

A resposta trará a saída bruta da consulta, linha a linha, sem resumir, sem trocar por tabela e sem reescrever valores. Se a consulta retornar zero linhas, isso será dito como está.
