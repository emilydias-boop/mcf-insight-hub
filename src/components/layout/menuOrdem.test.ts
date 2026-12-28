import { describe, expect, it } from "vitest";
import { CENTRO_CONTROLE_URL, menuItems } from "./AppSidebar";

const titulos = menuItems.map((i) => i.title);
const pos = (t: string) => titulos.indexOf(t);
const item = (t: string) => menuItems.find((i) => i.title === t)!;

describe("ordem do menu lateral", () => {
  it("segue a ordem fixa definida pelo Thobson", () => {
    const ordem = [
      "MCF - Atendimento", "Visão Diária", "Painel do CEO", "Centro de Controle",
      "Cliente 360 - Consulta", "Sala de crise",
      "BU - Incorporador MCF", "BU - Consórcio", "BU - Pós Venda", "BU - WAR ROOM",
      "BU - Crédito Imobiliário", "BU - Radar de Leilões",
      "Agenda MCF", "Academia MCF",
      "Marketing MCF", "Financeiro", "RH", "Patrimônio", "Configurações", "Administração",
    ];
    const indices = ordem.map(pos);
    expect(indices.every((i) => i >= 0)).toBe(true);
    expect(indices).toEqual([...indices].sort((a, b) => a - b));
  });

  it("Centro de Controle e Agenda MCF só para administradores", () => {
    expect(item("Centro de Controle").requiredRoles).toEqual(["admin"]);
    expect(item("Centro de Controle").externo).toBe(true);
    expect(item("Centro de Controle").url).toBe(CENTRO_CONTROLE_URL);
    expect(item("Agenda MCF").requiredRoles).toEqual(["admin"]);
  });

  it("Cliente 360, Sala de crise e Academia sem restrição de papel", () => {
    for (const t of ["Cliente 360 - Consulta", "Sala de crise", "Academia MCF"]) {
      expect(item(t).requiredRoles).toBeUndefined();
      expect(item(t).requiredBU).toBeUndefined();
    }
  });
});
