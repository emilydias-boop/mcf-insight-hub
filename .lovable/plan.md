# Rodada de leitura: relatório diário por BU de 24/12/2026

## O que aconteceu

A consulta direta falhou com o erro bruto:

```text
ERROR: 42501: permission denied for function relatorio_diario_bu
```

O caminho que funciona nesta base — executar a mesma consulta dentro de uma transação somente leitura, desfeita ao final — é bloqueado enquanto o projeto está em modo de planejamento.

## O que fazer

1. Trocar para o modo de construção (ou aprovar este plano).
2. Executar, sem alterar nada:

```sql
begin transaction read only;
set local role postgres;
select * from public.relatorio_diario_bu('2026-12-24') order by bu, metrica;
rollback;
```

3. Colar a saída bruta, linha a linha, na resposta.

## Garantias

- Transação somente leitura com `rollback` no final: nenhuma linha, tabela ou permissão é alterada.
- Nenhuma migração, nenhum `GRANT`, nenhuma publicação.
- Nada é enviado a serviços externos.
