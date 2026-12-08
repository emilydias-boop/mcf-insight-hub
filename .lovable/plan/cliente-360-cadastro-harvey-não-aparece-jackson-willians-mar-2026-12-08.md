# Cliente 360: cadastro HARVEY não aparece (Jackson Willians Mariano)

Investigação feita só com leitura. Nada foi alterado.

## 1. O que acontece com o Jackson

O cadastro dele existe no espelho do HARVEY e está correto:

- tabela `harvey_cliente_cadastro`, HARVEY id `9ec608c9…`, CPF 279.026.998-02, e-mail `jackson_wilhians76@hotmail.com`, telefone 11972143532;
- assinatura "Auto-aprovado - período promocional" (a liberação manual), status ativa, de 21/04/2026 a 21/04/2027: exatamente 134 dias restantes hoje;
- recebido em 06/12/2026, sem erro de sincronização.

O problema é que esse registro está **sem contato vinculado** (`contact_id` nulo). Ele ficou como pendência aberta "Mais de um contato com os mesmos dados", com dois candidatos:

| Contato | Nome | E-mail | Telefone |
|---|---|---|---|
| `07eeb5bf…` (o da tela) | Jackson Willians Mariano | jackson_wil**h**ians76@hotmail.com | 11972143532 |
| `9b8edef4…` | (só o e-mail como nome) | jackson_wil**l**ians76@hotmail.com | vazio |

Como o empate surgiu:

1. O vínculo tenta primeiro o CPF nos negócios do CRM. Os 4 negócios do Jackson não têm CPF preenchido.
2. Sem CPF no CRM, procura as compras Hubla com esse CPF e pega os contatos pelos e-mails dessas compras. O Jackson comprou com dois e-mails (um com erro de digitação, `willians`), então voltaram dois contatos.
3. Com dois candidatos e nenhum deles na Pós-Venda com CPF, a regra não escolhe e abre pendência. Ela não usa o e-mail do próprio HARVEY para desempatar, embora só um candidato tenha exatamente esse e-mail.

Por que a tela mostra "Sem cadastro no HARVEY":

- `cliente_360_extra.cadastro` vem de `hc_private.cadastro_status`, que busca em `harvey_cliente_cadastro` **somente por `contact_id`**. Sem vínculo, devolve nulo e o selo "Cadastro HARVEY: Ativa · renova em X dias" não é desenhado.
- Com cadastro nulo, o selo do perfil cai na regra provisória (OS, pré-análise, aporte, anamnese). O Jackson não tem nenhum desses vinculado (a pré-análise dele também está pendente pelo mesmo empate), então sai "Sem cadastro no HARVEY" e selo D.

Respostas diretas às hipóteses:

- **Liberação manual ignorada?** Não. O critério não olha produto (A006 ou outro); basta assinatura ativa com data final futura.
- **Diferença de e-mail/CPF?** Sim, é a causa: CPF ausente nos negócios do CRM e compra com e-mail digitado errado, gerando dois candidatos.
- **Atraso ou falha do sync?** Não.
- **Os dois contatos aparecem unificados na Visão 360?** Não: e-mails diferentes e o segundo não tem telefone.

## 2. Quantos estão na mesma situação

De 1.839 cadastros recebidos, 1.716 estão vinculados e 123 não (todos com pendência aberta). Dos 123, **103 estão ativos no HARVEY**:

| Causa | Ativos | Não ativos | Observação |
|---|---:|---:|---|
| Vários candidatos, e o e-mail do HARVEY aponta para um só contato (caso do Jackson) | 7 | 4 | desempate seguro |
| Vários candidatos, todos duplicados com o mesmo e-mail do HARVEY | 22 | 2 | a Visão 360 já une esses contatos; qualquer um serve |
| Vários candidatos, e-mail do HARVEY não bate com nenhum | 6 | 0 | precisa de escolha humana |
| Nenhum contato encontrado, mas existe um único contato com mesmo telefone (9 dígitos) e primeiro nome | 31 | 6 | sugestão forte, hoje não usada |
| Nenhum contato no CRM | 37 | 8 | não há página de Cliente 360 para eles |

Contagem de "ativo" calculada por mim com a mesma regra da função (não pude executar a função oficial com o usuário de leitura).

## 3. A repaginação visual mudou a lógica?

Não. Comparei a versão anterior ao novo visual (`18b6da967`) com a atual:

- a regra do rótulo é idêntica, linha a linha (`!cad ? null : inativo ? … : vitalicio ? … : ativo ? "Ativa · renova em N dias" : "Expirada em…"`); só trocou o componente de `Badge` para `Status`;
- os commits do novo visual (`9382856ac`, `9f8649b50`) tocaram apenas arquivos de tela, nenhuma migration nem a chamada de dados;
- as funções de banco do cadastro são de 06/12, anteriores ao novo visual (07/12).

O Jackson já estava sem selo antes da repaginação.

## 4. Correção proposta

### 4.1 Jackson (imediato)
Vincular o cadastro `9ec608c9…` ao contato `07eeb5bf…` usando a função já existente de resolução de pendências (`harvey_pendencia_vincular`, a mesma da tela Admin > Integrações > HARVEY Crédito). Antes, ensaiar em transação com ROLLBACK e conferir que:

- `cliente_360_extra` passa a devolver cadastro ativo, 134 dias;
- a pendência de pré-análise dele (mesmo empate) também é resolvida ou, se não for, resolvê-la do mesmo modo;
- nada muda em negócios, Jornada ou distribuição.

### 4.2 Desempate por e-mail do HARVEY (35 casos: 29 ativos + 6 não ativos)
Migration aditiva com duas funções novas, sem alterar as existentes:

- `harvey_pendencias_desempate_previa()`: lista, só para admin, as pendências "vários candidatos" em que os candidatos com o e-mail exato do HARVEY pertencem a um único grupo de cliente; mostra qual contato seria escolhido (o mais antigo com esse e-mail);
- `harvey_pendencias_desempate_aplicar(_ids uuid[])`: aplica só às pendências informadas, reaproveitando a função de vínculo existente e gravando `vinculo_modo = 'desempate_email'`, quem aplicou e quando.

Na tela de pendências, um botão "Resolver empates por e-mail" abre a prévia e o admin confirma. Nada automático em lote sem revisão.

### 4.3 Sugestão por telefone + primeiro nome (37 casos)
Na mesma prévia, uma segunda lista "Sem contato encontrado, mas com sugestão": mesmo telefone (9 dígitos) e primeiro nome, um único contato. Só sugere; o admin confirma um a um ou os selecionados. É a mesma regra de identificação já usada no projeto.

### 4.4 Casos restantes (6 empates sem e-mail + 45 sem contato no CRM)
Ficam na tela de pendências como hoje (escolher contato, criar contato ou ignorar). Sem mudança.

### 4.5 Evitar que volte a acontecer (decisão sua)
Sem isso, novos clientes com e-mail digitado errado na compra voltam a cair em pendência. Duas opções:

- **A (recomendada, mais conservadora):** não tocar em nada da ingestão; os novos casos aparecem na prévia do item 4.2 e o admin resolve com um clique.
- **B:** acrescentar o mesmo desempate por e-mail dentro de `hc_private.casar_contato`. Não altera nenhuma edge function nem webhook, mas muda uma função de banco usada pela ingestão do HARVEY (cadastro, OS, pré-análise, aportes). Só faço com sua aprovação explícita.

O plano segue com a opção A, salvo indicação contrária.

## 5. O que não será tocado
- Edge functions e webhooks (`harvey-credito-sync`, `harvey-gerente-sync` e demais), Jornada pública, consulta por CPF, distribuição automática.
- `cadastro_status`, `cliente_selo`, `cliente_360_extra` e a tela do Cliente 360: a leitura continua por vínculo, que passa a existir.
- Nenhum DELETE; contatos duplicados não são mesclados nem apagados.

## 6. Testes
- Ensaio do vínculo do Jackson e do desempate em transação com ROLLBACK, conferindo antes/depois de `cliente_360_extra` e a contagem de pendências.
- Teste das funções novas: e-mail em um só contato, e-mail em duplicados do mesmo grupo, e-mail em nenhum candidato (não resolve), usuário não admin (recusado).
- Typecheck e testes existentes. Sem publicar.

## Detalhes técnicos
- Origem do `cadastro`: `harvey-credito-sync` → `hc_private.processar_cadastro` → `hc_private.casar_contato(cpf, harvey_id, email)` → `harvey_cliente_cadastro.contact_id`; leitura por `hc_private.cadastro_status(v_ids)` (`WHERE contact_id = ANY(v_ids)`), avaliada por `cadastro_status_registro`.
- Ordem do vínculo: CPF em `crm_deals.cpf` → CPF em `hubla_transactions.customer_document` + e-mail da compra → `custom_fields.harvey_cliente_id` → e-mail. Desempate atual só por negócio de Pós-Venda com o mesmo CPF.
- Pendências do Jackson: `9d773028…` (cadastro) e `9a2bbce9…` (pré-análise), ambas `multiplos_candidatos`.
- Grupo de cliente no 360: `_c360_ident` (mesmo e-mail ou mesmos 9 dígitos de telefone).
