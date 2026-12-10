import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { ArReembolso, ArReembolsoStatus } from '@/types/aReceber';

export interface ArReembolsoWithTitulo extends ArReembolso {
  titulo?: {
    id: string;
    customer_name: string;
    customer_email: string | null;
    customer_document: string | null;
    product_code: string | null;
    product_name: string;
    valor_total: number;
    sale_date?: string | null;
    payment_method?: string | null;
  } | null;
}

export function useArReembolsos(filters?: { status?: ArReembolsoStatus | 'todos' }) {
  return useQuery({
    queryKey: ['ar-reembolsos', filters],
    queryFn: async () => {
      let q = supabase
        .from('ar_reembolsos' as any)
        .select('*')
        .order('data_pedido', { ascending: false });
      if (filters?.status && filters.status !== 'todos') {
        q = q.eq('status', filters.status);
      }
      const { data, error } = await q;
      if (error) throw error;
      const list = (data || []) as unknown as ArReembolso[];
      if (list.length === 0) return [] as ArReembolsoWithTitulo[];
      const titIds = Array.from(new Set(list.map((r) => r.titulo_id)));
      const { data: tits } = await supabase
        .from('ar_titulos' as any)
        .select('id, customer_name, customer_email, customer_document, product_code, product_name, valor_total, sale_date, payment_method')
        .in('id', titIds);
      const map = new Map<string, any>();
      (tits || []).forEach((t: any) => map.set(t.id, t));
      return list.map((r) => ({ ...r, titulo: map.get(r.titulo_id) ?? null })) as ArReembolsoWithTitulo[];
    },
  });
}

/**
 * Cria reembolso total (baixa sem numerário):
 *  - registra o reembolso com status pendente
 *  - estorna todas as parcelas pagas do título (valor_pago=0, status=pendente)
 *  - marca o título como "reembolsado"
 *  - grava histórico
 */
export function useCriarReembolso() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      titulo_id: string;
      valor: number;
      motivo?: string;
      data_pedido: string;
      data_prevista_pagamento?: string | null;
    }) => {
      const { data: authData } = await supabase.auth.getUser();
      const userId = authData.user?.id ?? null;

      // 1) cria o reembolso
      const { data: reemb, error: er } = await supabase
        .from('ar_reembolsos' as any)
        .insert({
          titulo_id: input.titulo_id,
          valor: input.valor,
          motivo: input.motivo || null,
          data_pedido: input.data_pedido,
          data_prevista_pagamento: input.data_prevista_pagamento || null,
          status: 'pendente',
          created_by: userId,
        } as any)
        .select()
        .single();
      if (er) throw er;

      // 2) estorna parcelas pagas -> voltam para pendente
      const { data: parcelas, error: ep } = await supabase
        .from('ar_parcelas' as any)
        .select('id, valor, valor_pago, status')
        .eq('titulo_id', input.titulo_id)
        .eq('status', 'pago');
      if (ep) throw ep;

      for (const p of (parcelas || []) as any[]) {
        await supabase
          .from('ar_parcelas' as any)
          .update({
            status: 'pendente',
            valor_pago: 0,
            data_pagamento: null,
            forma_pagamento: null,
          } as any)
          .eq('id', p.id);
      }

      // 3) marca título como reembolsado
      await supabase
        .from('ar_titulos' as any)
        .update({ status: 'reembolsado' } as any)
        .eq('id', input.titulo_id);

      // 3.1) cancela parcelas em aberto/atrasadas para retirar o cliente
      // da esteira de cobrança (não é mais devedor).
      await supabase
        .from('ar_parcelas' as any)
        .update({ status: 'cancelado' } as any)
        .eq('titulo_id', input.titulo_id)
        .in('status', ['pendente', 'atrasado']);

      // 4) histórico
      await supabase.from('ar_historico' as any).insert({
        titulo_id: input.titulo_id,
        tipo: 'reembolso_solicitado',
        descricao: `Reembolso solicitado (baixa sem numerário) — ${input.motivo || 'sem motivo'}`,
        valor: input.valor,
        metadata: { reembolso_id: (reemb as any)?.id, data_prevista: input.data_prevista_pagamento || null },
      } as any);

      return reemb as unknown as ArReembolso;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['ar-reembolsos'] });
      qc.invalidateQueries({ queryKey: ['ar-titulos'] });
      qc.invalidateQueries({ queryKey: ['ar-parcelas'] });
      qc.invalidateQueries({ queryKey: ['ar-historico'] });
    },
  });
}

/** Quantos pedidos vindos da Sala de crise aguardam aprovação (contador do botão Reembolsos). Não entram em nenhum total. */
export function useReembolsosAguardandoAprovacao() {
  return useQuery({
    queryKey: ['ar-reembolsos', 'aguardando-aprovacao'],
    queryFn: async () => {
      const { count, error } = await supabase.from('ar_reembolsos' as any).select('id', { count: 'exact', head: true }).eq('status', 'solicitado');
      if (error) throw error;
      return count ?? 0;
    },
  });
}

function useInvalidarDecisaoReembolso() {
  const qc = useQueryClient();
  return () => {
    ['ar-reembolsos', 'ar-reembolsos-totais', 'ar-titulos', 'ar-parcelas', 'ar-historico', 'ar-reembolso-audit'].forEach((k) => qc.invalidateQueries({ queryKey: [k] }));
  };
}

/** Aprova um pedido "Aguardando aprovação": o banco confere a permissão, ajusta valor/data, faz a baixa de sempre no título e deixa "A pagar". */
export function useAprovarReembolso() {
  const inval = useInvalidarDecisaoReembolso();
  return useMutation({
    mutationFn: async (i: { id: string; valor: number; data_prevista_pagamento: string | null }) => {
      const { error } = await (supabase as any).rpc('sala_crise_reembolso_aprovar', { _reembolso: i.id, p: { valor: i.valor, data_prevista_pagamento: i.data_prevista_pagamento } });
      if (error) throw error;
    },
    onSuccess: inval,
  });
}

/** Recusa um pedido "Aguardando aprovação" com motivo: vai para cancelado, o título não muda e a reclamação continua aberta. */
export function useRecusarReembolso() {
  const inval = useInvalidarDecisaoReembolso();
  return useMutation({
    mutationFn: async (i: { id: string; motivo: string }) => {
      const { error } = await (supabase as any).rpc('sala_crise_reembolso_recusar', { _reembolso: i.id, _motivo: i.motivo });
      if (error) throw error;
    },
    onSuccess: inval,
  });
}

export function useMarcarReembolsoPago() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data_pagamento }: { id: string; data_pagamento: string }) => {
      const { data: reemb, error } = await supabase
        .from('ar_reembolsos' as any)
        .update({ status: 'pago', data_pagamento } as any)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      const r = reemb as any;
      await supabase.from('ar_historico' as any).insert({
        titulo_id: r.titulo_id,
        tipo: 'reembolso_pago',
        descricao: `Reembolso pago em ${data_pagamento}`,
        valor: Number(r.valor || 0),
        metadata: { reembolso_id: r.id },
      } as any);
      return r;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['ar-reembolsos'] });
      qc.invalidateQueries({ queryKey: ['ar-historico'] });
    },
  });
}

export function useCancelarReembolso() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id }: { id: string }) => {
      const { data: reemb, error } = await supabase
        .from('ar_reembolsos' as any)
        .update({ status: 'cancelado' } as any)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      const r = reemb as any;
      await supabase.from('ar_historico' as any).insert({
        titulo_id: r.titulo_id,
        tipo: 'reembolso_cancelado',
        descricao: 'Reembolso cancelado',
        valor: Number(r.valor || 0),
        metadata: { reembolso_id: r.id },
      } as any);
      return r;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['ar-reembolsos'] });
      qc.invalidateQueries({ queryKey: ['ar-historico'] });
    },
  });
}

export interface ArReembolsoEditInput {
  id: string;
  titulo_id: string;
  original: {
    valor: number;
    data_pedido: string;
    data_prevista_pagamento: string | null;
    data_pagamento: string | null;
    motivo: string | null;
  };
  next: {
    valor: number;
    data_pedido: string;
    data_prevista_pagamento: string | null;
    data_pagamento: string | null;
    motivo: string | null;
  };
  justificativa?: string;
}

const SENSITIVE_FIELDS = ['valor', 'data_pagamento'] as const;

export function diffReembolso(
  original: ArReembolsoEditInput['original'],
  next: ArReembolsoEditInput['next'],
) {
  const changed: string[] = [];
  (Object.keys(next) as (keyof typeof next)[]).forEach((k) => {
    const a = original[k] ?? null;
    const b = next[k] ?? null;
    if (k === 'valor') {
      if (Number(a || 0).toFixed(2) !== Number(b || 0).toFixed(2)) changed.push(k);
    } else if ((a || '') !== (b || '')) {
      changed.push(k);
    }
  });
  const sensitiveChanged = changed.filter((c) =>
    (SENSITIVE_FIELDS as readonly string[]).includes(c),
  );
  return { changed, sensitiveChanged };
}

/**
 * Edita um reembolso existente.
 * Campos sensíveis (valor, data de pagamento efetivo) exigem justificativa
 * e geram registro em audit_logs + ar_historico.
 */
export function useEditarReembolso() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: ArReembolsoEditInput) => {
      const { changed, sensitiveChanged } = diffReembolso(input.original, input.next);
      if (changed.length === 0) return null;
      if (sensitiveChanged.length > 0 && (input.justificativa || '').trim().length < 15) {
        throw new Error('Justificativa obrigatória (mínimo 15 caracteres) para alterar campos sensíveis.');
      }

      const { data: authData } = await supabase.auth.getUser();
      const userId = authData.user?.id ?? null;

      // Reembolso já pago com valor/data de pagamento corrigidos (ou apagados) volta para "A pagar"
      // e aguarda nova confirmação manual de pagamento.
      const { data: atual } = await supabase.from('ar_reembolsos' as any).select('status').eq('id', input.id).maybeSingle();
      const voltaAPagar = (atual as any)?.status === 'pago'
        && (changed.includes('valor' as any) || changed.includes('data_pagamento' as any));

      const { data: updated, error } = await supabase
        .from('ar_reembolsos' as any)
        .update({
          valor: input.next.valor,
          data_pedido: input.next.data_pedido,
          data_prevista_pagamento: input.next.data_prevista_pagamento || null,
          data_pagamento: voltaAPagar ? null : (input.next.data_pagamento || null),
          motivo: input.next.motivo || null,
          ...(voltaAPagar ? { status: 'pendente' } : {}),
        } as any)
        .eq('id', input.id)
        .select()
        .single();
      if (error) throw error;

      const oldData: Record<string, unknown> = {};
      const newData: Record<string, unknown> = {};
      changed.forEach((k) => {
        oldData[k] = (input.original as any)[k] ?? null;
        newData[k] = (input.next as any)[k] ?? null;
      });
      newData.justificativa = input.justificativa?.trim() || null;

      await supabase.from('audit_logs' as any).insert({
        user_id: userId,
        action: sensitiveChanged.length > 0 ? 'update_sensitive' : 'update',
        table_name: 'ar_reembolsos',
        record_id: input.id,
        old_data: oldData,
        new_data: newData,
      } as any);

      const label: Record<string, string> = {
        valor: 'valor',
        data_pedido: 'data do pedido',
        data_prevista_pagamento: 'data prevista de pagamento',
        data_pagamento: 'data de pagamento',
        motivo: 'motivo',
      };
      const desc = `Reembolso editado — campos: ${changed.map((c) => label[c] || c).join(', ')}${
        sensitiveChanged.length > 0 ? ` | justificativa: ${input.justificativa?.trim()}` : ''
      }${voltaAPagar ? ' | pagamento corrigido: status voltou para "A pagar" aguardando confirmação' : ''}`;

      await supabase.from('ar_historico' as any).insert({
        titulo_id: input.titulo_id,
        tipo: 'reembolso_editado',
        descricao: desc,
        valor: input.next.valor,
        metadata: {
          reembolso_id: input.id,
          changed,
          sensitive: sensitiveChanged,
          old: oldData,
          new: newData,
        },
      } as any);

      return updated as any;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['ar-reembolsos'] });
      qc.invalidateQueries({ queryKey: ['ar-reembolsos-totais'] });
      qc.invalidateQueries({ queryKey: ['ar-titulos'] });
      qc.invalidateQueries({ queryKey: ['ar-historico'] });
      qc.invalidateQueries({ queryKey: ['ar-reembolso-audit'] });
    },
  });
}

/** Histórico de alterações de um reembolso (audit_logs). */
export function useExcluirReembolso() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      reembolso,
      justificativa,
    }: {
      reembolso: ArReembolso;
      justificativa: string;
    }) => {
      const motivo = (justificativa || '').trim();
      if (motivo.length < 15) {
        throw new Error('Justificativa obrigatória (mínimo 15 caracteres) para excluir o reembolso.');
      }
      if (reembolso.status !== 'cancelado') {
        throw new Error('Somente reembolsos cancelados/revertidos podem ser excluídos.');
      }

      const { data: authData } = await supabase.auth.getUser();
      const userId = authData.user?.id ?? null;

      // 1) auditoria antes da exclusão (snapshot completo)
      await supabase.from('audit_logs' as any).insert({
        user_id: userId,
        action: 'delete',
        table_name: 'ar_reembolsos',
        record_id: reembolso.id,
        old_data: reembolso as any,
        new_data: { justificativa: motivo },
      } as any);

      // 2) histórico do título
      await supabase.from('ar_historico' as any).insert({
        titulo_id: reembolso.titulo_id,
        tipo: 'reembolso_excluido',
        descricao: `Reembolso cancelado excluído — justificativa: ${motivo}`,
        valor: Number(reembolso.valor || 0),
        metadata: {
          reembolso_id: reembolso.id,
          justificativa: motivo,
          snapshot: reembolso as any,
        },
      } as any);

      // 3) exclusão definitiva
      const { error } = await supabase
        .from('ar_reembolsos' as any)
        .delete()
        .eq('id', reembolso.id);
      if (error) throw error;

      return true;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['ar-reembolsos'] });
      qc.invalidateQueries({ queryKey: ['ar-reembolsos-totais'] });
      qc.invalidateQueries({ queryKey: ['ar-historico'] });
      qc.invalidateQueries({ queryKey: ['ar-reembolso-audit'] });
    },
  });
}

/** Histórico de alterações de um reembolso (audit_logs). */
export function useArReembolsoAuditoria(reembolsoId: string | null) {
  return useQuery({
    queryKey: ['ar-reembolso-audit', reembolsoId],
    enabled: !!reembolsoId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('audit_logs' as any)
        .select('*')
        .eq('table_name', 'ar_reembolsos')
        .eq('record_id', reembolsoId)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data || []) as any[];
    },
  });
}

/** Totais do mês corrente para os cards no topo da listagem. */
export function useReembolsoTotais() {
  return useQuery({
    queryKey: ['ar-reembolsos-totais'],
    queryFn: async () => {
      const now = new Date();
      const start = new Date(now.getFullYear(), now.getMonth(), 1);
      const end = new Date(now.getFullYear(), now.getMonth() + 1, 1);
      const iso = (d: Date) => d.toISOString().slice(0, 10);

      const [pend, pagos] = await Promise.all([
        supabase
          .from('ar_reembolsos' as any)
          .select('valor,data_pedido')
          .eq('status', 'pendente'),
        supabase
          .from('ar_reembolsos' as any)
          .select('valor,data_pagamento')
          .eq('status', 'pago')
          .gte('data_pagamento', iso(start))
          .lt('data_pagamento', iso(end)),
      ]);

      const somaPendentes = ((pend.data || []) as any[]).reduce(
        (s, r) => s + Number(r.valor || 0),
        0,
      );
      const qtdPendentes = ((pend.data || []) as any[]).length;
      const somaPagos = ((pagos.data || []) as any[]).reduce(
        (s, r) => s + Number(r.valor || 0),
        0,
      );
      const qtdPagos = ((pagos.data || []) as any[]).length;

      return { somaPendentes, qtdPendentes, somaPagos, qtdPagos };
    },
  });
}