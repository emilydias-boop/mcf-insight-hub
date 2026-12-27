import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useState } from "react";
import { HarveyPendenciaDialog, motivoSimples, rotuloRegistro } from "@/components/admin/HarveyPendenciaDialog";
import { HarveyDesempateCard } from "@/components/admin/HarveyDesempateCard";

const db = supabase as any;
const STATUS = ["ok", "pendente", "adiado", "erro"] as const;
const fmt = (s?: string | null) => (s ? new Date(s).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" }) : "—");
const cor = (s: string) => (s === "ok" ? "default" : s === "erro" ? "destructive" : "secondary") as any;

export default function IntegracaoHarveyCredito() {
  const qc = useQueryClient();
  const [abrir, setAbrir] = useState<any>(null);

  const contagens = useQuery({
    queryKey: ["harvey-sync-contagens"],
    queryFn: async () => {
      const desde = new Date(Date.now() - 86400000).toISOString();
      const out: Record<string, { total: number; dia: number }> = {};
      for (const s of STATUS) {
        const [t, d] = await Promise.all([
          db.from("harvey_sync_recebidos").select("id", { count: "exact", head: true }).eq("status", s),
          db.from("harvey_sync_recebidos").select("id", { count: "exact", head: true }).eq("status", s).gte("recebido_em", desde),
        ]);
        if (t.error) throw t.error;
        out[s] = { total: t.count ?? 0, dia: d.count ?? 0 };
      }
      return out;
    },
  });

  const recebidos = useQuery({
    queryKey: ["harvey-sync-recebidos"],
    queryFn: async () => {
      const { data, error } = await db.from("harvey_sync_recebidos")
        .select("id, tipo, status, erro, assinatura_ok, recebido_em").order("recebido_em", { ascending: false }).limit(100);
      if (error) throw error;
      return data as any[];
    },
  });

  const pendencias = useQuery({
    queryKey: ["harvey-sync-pendencias"],
    queryFn: async () => {
      const { data, error } = await db.from("harvey_sync_pendencias")
        .select("*").eq("status", "aberta").order("criada_em", { ascending: false }).limit(200);
      if (error) throw error;
      return data as any[];
    },
  });

  const reprocessar = useMutation({
    mutationFn: async (id: string | null) => {
      const { data, error } = await db.rpc("harvey_credito_reprocessar", { _id: id });
      if (error) throw error;
      return data as { analisadas: number; resolvidas: number };
    },
    onSuccess: (r) => {
      toast.success(`${r.resolvidas} de ${r.analisadas} pendência(s) resolvida(s)`);
      qc.invalidateQueries({ queryKey: ["harvey-sync-pendencias"] });
      qc.invalidateQueries({ queryKey: ["harvey-desempate-previa"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const atualizar = () => ["harvey-sync-contagens", "harvey-sync-recebidos", "harvey-sync-pendencias", "harvey-desempate-previa"].forEach((k) => qc.invalidateQueries({ queryKey: [k] }));

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Integração HARVEY — Crédito</h1>
          <p className="text-sm text-muted-foreground">Avisos de OS de crédito recebidos do HARVEY e clientes ainda não vinculados.</p>
        </div>
        <Button variant="outline" onClick={atualizar}><RefreshCw className="mr-2 h-4 w-4" />Atualizar</Button>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {STATUS.map((s) => (
          <Card key={s}>
            <CardHeader className="pb-2"><CardTitle className="text-sm capitalize">{s}</CardTitle></CardHeader>
            <CardContent>
              <div className="text-2xl font-semibold">{contagens.data?.[s]?.total ?? "—"}</div>
              <div className="text-xs text-muted-foreground">{contagens.data?.[s]?.dia ?? 0} nas últimas 24 h</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <HarveyDesempateCard />

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Pendências abertas ({pendencias.data?.length ?? 0})</CardTitle>
          <Button size="sm" disabled={!pendencias.data?.length || reprocessar.isPending} onClick={() => reprocessar.mutate(null)}>
            Reprocessar todas
          </Button>
        </CardHeader>
        <CardContent>
          {pendencias.data?.length ? (
            <Table cartoes>
              <TableHeader><TableRow>
                <TableHead>Cliente</TableHead><TableHead>CPF / e-mail</TableHead><TableHead>Registro</TableHead>
                <TableHead>Motivo</TableHead><TableHead>Tentativas</TableHead><TableHead>Criada</TableHead><TableHead />
              </TableRow></TableHeader>
              <TableBody>
                {pendencias.data.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell>{p.nome ?? "—"}</TableCell>
                    <TableCell className="text-xs">{p.cpf ?? "—"}<br />{p.email ?? ""}</TableCell>
                    <TableCell className="text-xs">{rotuloRegistro(p.tipo_registro)}<br />{p.registro_id}</TableCell>
                    <TableCell className="max-w-xs text-xs">{motivoSimples(p)}</TableCell>
                    <TableCell>{p.tentativas}</TableCell>
                    <TableCell className="text-xs">{fmt(p.criada_em)}</TableCell>
                    <TableCell>
                      <div className="flex gap-2"><Button size="sm" onClick={() => setAbrir(p)}>Resolver</Button><Button size="sm" variant="outline" disabled={reprocessar.isPending} onClick={() => reprocessar.mutate(p.id)}>Reprocessar</Button></div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : <p className="text-sm text-muted-foreground">Nenhuma pendência aberta.</p>}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Últimos avisos recebidos</CardTitle></CardHeader>
        <CardContent>
          {recebidos.data?.length ? (
            <Table cartoes>
              <TableHeader><TableRow>
                <TableHead>Recebido</TableHead><TableHead>Tipo</TableHead><TableHead>Status</TableHead><TableHead>Erro</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {recebidos.data.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="text-xs">{fmt(r.recebido_em)}</TableCell>
                    <TableCell className="text-xs">{r.tipo ?? (r.assinatura_ok ? "—" : "assinatura inválida")}</TableCell>
                    <TableCell><Badge variant={cor(r.status)}>{r.status}</Badge></TableCell>
                    <TableCell className="max-w-md truncate text-xs">{r.erro ?? ""}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : <p className="text-sm text-muted-foreground">Nenhum aviso recebido ainda.</p>}
        </CardContent>
      </Card>
      {abrir && <HarveyPendenciaDialog p={abrir} onClose={() => setAbrir(null)} />}
    </div>
  );
}
