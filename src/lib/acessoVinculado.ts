/** Existing HARVEY markers, scoped exclusively to Pós-venda. */
export function acessoVinculado(deal: unknown) {
  const d = deal as { origin_id?: string; custom_fields?: Record<string, unknown> } | null;
  if (d?.origin_id !== 'b05a0000-0000-4000-8000-000000000002') return null;
  const cf = d.custom_fields;
  if (cf?.acesso_autorizado_por_titular !== true) return null;
  return {
    vinculoId: typeof cf.vinculo_terceiro_id === 'string' ? cf.vinculo_terceiro_id : null,
    transacaoId: typeof cf.titular_transacao_id === 'string' ? cf.titular_transacao_id : null,
  };
}