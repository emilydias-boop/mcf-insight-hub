import { assert, assertEquals } from "jsr:@std/assert@1";
import { Corpo, cpfValido, pareceRobo } from "./validar.ts";

const base = { nome: "Maria Teste", cpf: "529.982.247-25", telefone: "11999990000", descricao: "Reclamação de teste longa" };

Deno.test("CPF: dígito verificador", () => {
  assert(cpfValido("52998224725"));
  assert(!cpfValido("52998224724"));
  assert(!cpfValido("11111111111"));
  assert(!cpfValido("123"));
});
Deno.test("rejeita CPF inválido", () => assert(!Corpo.safeParse({ ...base, cpf: "123.456.789-00" }).success));
Deno.test("exige telefone ou e-mail", () => {
  assert(!Corpo.safeParse({ ...base, telefone: "" }).success);
  assert(Corpo.safeParse({ ...base, telefone: "", email: "a@b.com" }).success);
});
Deno.test("limita anexos a 3", () => {
  const a = { nome: "x.pdf", tipo: "application/pdf", base64: "AA==" };
  assert(!Corpo.safeParse({ ...base, anexos: [a, a, a, a] }).success);
});
Deno.test("honeypot e tempo mínimo", () => {
  assertEquals(pareceRobo({ website: "spam" }), true);
  assertEquals(pareceRobo({ iniciado_em: 1000 }, 2000), true);
  assertEquals(pareceRobo({ iniciado_em: 1000 }, 10000), false);
});
