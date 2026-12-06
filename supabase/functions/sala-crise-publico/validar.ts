import { z } from "npm:zod@3";

export function cpfValido(c: string): boolean {
  const d = (c ?? "").replace(/\D/g, "");
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
  const dv = (n: number) => {
    let s = 0;
    for (let i = 0; i < n; i++) s += Number(d[i]) * (n + 1 - i);
    const r = (s * 10) % 11;
    return r === 10 ? 0 : r;
  };
  return dv(9) === Number(d[9]) && dv(10) === Number(d[10]);
}

export const MAX_ANEXO = 5 * 1024 * 1024;
export const MIN_MS_PREENCHIMENTO = 3000;

export const Corpo = z.object({
  nome: z.string().trim().min(3).max(200),
  cpf: z.string().refine(cpfValido, "CPF inválido"),
  telefone: z.string().trim().max(40).optional().default(""),
  email: z.string().trim().max(200).optional().default(""),
  bu: z.string().trim().max(60).optional().default(""),
  produto: z.string().trim().max(120).optional().default(""),
  tipo_id: z.string().uuid().optional().nullable(),
  descricao: z.string().trim().min(10).max(5000),
  website: z.string().optional().default(""),
  iniciado_em: z.number().optional(),
  anexos: z.array(z.object({
    nome: z.string().min(1).max(200),
    tipo: z.string().max(100),
    base64: z.string().max(Math.ceil(MAX_ANEXO * 4 / 3) + 8),
  })).max(3).optional().default([]),
}).refine((b) => b.telefone !== "" || (b.email !== "" && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(b.email)), {
  message: "Informe telefone ou e-mail válido", path: ["telefone"],
});

/** Honeypot preenchido ou envio rápido demais indicam robô. */
export function pareceRobo(b: { website?: string; iniciado_em?: number }, agora = Date.now()): boolean {
  if (b.website && b.website.trim() !== "") return true;
  if (typeof b.iniciado_em === "number" && agora - b.iniciado_em < MIN_MS_PREENCHIMENTO) return true;
  return false;
}
