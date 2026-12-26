Consulta somente leitura do relatório diário

- Executar `select * from public.relatorio_diario_bu('2026-12-25') order by bu, metrica;`.
- Como a leitura direta retornou `42501`, usar uma transação `READ ONLY` com `SET LOCAL ROLE postgres`, seguida de `ROLLBACK`.
- Não alterar código, dados, migrations, funções ou publicação.
- Colar a saída bruta linha a linha; se a consulta falhar, colar o erro bruto.
