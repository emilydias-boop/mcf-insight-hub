# Separação de Renovações no Pós-Venda — aplicação

## Objetivo
Aplicar no banco a separação já preparada e testada: renovação (A006, ou nome com "renova" sem outro código) deixa de entrar em "Novos licenciados" e passa a ter etapa, fila e contagem próprias. A aprovação deste plano é o seu ok para aplicar, na ordem abaixo.

## Respostas já incorporadas
- **50 renovações que estão com a Karen pelo rodízio:** vão para a etapa "Renovação" e a Karen continua como dona (antes eu deixaria sem dono). Com isso, nenhum cartão da correção fica sem dono.
- **Cartão em Reunião de Viabilidade 1, 2 ou Concluída:** fica onde está; só registra a renovação e a etiqueta.
- **Guilherme C. × Mauro D.:** não unir; o cartão do Guilherme só vai para Renovação, com a Rebeca.

## Ainda em aberto (uso o padrão se você não responder)
- Amanda (cartão criado à mão em 17/12): deixar fora da correção.

## Passos, nesta ordem
1. **Ajustar o roteiro da correção** para manter a Karen como dona dos 50 cartões e repetir o teste completo em transação desfeita (correção + desfazer, com 0 diferenças). Se o teste não fechar igual, paro e aviso antes de aplicar qualquer coisa.
2. **Atualizar a lista de cartões afetados** (nome abreviado, CPF mascarado) com a nova coluna de dono e reenviar.
3. **Aplicar a etapa "Renovação" e a nova regra de entrada.** A partir daqui vale também no app publicado: compra de renovação nova cai em "Renovação", com o gerente atual do cliente, fora do rodízio.
4. **Conferir a regra aplicada** com os 6 cenários (A001 nova, A009 sem histórico, A009 + A006, A006 com cartão, A006 sem cartão, A005 com compra anterior), sempre em transação desfeita.
5. **Fazer a cópia de segurança** dos cartões, contatos, etiquetas, etapa, dono, linha do tempo, atividades, reuniões e histórico de gerente afetados.
6. **Executar a correção:** 50 movidos para Renovação mantendo a Karen, 3 movidos com o gerente atual, 6 duplicados unidos, 21 só com etiqueta corrigida.
7. **Conferir depois:** contagem por etapa e por dono, rodízio de novos licenciados inalterado, e enviar o resultado.
8. **Painel do CEO (aba Pós-Venda), só no preview:** "Novos licenciados" e "Renovações" separados (entradas, fila e prazo; 120 h úteis só para novos) e grupo "Renovação" no comparativo de vendas. Sem publicar.

## Regra daqui para frente (inalterada)
Renovação nova sem gerente atual identificável fica na fila de Renovação sem dono, nunca por rodízio. A decisão sobre a Karen vale só para os 50 cartões desta correção.

## O que não muda
Edge functions dos webhooks (Hubla, Kiwify, MCFPay, pos-venda-anamnese, crm-externo-encaminhamento, harvey-gerente-sync, harvey-credito-sync), Jornada pública, consulta por CPF e /reclamacao. As 106 etiquetas "Renovação de Parceria" sem A006 ficam como estão.

## Efeito no app publicado
O painel publicado deixa de contar renovações em "Novos licenciados" assim que o passo 3 for aplicado; o número separado de Renovações só aparece no preview até você publicar.

## Como desfazer
- Correção dos dados: a função de desfazer restaura o lote da cópia de segurança (testada com 0 diferenças). Limite: sobrescreve edições feitas nesses cartões depois da correção.
- Regra de entrada: roteiro que devolve a função anterior.

## Detalhes técnicos
- Roteiros em `.lovable/renovacao-pos-venda/`: `01_etapa_e_regra_de_entrada.sql`, `02_backup_correcao_rollback.sql`, `99_voltar_regra_anterior.sql`.
- Passo 1: em `02`, o cálculo de `novo_dono` passa a preservar `owner_profile_id` quando o dono veio só do rodízio e não há gerente atual (hoje devolve nulo).
- Passos 3 e 5: migrações aditivas (etapa, `pos_venda_gerente_atual`, tabela `backup_renovacao_pos_venda_20261231` com RLS e grants, função de desfazer); a única função existente alterada é `pos_venda_registrar_cliente`, como autorizado, mais a exceção de saída de Novos para Renovação e a regra da etiqueta sem A009 sozinho.
- Passo 6: executado por lote, com o identificador do lote gravado no backup.

## Fora deste plano
A medição de envios do Pós-venda que viraram Reunião 1 (pedido do Grimaldo) continua aguardando aprovação e não é criada aqui.
