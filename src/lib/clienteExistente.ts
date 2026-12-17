import { supabase } from '@/integrations/supabase/client';

/** Cliente já cadastrado com o mesmo e-mail ou os mesmos 9 dígitos do telefone (identidade da Visão 360). */
export interface ClienteExistente {
  id: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  coincide: 'email' | 'telefone' | 'ambos';
  cadastros: number;
}

const so9 = (t?: string | null) => (t || '').replace(/\D/g, '').slice(-9);

/** Só vale consultar com e-mail completo ou telefone com pelo menos 9 dígitos. */
export function identidadeConsultavel(email?: string | null, phone?: string | null): boolean {
  return /^\S+@\S+\.\S{2,}$/.test((email || '').trim()) || so9(phone).length === 9;
}

export function tituloAviso(coincide: ClienteExistente['coincide']): string {
  return `Já existe cliente com este ${coincide === 'ambos' ? 'e-mail e telefone' : coincide === 'email' ? 'e-mail' : 'telefone'}`;
}

export function linhaCliente(c: Pick<ClienteExistente, 'name' | 'email' | 'phone'>): string {
  return [c.name || 'Sem nome', c.email, c.phone].filter(Boolean).join(' · ');
}

/** Consulta; em caso de falha devolve lista vazia para nunca travar o cadastro. */
export async function buscarClienteExistente(
  email?: string | null, phone?: string | null, ignorarId?: string | null,
): Promise<ClienteExistente[]> {
  if (!identidadeConsultavel(email, phone)) return [];
  const { data, error } = await (supabase as any).rpc('crm_contato_existente', {
    _email: (email || '').trim() || null, _phone: (phone || '').trim() || null, _ignorar: ignorarId || null,
  });
  if (error) { console.error('[clienteExistente]', error); return []; }
  return (data || []) as ClienteExistente[];
}

/** "Criar mesmo assim": cria o contato novo registrando quem confirmou e com qual cliente coincidia. */
export async function criarContatoConfirmado(p: {
  name: string; email?: string | null; phone?: string | null; existenteId: string;
  originId?: string | null; organizationName?: string | null; notes?: string | null; customFields?: Record<string, unknown>;
}): Promise<string> {
  const { data, error } = await (supabase as any).rpc('crm_contato_criar_confirmado', {
    _name: p.name, _email: p.email || null, _phone: p.phone || null, _existente: p.existenteId,
    _origin_id: p.originId || null, _organization_name: p.organizationName || null, _notes: p.notes || null,
    _custom_fields: p.customFields || {},
  });
  if (error) throw error;
  return data as string;
}
