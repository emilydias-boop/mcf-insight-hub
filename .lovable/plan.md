# Objetivo

Obter a saída bruta, linha a linha, de:

```sql
select * from public.relatorio_diario_bu('2027-01-01') order by bu, metrica;
```

## Por que não rodou agora

- Conexão de leitura: `ERROR 42501: permission denied for function relatorio_diario_bu`. O usuário dessa conexão é `supabase_read_only_user`.
- A função existe em `public`, é `security_definer`, dono `postgres`, e tem `execute` concedido a `authenticated` e `service_role` — mas não ao usuário de leitura.
- A conexão administrativa (`run_sql`) foi bloqueada pelo modo atual antes de executar, mesmo sendo apenas um SELECT.

## O que fazer

1. Trocar para o modo de construção (sem publicar).
2. Executar exatamente o SELECT acima pela conexão administrativa — somente leitura, sem INSERT/UPDATE/DELETE/DDL.
3. Colar a saída bruta linha a linha, com as colunas `bu`, `metrica`, `valor`, `status`, `agregacao`.

## Garantias

- Nenhuma alteração em dados, permissões, funções ou front.
- Nenhum deploy, nenhuma publicação.
- Se o SELECT der erro, o erro bruto é colado e a execução para.
