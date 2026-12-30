# Obter a saída bruta de `relatorio_diario_bu('2026-12-29')`

## O que aconteceu

A consulta foi tentada em modo leitura e foi recusada:

```text
ERROR: 42501: permission denied for function relatorio_diario_bu
```

O motivo foi confirmado no catálogo do banco:

- A via de leitura deste ambiente roda como `supabase_read_only_user`.
- `public.relatorio_diario_bu` é `STABLE SECURITY DEFINER`, dona `postgres`, e só concede
  execução a `postgres`, `authenticated` e `service_role`. O papel de leitura não está nessa lista.
- As funções internas que ela chama (`get_daily_view_incorporador`,
  `get_hubla_transactions_by_bu`, `get_agenda_fatos_consorcio`) têm a mesma restrição,
  então não dá para montar o mesmo resultado por partes.
- As tabelas que a função lê (`meeting_slots`, `meeting_slot_attendees`, `deal_activities`,
  `consortium_cards`) são legíveis pelo papel de leitura, mas protegidas por RLS,
  então uma reescrita à mão não reproduziria os números da função.

A outra via, que tem permissão para executar a função, está bloqueada enquanto o modo leitura
estiver ativo. Por isso a saída bruta não pôde ser colada nesta rodada.

## Opção A — recomendada: sair do modo leitura e rodar a mesma consulta

Trocar para o modo de construção e executar exatamente:

```sql
select * from public.relatorio_diario_bu('2026-12-29') order by bu, metrica;
```

A função só faz `SELECT` — nenhuma tabela é alterada, nenhum dado é gravado, nada é publicado.
Depois disso a saída bruta é colada linha a linha, na ordem `bu, metrica`.

## Opção B — liberar a execução para o papel de leitura

Conceder `EXECUTE` em `public.relatorio_diario_bu` (e nas três funções internas que ela chama)
ao papel `supabase_read_only_user`. Isso é uma mudança de permissão no banco, permanente,
e alarga quem pode ler esses números. Só faça isso se quiser que a consulta funcione
sempre em modo leitura.

## O que muda no app

Nada. Nenhuma tela, arquivo ou dado do aplicativo é tocado em nenhuma das duas opções.
