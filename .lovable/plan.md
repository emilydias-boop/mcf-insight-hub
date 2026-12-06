# Plano — War Room MCF no Cliente 360 e Sala de Crise

Regras mantidas: nada muda no funcionamento atual; Jornada pública, consulta por CPF, webhooks e distribuição automática intocados; só migrações aditivas; testes em transação desfeita (ROLLBACK).

## Parte A — War Room MCF

### Dados reais (consultados agora)
- Fonte: `hubla_transactions`, com `source = 'mcfpay'`. Nome exato do produto: "War Room MCF". Não há `product_code`.
- 43 vendas, 33 clientes distintos por e-mail, de 06/11/2026 a 02/12/2026.
- Todas as vendas estão `completed`. Reembolsadas ou canceladas: 0.
- 29 dos 33 compradores já têm contato no CRM (pelo e-mail ou pelos 9 últimos dígitos do telefone). 4 não têm contato.
- O primeiro passo da implementação confere o casamento por CPF e quantos desses 29 a busca do Cliente 360 já encontra.

### Proposta
1. Visão 360 / Ecossistema: o War Room aparece em "Produtos depois da entrada" (ou como compra avulsa) com data, valor e status. A identificação é feita por nome normalizado ("war room mcf") e o rótulo exibido é "War Room MCF".
2. Busca do Cliente 360 - Consulta: incluir compradores de `hubla_transactions` sem cartão no Pós-Venda. Se houver contato no CRM, abre a Visão 360. Se não houver (os 4 casos), mostra o resultado "Comprador sem contato no CRM" com nome, e-mail, data e produto, sem criar contato automaticamente.
3. Selo e índice: não mudam. O War Room fica só na exibição e não conta como compra de entrada, A003 nem investimento. Impacto esperado: nenhuma mudança de selo. Isso será confirmado comparando o snapshot antes e depois.

## Parte B — Sala de Crise

### Entrada
- Menu "Sala de crise" na barra lateral de todas as BUs, para todo usuário ativo. A página tem "Registrar reclamação", "Minhas reclamações" e, para moderador e admin, a "Fila".
- Botão "Registrar reclamação" na Visão 360, com o cliente já preenchido.
- Página pública nova `/reclamacao`, separada da Jornada e da consulta por CPF. O cliente informa CPF (com dígito verificador validado), nome, telefone e/ou e-mail, BU/produto, tipo, descrição e até 3 anexos. Ao enviar, recebe o protocolo `SC-AAAA-000123`.
- Proteção contra abuso: campo honeypot, tempo mínimo de preenchimento, limite de 3 envios por CPF por 24h e 10 por IP por hora (IP com hash), e corpo limitado. O envio passa por uma função nova `sala-crise-publico`, que fala com o banco pela service role.
- Campos: cliente (contact_id opcional, mais CPF, nome e contato informados), BU, produto, tipo (catálogo), gravidade (baixa/média/alta/crítica), descrição, anexos, canal de origem (link público, interno, WhatsApp, telefone, e-mail, reunião, outro) e autor interno.
- Vínculo: o CPF é casado pelas mesmas regras do Cliente 360. Sem casamento, ou com vários candidatos, o caso fica "sem vínculo" para o moderador vincular.

### Fila do moderador
- Casos novos com contador regressivo do SLA de delegação. Cores: verde, amarelo a partir de 75% do prazo, vermelho quando vencido.
- Delegar para um responsável (usuário ativo de qualquer BU) e uma BU. Também é possível redelegar com motivo.
- Mesclar duplicados: o caso secundário vira "mesclado" e aponta para o principal, sem apagar nada.
- Vincular cliente.
- Filtros por status, BU, gravidade, SLA e "sem vínculo".

### Tratativa
- Status: novo → delegado → em_tratativa → aguardando_cliente → resolvido → encerrado; reaberto volta para em_tratativa. Também existe mesclado.
- Interações: nota, contato feito, ação tomada, com anexos. São só de inclusão; não há edição nem exclusão.
- Histórico imutável em `sala_crise_eventos`, gravado por gatilho a cada mudança (quem, quando, de/para).
- Prazo de solução com cor de SLA. O SLA de solução pausa em "aguardando_cliente": tempo pausado acumulado em `sla_pausado_segundos`, `prazo_solucao` recalculado ao sair do status; indicadores de % dentro do SLA descontam a pausa.

### Encerramento e indicadores
- Para resolver, são obrigatórios: causa raiz (catálogo + texto), solução aplicada, cliente satisfeito (sim/não/sem retorno, registrado pelo responsável ou moderador) e desfecho (retido/perdido/indefinido). O moderador ou o admin encerra.
- Indicadores: volume por BU, tipo e gravidade; tempo médio para delegar e para resolver; % dentro de cada SLA; reincidência (clientes com 2+ casos em 90 dias); taxa de resolução. Leitura por RPC de leitura.

### Integração com o Cliente 360
- Bloco "Sala de crise" e eventos na linha do tempo: todo leitor da Visão 360 vê protocolo, status, gravidade, BU e datas.
- Descrição, interações e anexos ficam só para moderador, responsável, BU do responsável, admin, manager e coordenador.

### Permissões
| Ação | Quem |
|---|---|
| Abrir reclamação | Qualquer usuário ativo; anônimo pelo link público |
| Ver as próprias reclamações abertas (status) | Autor |
| Ver a fila completa | Moderador, admin |
| Delegar, redelegar, mesclar, vincular cliente | Moderador, admin |
| Tratar (interações, status até "resolvido") | Responsável delegado; moderador e admin |
| Ver detalhe do caso (descrição, interações, anexos) | Moderador, admin, responsável, manager, coordenador e toda a BU do responsável (responsavel_bu = profiles.squad), só leitura |
| Encerrar e reabrir | Moderador, admin |
| Editar SLAs e catálogo de tipos | Admin |
| Atribuir o papel de moderador | Admin |
| Auditoria (eventos) | Leitura para moderador e admin; ninguém edita |

A BU do responsável vê, mas não edita; tratar continua restrito ao responsável nomeado, moderador e admin.

### Modelo de dados (aditivo)
- Enum `app_role`: novo valor `moderador_sala_crise` (atribuído em `user_roles`, verificado com `has_role`).
- `sala_crise_tipos` (nome, sla_delegacao_horas default 24, sla_solucao_horas default 72, ativo).
- `sala_crise_casos` (protocolo único, contact_id, cpf/nome/telefone/email informados, bu, produto, tipo_id, gravidade, descricao, canal, autor_id, status, moderador_id, responsavel_id, responsavel_bu, delegado_em, prazo_delegacao, prazo_solucao, resolvido_em, encerrado_em, causa_raiz, solucao, satisfeito, desfecho, mesclado_em_id, ip_hash).
- `sala_crise_interacoes` (só inclusão), `sala_crise_eventos` (gatilho, imutável) e `sala_crise_anexos`, num bucket privado `sala-crise` com caminho por caso.
- `sala_crise_envios_publicos` para o limite de envios.
- RLS em todas as tabelas. Escritas sensíveis só por RPCs protegidas (schema privado + wrapper invoker), seguindo o padrão do projeto. Prazos calculados na criação e na delegação a partir do tipo.
- Edge function `sala-crise-publico` (verify_jwt=false; validações acima; nunca devolve dados além do protocolo).

### Rotas e telas
- `/sala-crise` (registrar / minhas / fila / indicadores, conforme o papel)
- `/sala-crise/caso/:id`
- `/sala-crise/config` (admin: SLAs, tipos e moderadores)
- `/reclamacao` (página pública)
- Bloco na Visão 360, mais o item de menu em todas as BUs.

### Testes (sem gravar dados reais)
- RPCs e RLS em transação com ROLLBACK, simulando 5 perfis com `set local role authenticated` e claims:
  - admin: tudo;
  - moderador: fila, delegar, encerrar, sem SLAs;
  - responsável de outra BU: só o caso dele;
  - usuário comum: abre e vê só status;
  - anônimo: sem acesso às tabelas.
- Função pública testada com testes Deno simulados (honeypot, CPF inválido, limite de envios), sem inserir em produção.
- Telas conferidas na prévia com dados fictícios interceptados.
- Regressão: comparação das respostas da Jornada pública e da consulta por CPF antes e depois para os mesmos CPFs, e confirmação de que nenhum arquivo dessas funções mudou.

## Parte C — Apoio à documentação

### Tokens visuais (`src/index.css`)
- Primária (verde-limão): claro `hsl(75 90% 55%)` ≈ #C0F325; escuro `hsl(75 90% 60%)` ≈ #C7F53D. A cor de destaque (accent) é igual à primária.
- Secundária: claro `hsl(60 8% 92%)` ≈ #ECECE9; escuro `hsl(60 6% 14%)` ≈ #262622.
- Fundo: claro ≈ #F8F8F5; escuro ≈ #10100E.
- Fontes: Inter (texto), Space Grotesk (títulos), Manrope (em blocos específicos).
- Raio: 0.75rem (12px).
- Logo: `src/assets/Group_1321316528.png.asset.json` (ponteiro de asset usado na barra lateral). O primeiro passo confirma se é o logo da MCF Capital ou o do MCF Gestão.

### Rotas
- Sprints 1–5:
  - `/admin/integracoes/harvey-credito` (monitor HARVEY)
  - `/clientes/360` e `/clientes/:contactId/360` (Visão 360)
  - `/cliente-360/consulta`
  - `/cliente-360/ajuda`
  - `/credito/360` (abas Clientes, Painel, Alertas)
  - `/financeiro/renovacoes`
  - `/pos-venda/importar-harvey`
  - Seletores de responsável por BU nos diálogos do CRM
  - Edge function `harvey-credito-sync`
- Esta etapa: `/sala-crise`, `/sala-crise/caso/:id`, `/sala-crise/config`, `/reclamacao` e a edge function `sala-crise-publico`.

## Decisões tomadas
1. SLA de solução pausa em "aguardando_cliente".
2. Toda a BU do responsável vê o detalhe (só leitura).
3. Compradores do War Room sem contato aparecem na busca como "Comprador sem contato no CRM", sem criar contato.

## Relatório final deve incluir
Números reais, testes por perfil, link público final (https://mcfgestao.com/reclamacao), o que não foi testado, confirmação de que nenhum selo mudou com o War Room e se o logo é da MCF Capital, com URL pública da imagem.
