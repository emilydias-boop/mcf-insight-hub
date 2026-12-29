# Saída bruta de `relatorio_diario_bu('2026-12-28')`

## O que se quer

Colar na resposta, linha a linha, a saída bruta de:

```sql
select * from public.relatorio_diario_bu('2026-12-28') order by bu, metrica;
```

Sem resumir, sem trocar por tabela, sem alterar nada no banco ou no app.

## Por que não saiu agora (verificado nesta rodada)

- A via de leitura (`supabase--read_query`) devolveu `42501: permission denied for function relatorio_diario_bu`.
- A função é `STABLE SECURITY DEFINER`, dona `postgres`, e tem `EXECUTE` somente para `postgres`, `authenticated` e `service_role`. O papel usado pela via de leitura não está nessa lista.
- Não há acesso direto ao banco neste ambiente (`psql` sem `PGHOST`).
- A via privilegiada (`supabase--run_sql`) está bloqueada enquanto o modo leitura estiver ativo, mesmo para uma consulta que só lê.

Ou seja: o dado existe e a função só faz `SELECT`, mas nenhuma das duas portas disponíveis neste modo consegue executá-la.

## Como entregar

### Opção A — recomendada

Sair do modo leitura (aprovar este plano ou mudar para o modo de construção). Então executo exatamente esta consulta pela via privilegiada e colo a saída bruta, linha a linha, na resposta:

```sql
select * from public.relatorio_diario_bu('2026-12-28') order by bu, metrica;
```

Nada é inserido, alterado ou removido: a função é `STABLE` e apenas lê.

### Opção B — liberar a via de leitura

Conceder `EXECUTE` ao papel de leitura na função `relatorio_diario_bu` e nas funções internas que ela chama (a lista exata sai da leitura do corpo da função). Depois disso a consulta roda direto pela via de leitura, sem precisar da via privilegiada.

Isto é uma alteração de permissões no banco, então também exige sair do modo leitura para ser aplicada.

## Detalhes técnicos

- Função: `public.relatorio_diario_bu(date)` — `prosecdef = true`, `provolatile = 's'`, dona `postgres`.
- `proacl` atual: `{postgres=X/postgres, authenticated=X/postgres, service_role=X/postgres}`.
- Erro observado na via de leitura: `ERROR: 42501: permission denied for function relatorio_diario_bu`.
- A dependência entre a função e suas internas não aparece em `pg_depend`, então a lista das internas seria obtida lendo `pg_get_functiondef`.
- Nenhuma tabela, linha, política ou arquivo do projeto é tocada em nenhuma das duas opções.
