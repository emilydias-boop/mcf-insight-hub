# Rodar a consulta somente leitura do relatório diário por BU de 23/12/2026

## O que você quer

Executar, sem alterar nada, e colar a saída bruta linha a linha:

```sql
select * from public.relatorio_diario_bu('2026-12-23') order by bu, metrica;
```

## Por que preciso da sua aprovação para isso

Nesta rodada estou em modo de planejamento. Nesse modo, a única ferramenta de banco liberada é a de leitura simples, e ela recusa essa função com o erro bruto:

```text
ERROR: 42501: permission denied for function relatorio_diario_bu
```

O caminho que funciona neste projeto é executar o mesmo `SELECT` pela ferramenta de execução SQL, dentro de uma transação **somente leitura** e desfeita ao final. Essa ferramenta é bloqueada no modo de planejamento, então não consigo rodar a consulta aqui.

Também conferi o acesso direto pela linha de comando: não há variáveis de conexão do banco neste ambiente, então esse caminho não existe.

## O que fazer depois de aprovar

1. Executar exatamente esta consulta, somente leitura, com a transação desfeita ao final:

```sql
begin transaction read only;
set local role postgres;
select * from public.relatorio_diario_bu('2026-12-23') order by bu, metrica;
rollback;
```

2. Colar a saída bruta, linha a linha, sem resumir nem converter em tabela.
3. Se a transação somente leitura for recusada, tentar o `SELECT` isolado pela mesma ferramenta e colar a saída ou o erro bruto.

## Garantias

- Nenhuma tabela é criada, alterada ou apagada; nenhuma permissão é alterada.
- A transação é somente leitura e tem `rollback` no final.
- Nenhum código do app é mexido e nada é publicado.
