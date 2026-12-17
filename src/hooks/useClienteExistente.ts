import { useQuery } from '@tanstack/react-query';
import { useDebounce } from '@/hooks/useDebounce';
import { buscarClienteExistente, identidadeConsultavel, type ClienteExistente } from '@/lib/clienteExistente';

/** Enquanto o usuário digita e-mail ou telefone num cadastro manual, diz se o cliente já existe. Só leitura. */
export function useClienteExistente(
  email: string | null | undefined,
  phone: string | null | undefined,
  enabled = true,
  ignorarId?: string | null,
) {
  const e = useDebounce((email || '').trim().toLowerCase(), 400);
  const t = useDebounce((phone || '').replace(/\D/g, '').slice(-9), 400);
  return useQuery<ClienteExistente[]>({
    queryKey: ['cliente-existente', e, t, ignorarId || null],
    queryFn: () => buscarClienteExistente(e, t, ignorarId),
    enabled: enabled && identidadeConsultavel(e, t),
    staleTime: 30_000,
  });
}
