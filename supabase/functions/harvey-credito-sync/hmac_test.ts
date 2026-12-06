import { assertEquals } from "jsr:@std/assert@1";
import { assinaturaValida, hmacHex } from "./hmac.ts";

Deno.test("assinatura válida e inválida", async () => {
  const body = '{"tipo":"credito.os.v1"}';
  const sig = await hmacHex("s3gredo", body);
  assertEquals(await assinaturaValida("s3gredo", body, sig), true);
  assertEquals(await assinaturaValida("s3gredo", body, "sha256=" + sig), true);
  assertEquals(await assinaturaValida("outro", body, sig), false);
  assertEquals(await assinaturaValida("s3gredo", body + " ", sig), false);
  assertEquals(await assinaturaValida("s3gredo", body, null), false);
});
