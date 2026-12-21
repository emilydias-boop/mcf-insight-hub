import { useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

const URL_FN = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/email-descadastro`;
const HEADERS = { Accept: 'application/json' };

// Página pública de descadastro de e-mails de divulgação.
// Nunca registra o token nem o e-mail em console, analytics ou telemetria.
export default function Descadastro() {
  const [params] = useSearchParams();
  const token = params.get('t') ?? '';
  const url = `${URL_FN}?t=${encodeURIComponent(token)}`;

  useEffect(() => { document.title = 'Descadastro de e-mails · MCF Capital'; }, []);

  // Abrir a página só consulta o link; nada é gravado antes do clique.
  const consulta = useQuery({
    queryKey: ['email-descadastro', token],
    enabled: !!token,
    retry: false,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    queryFn: async () => {
      const r = await fetch(url, { headers: HEADERS });
      const j = await r.json();
      return j?.valid === true && typeof j.email_masked === 'string' ? (j.email_masked as string) : null;
    },
  });

  const confirmar = useMutation({
    mutationFn: async () => {
      const r = await fetch(url, { method: 'POST', headers: HEADERS });
      const j = await r.json().catch(() => null);
      if (!r.ok || j?.ok !== true) throw new Error('falha');
    },
  });

  const emailMascarado = consulta.data;
  let conteudo;
  if (!token || consulta.isError || (consulta.isSuccess && !emailMascarado)) {
    conteudo = <p>Link inválido ou expirado.</p>;
  } else if (consulta.isLoading) {
    conteudo = <p className="text-muted-foreground">Carregando…</p>;
  } else if (confirmar.isSuccess) {
    conteudo = <p>Pronto. Você não recebe mais e-mails de divulgação da MCF Capital.</p>;
  } else {
    conteudo = (
      <div className="space-y-4">
        <p>
          Deixar de receber e-mails de divulgação da MCF Capital em <strong className="break-all">{emailMascarado}</strong>?
        </p>
        {confirmar.isError && (
          <p role="alert" className="text-destructive">
            Não foi possível concluir agora. Tente de novo em alguns minutos.
          </p>
        )}
        <Button onClick={() => confirmar.mutate()} disabled={confirmar.isPending}>
          Confirmar descadastro
        </Button>
      </div>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-xl">Descadastro de e-mails</CardTitle>
        </CardHeader>
        <CardContent>{conteudo}</CardContent>
      </Card>
    </main>
  );
}
