# Rodar a consulta do relatório diário por BU (30/12/2026)

## O que aconteceu nesta rodada

A consulta é só de leitura, mas não consegui executá-la neste modo. Dois motivos, ambos conferidos no banco agora:

1. A conexão usada em modo leitura é o papel `supabase_read_only_user`. Ele **não tem EXECUTE** na função `public.relatorio_diario_bu`. A permissão da função está limitada a `postgres`, `authenticated` e `service_role`. Por isso a consulta devolve `42501: permission denied for function relatorio_diario_bu`.
2. A ferramenta que tem permissão para rodar essa função foi bloqueada neste modo, porque ela também saberia escrever no banco.

Também conferi que a única outra função que chama a mesma lógica, `public.relatorio_diario_operacoes`, tem exatamente a mesma permissão — então não há um caminho de leitura alternativo já existente.

## O que fazer

Aprovar este plano me tira do modo leitura. Aí eu rodo, sem alterar uma vírgula, a consulta exatamente como você escreveu:

```sql
select * from public.relatorio_diario_bu('2026-12-30') order by bu, metrica;
```

E colo a resposta bruta, linha a linha, na ordem `bu, metrica`, sem resumir e sem trocar por tabela.

Nada mais é tocado: nenhum dado, nenhuma permissão, nenhum arquivo do app.

## Se você quiser que isso funcione sempre em modo leitura

Alternativa à parte, só se você pedir: dar EXECUTE na função ao papel `supabase_read_only_user`. Isso é uma mudança de permissão no banco, então não farei por conta própria — você disse para não editar nada.

## O que fica fora

- Nenhuma outra data é rodadas sem você pedir.
- Nenhuma tela, função, tabela ou gatilho é criado ou alterado.
