import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
// Local RPC facade: access and mutations are checked again in cr_private.
export async function revisitaRpc<T>(_acao:string,_p:Record<string,unknown>={}):Promise<T> { const {data,error}=await supabase.rpc('credito_revisita',{_acao,_p: _p as import('@/integrations/supabase/types').Json}); if(error) throw error;return data as T; }
export function useRevisitaQuery<T>(acao:string,p:Record<string,unknown>={},enabled=true) { return useQuery({queryKey:['credito-revisita',acao,p],enabled,retry:false,queryFn:()=>revisitaRpc<T>(acao,p)}); }
export function useRevisitaMutation() { const qc=useQueryClient();return useMutation({mutationFn:({acao,p}:{acao:string;p:Record<string,unknown>})=>revisitaRpc(acao,p),onSuccess:()=>{qc.invalidateQueries({queryKey:['credito-revisita']});toast.success('Registro salvo.');},onError:(e:Error)=>toast.error(e.message)}); }
export function useAcessoRevisita(enabled=true) { return useQuery({queryKey:['credito-revisita-acesso'],enabled,retry:false,staleTime:60000,queryFn:async()=>{const {data,error}=await supabase.rpc('credito_revisita_acesso');if(error)throw error;return data===true;}}); }
