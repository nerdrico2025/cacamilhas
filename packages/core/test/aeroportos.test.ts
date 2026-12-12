import { describe, expect, it } from "vitest";
import { AEROPORTOS, LISTA_AEROPORTOS, buscarAeroportos, distanciaMilhas, nomeAeroporto, rotuloAeroporto } from "../src/aeroportos.js";

describe("aeroportos", () => {
  it("não repete siglas", () => {
    const siglas = LISTA_AEROPORTOS.map((a) => a.iata);
    expect(new Set(siglas).size).toBe(siglas.length);
    for (const s of siglas) expect(s).toMatch(/^[A-Z]{3}$/);
  });
  it("mantém as coordenadas usadas pela tabela fixa", () => {
    expect(Object.keys(AEROPORTOS)).toHaveLength(54);
    expect(distanciaMilhas("GRU", "REC")).toBeGreaterThan(1300);
  });
  it("mostra o nome do aeroporto só quando a cidade tem mais de um", () => {
    expect(rotuloAeroporto("GIG")).toBe("Rio de Janeiro – Galeão (GIG)");
    expect(rotuloAeroporto("rec")).toBe("Recife (REC)");
    expect(nomeAeroporto("BSB")).toBe("Brasília");
    expect(rotuloAeroporto("XYZ")).toBe("XYZ");
  });
  it("busca por cidade sem acento, por sigla e por nome do aeroporto", () => {
    expect(buscarAeroportos("sao paulo").map((a) => a.iata)).toEqual(["GRU", "CGH"]);
    expect(buscarAeroportos("REC")[0].iata).toBe("REC");
    expect(buscarAeroportos("galeao")[0].iata).toBe("GIG");
    expect(buscarAeroportos("floria")[0].iata).toBe("FLN");
    expect(buscarAeroportos("rio").map((a) => a.iata).slice(0, 2)).toEqual(["GIG", "SDU"]);
    expect(buscarAeroportos("")).toEqual([]);
  });
});
