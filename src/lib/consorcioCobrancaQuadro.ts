export const etapasCobranca = [
  { id: 'novo', nome: 'Novo atraso' }, { id: 'tentando', nome: 'Tentando contato' },
  { id: 'negociando', nome: 'Negociando' }, { id: 'promessa', nome: 'Promessa de pagamento' },
  { id: 'escalado', nome: 'Escalado para o gestor' }, { id: 'regularizado', nome: 'Regularizado' },
  { id: 'cancelada', nome: 'Canceladas' },
] as const;
export type EtapaCobranca = typeof etapasCobranca[number]['id'];
export const etapaMovivel = (etapa: EtapaCobranca) => etapa !== 'regularizado' && etapa !== 'cancelada';
export const podeMoverCota = (gestor: boolean, userId: string, responsavel: string | null) => gestor || (!!userId && userId === responsavel);