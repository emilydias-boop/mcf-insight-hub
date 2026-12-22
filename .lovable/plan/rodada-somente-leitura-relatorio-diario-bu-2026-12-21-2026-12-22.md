# Rodada somente leitura: relatorio_diario_bu('2026-12-21')

## O que aconteceu agora

A consulta foi tentada pela via de leitura comum e foi recusada:

```text
ERROR:  42501: permission denied for function relatorio_diario_bu
```

Nada foi alterado, nenhum arquivo ou permissão mudou e nada foi publicado.

## O que fazer depois de aprovado

Executar exatamente esta sequência em transação somente leitura, desfeita ao final:

```sql
begin transaction read only;
set local role postgres;
select * from public.relatorio_diario_bu('2026-12-21') order by bu, metrica;
rollback;
```

E colar a saída bruta, linha a linha, com as colunas `bu`, `metrica`, `valor`, `status`, `agregacao`.

## Garantias

- Nenhum INSERT, UPDATE ou DELETE.
- Nenhum GRANT, nenhuma migração, nenhum DDL.
- Nenhum deploy, nenhuma edição de código ou arquivo.
- Nada é publicado.
- A transação é somente leitura e é desfeita com `rollback`.

## Se a execução falhar

Colar o erro bruto, sem resumir, e não tentar nenhum outro caminho.
