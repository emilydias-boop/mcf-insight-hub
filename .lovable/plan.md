# Relatório diário por BU — 27/12/2026

## Situação: a consulta não rodou no modo leitura

A saída bruta não pôde ser colida agora. Os motivos foram confirmados um a um:

- `public.relatorio_diario_bu(p_data date)` é `STABLE SECURITY DEFINER` e tem EXECUTE apenas para `postgres`, `authenticated` e `service_role`. A conexão de leitura deste ambiente usa o papel `supabase_read_only_user`, que recebe `permission denied for function relatorio_diario_bu`.
- Refazer o corpo da função como um SELECT simples também não funciona: quatro das funções internas que ela chama negam EXECUTE ao mesmo papel — `get_daily_view_incorporador`, `get_hubla_transactions_by_bu`, `get_agenda_fatos_consorcio` e `consorcio_vendas_realizadas`.
- `psql` direto no sandbox não está disponível (sem `PGHOST`).
- O único caminho com privilégio para executar a função (`run_sql`) é bloqueado enquanto o modo plano está ativo.

A função foi lida e conferida: ela só faz SELECT, não grava nada em nenhuma tabela.

## Como entregar a saída bruta

**Opção A — recomendada, não altera nada no banco.**
Sair do modo plano (aprovar este plano ou mudar para build). Eu executo
`select * from public.relatorio_diario_bu('2026-12-27') order by bu, metrica`
pelo caminho privilegiado e colo a saída linha a linha, sem tocar em nenhuma tabela.

**Opção B — deixa a leitura disponível para sempre.**
Conceder EXECUTE ao `supabase_read_only_user` em `relatorio_diario_bu` e nas quatro
funções internas. Isso é uma mudança de permissão no banco e só é feita com a sua
autorização explícita.

## O que a consulta devolve

Colunas: `bu`, `metrica`, `valor`, `status`, `agregacao`.
São 15 linhas: 8 de `incorporador` (r01_agendada, r01_realizada, contrato_pago,
r02_agendada, r02_realizada, venda_realizada, faturamento_liquido, ticket_medio) e
7 de `consorcio` (reuniao_agendada, reuniao_realizada, venda_realizada,
producao_gerada, cotas_contratadas, consorcios_efetivados, ticket_medio).
