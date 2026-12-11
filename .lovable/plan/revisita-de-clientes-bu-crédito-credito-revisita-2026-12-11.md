# Revisita de Clientes — BU Crédito (`/credito/revisita`)

## O que a consulta mostrou e muda o desenho

- A data de assinatura existe: é o evento "Status alterado para: Contrato assinado — concluído" em `harvey_credito_eventos` (18 eventos, um por OS, o primeiro em 01/06/2026). Não há contrato assinado registrado antes disso.
- Hoje só 3 OSs (2 clientes) caem na janela de 6 a 12 meses. A lista cresce sozinha: mais 1 em janeiro, 4 em fevereiro, 1 em abril, 2 em maio e 7 em junho/2027.
- O HARVEY não guarda banco, parceiro nem analista: só um responsável por OS e o histórico de transferências. Esses três dados precisam de um complemento por OS.
- `profiles.squad` não serve para saber quem é da BU: Marceline e Thayná não têm BU marcada, Stephany está em Incorporador e Nathaly não tem usuário no MCF Gestão. A equipe e as duplas precisam de cadastro próprio.

## Telas

Novo subitem "Revisita de Clientes" no grupo "BU - Crédito Imobiliário", depois de "Crédito 360", com a mesma guarda de acesso do Crédito 360 e a identidade visual do Cliente 360.

1. **Elegíveis** (só gestão): OSs com contrato assinado na janela. Filtro de meses (padrão 6–12, ajustável, e opção "mais de 12"), tipo, banco e responsável. Colunas: cliente, CPF, nº OS, tipo, banco, valor, data de assinatura, closer e analista originais, parceiro, selo da Visão 360 (quando existir) e situação ("disponível" ou "já em revisita"). Caixas de seleção e botão "Enviar para revisita".
2. **Prévia do envio**: antes de gravar, mostra para cada OS o par de destino e o motivo (herança, herança parcial, redistribuição). A coordenação pode trocar o destino, e nesse caso o motivo fica "definido pela coordenação".
3. **Revisitas**: lista por status (A contatar, Em contato, Com interesse, Nova OS aberta, Sem interesse, Sem retorno), com próximo contato, atrasados em destaque, tipo de oportunidade e par responsável. Closer e analista veem só as suas; gestão vê todas e filtra por dupla.
4. **Detalhe da revisita** (painel lateral): dados da OS original, par original e motivo da atribuição, parceiro, mudar status, tipo de oportunidade, agendar próximo contato, registrar interação, histórico com data e autor, nova OS vinculada e atalho para a Visão 360.
5. **Indicadores** (só gestão): revisitas abertas, taxa de contato (saíram de "A contatar" sobre enviadas), novas OSs geradas e valor gerado, no total e por dupla.
6. **Equipe e duplas** (só gestão): quem é closer e analista da BU, as duplas atuais, o nome de cada pessoa como aparece no HARVEY e se está ativa. Também o complemento da OS (banco, parceiro, analista original).

## Regra de distribuição

```text
par original = complemento da OS (closer + analista)
               senão: responsável da OS na assinatura (HARVEY)

closer e analista ativos na equipe  -> mesmo par            (herança)
só um ativo                         -> ele + par atual dele (herança parcial)
nenhum ativo                        -> dupla ativa com menos revisitas
                                       abertas; empate pela ordem
                                       cadastrada           (redistribuição)
```

- "Ativo" = marcado como ativo no cadastro da equipe e com acesso ativo no sistema. Stephany entra como inativa.
- Duplas iniciais: Marceline + Raquel e Thayná + Nathaly.
- O envio em lote recalcula a carga a cada OS, para o rodízio ficar equilibrado dentro do próprio lote.
- Uma OS com revisita aberta não pode ser enviada de novo; depois de encerrada (Nova OS aberta, Sem interesse, Sem retorno), pode.
- O par original e o motivo ficam gravados e não mudam, mesmo que a revisita seja repassada.

## Times interno e externo

- Interno: cadastro de equipe e duplas, com vínculo ao usuário.
- Externo: cadastro simples de parceiros (nome e contato), ligado à OS pelo complemento. Na primeira versão o parceiro não tem acesso: aparece como contexto na lista, no detalhe e como filtro. O cadastro já prevê um usuário opcional, para liberar a visão "minhas revisitas" do parceiro numa etapa futura sem refazer nada.

## Vínculo com a nova OS

Quando uma OS nova chega do HARVEY com o mesmo CPF (11 dígitos) de uma revisita aberta e data de criação posterior ao envio, a revisita passa a "Nova OS aberta", guarda o nº e o valor da OS e registra a interação automática. Se o cliente não tiver CPF, o vínculo é manual no detalhe. OSs que já existem hoje não são vinculadas retroativamente.

## Detalhes técnicos

Tabelas novas (migração só aditiva; nenhuma tabela ou função existente alterada):

- `credito_revisita_equipe`: usuário, papel (closer/analista), nomes no HARVEY, ativo.
- `credito_revisita_duplas`: closer, analista, ordem, ativa.
- `credito_revisita_parceiros`: nome, contato, usuário opcional.
- `credito_revisita_os_complemento`: uma linha por OS, com banco, parceiro, closer e analista originais e data de assinatura corrigida (opcional).
- `credito_revisitas`: OS de origem, CPF, cliente, status, tipo de oportunidade, closer/analista/dupla responsáveis, par original, motivo da atribuição, próximo contato, nova OS, valor gerado, quem enviou e quando, encerramento. Índice único parcial por OS enquanto aberta.
- `credito_revisita_interacoes`: histórico imutável (texto, mudança de status, autor, data).

Funções em schema privado novo (`cr_private`) com wrappers públicos, no padrão das sprints de crédito: listar elegíveis, prévia do envio, enviar em lote (transação com trava, para o rodízio não duplicar), listar revisitas, detalhe, mudar status, registrar interação, agendar contato, vincular OS, indicadores e cadastro da equipe.

Data de assinatura: primeiro evento "Contrato assinado" da OS; se a OS estiver como contrato assinado sem evento, usa a última atualização do HARVEY; a data corrigida do complemento prevalece.

Selo: leitura do retrato diário `credito_selo_snapshot` (o cálculo ao vivo leva cerca de 40 s).

Vínculo automático: gatilho só de inserção em `harvey_credito_os`, que engole qualquer erro, para a ingestão do HARVEY nunca falhar por causa da revisita.

Acesso (RLS ligado em todas; escrita só pelas funções):

- Gestão (admin, manager, coordenador): lê tudo, envia, repassa e edita equipe, duplas e complemento.
- Closer/analista: lê e atualiza só as revisitas em que é closer ou analista; não envia nem redistribui.
- Demais usuários: nada.

Front: `src/pages/credito/RevisitaClientes.tsx`, componentes em `src/components/credito-revisita/`, hooks `useCreditoRevisita.ts`, regras puras em `src/lib/creditoRevisita.ts` (janela, distribuição, rótulos), rota em `App.tsx` e item em `AppSidebar.tsx`.

Testes: banco em PGlite (janela de 6–12 meses na virada de ano, trava de envio duplicado, herança/herança parcial/redistribuição equilibrada em lote, vínculo por CPF, acesso por papel) e funções puras; typecheck e build. Sem publicar.

Sem mensagens a cliente, webhooks ou envio ao HARVEY.

## Perguntas em aberto (com o que farei se não houver resposta)

1. **Contratos anteriores ao HARVEY**: importar uma planilha histórica de contratos assinados para a lista não começar com 3 OSs? Padrão: não importar; só OSs do HARVEY.
2. **Banco, parceiro e analista**: preencher manualmente na tela ou importar a planilha mensal? Padrão: preenchimento manual, com importação de planilha como etapa seguinte.
3. **Nathaly** não tem usuário no MCF Gestão. Padrão: fica na dupla só pelo nome; a Thayná enxerga e opera as revisitas da dupla até a Nathaly ter acesso.
4. **Thayná** tem perfil só de leitura e **Marceline** é manager (vê todas). Padrão: mantenho os perfis como estão; o acesso às próprias revisitas vem do cadastro da equipe, e Marceline vê todas.
5. **"Mais de 12 meses"**: só consulta ou também pode ser enviado? Padrão: pode ser enviado.
6. **Um cliente com mais de uma OS assinada** (já existe um caso com 3): uma revisita por OS ou uma por cliente? Padrão: uma por cliente, listando todas as OSs dele.
7. **Reenvio**: depois de "Sem interesse" ou "Sem retorno", a OS volta para a lista de elegíveis? Padrão: volta, com o selo "já revisitada em dd/mm".
