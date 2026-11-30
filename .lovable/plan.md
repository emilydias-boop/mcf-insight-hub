# Mostrar "Agendado por" nas reuniões de Viabilidade

## O que já existe
- Cada reunião de Viabilidade 1 e 2 já guarda quem a agendou: todas as 533 reuniões (404 V1, 129 V2) têm essa informação.
- Hoje nenhuma tela mostra isso: a janela que abre ao clicar na reunião mostra só data, duração e gerente.

## O que muda
- Na janela da reunião (Agenda de Reuniões — Viabilidade), abaixo da linha de data/duração/gerente, aparece:
  "Agendado por: <nome> em dd/MM/yyyy às HH:mm".
- Se não for possível identificar a pessoa, mostra "Agendado por: não identificado".
- Vale para Viabilidade 1 e 2. Nada mais da tela, nem os dados, muda.

## Detalhes técnicos
- `src/pages/pos-venda/AgendaPosVenda.tsx`: incluir `created_by` e `created_at` na consulta de `pos_venda_reunioes` e buscar o nome em `profiles` (embed por FK se existir; senão consulta em lote por ids), exibindo no diálogo (linha ~602).
- Somente leitura; sem migration, sem alteração de dados.
