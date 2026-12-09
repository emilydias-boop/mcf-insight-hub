---
name: Contacts Transfer Capability
description: Toggle profiles.can_transfer_leads libera SDR/closer a usar "Trocar dono" na aba CRM > Contatos. Demais ações em massa continuam ocultas.
type: feature
---
Coluna `profiles.can_transfer_leads` (boolean, default false).

- Admin/Manager/Coordenador: ignoram a flag — sempre podem usar todas as ações em massa em /crm/contatos.
- SDR/Closer/Closer Sombra: por padrão a aba é read-only. Se `can_transfer_leads = true`, passam a ver checkboxes de seleção e somente o botão "Trocar dono" (abre `BulkTransferDialog`). Continuam sem acesso a Enviar p/ Pipeline, Mover Etapa, Mover Pipeline, Duplicar e Novo Contato.

Toggle na ficha do usuário em `UserDetailsDrawer` → card "Permissões avançadas do CRM".

Hook `useMyContactsCapabilities` expõe `canTransferLeads` e respeita roles privilegiados.

A flag independente `profiles.can_transfer_leads_bu` (boolean, default false) libera "Transferir para BU" em `/crm/contatos` para SDR/Closer/Closer Sombra, sem liberar "Trocar dono" (que continua dependendo apenas de `can_transfer_leads`). Com uma ou ambas as flags, esses cargos continuam sem Enviar p/ Pipeline, Duplicar, Mover Estágio e Mover Pipeline. A chave "Transferir para outra BU (Contatos)" fica logo abaixo da chave existente no card "Permissões avançadas do CRM"; Admin/Manager/Coordenador mantêm todas as ações liberadas.
