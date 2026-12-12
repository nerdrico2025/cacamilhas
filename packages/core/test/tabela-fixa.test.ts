import { describe, expect, it } from "vitest";
import { comparativoTabelaFixa, custoPelaTabela, datasSugeridas, distanciaMilhas, type ProgramaTabelaFixa, type TarifaVoo } from "../src/index.js";

const flyingClub: ProgramaTabelaFixa = {
  nome: "Flying Club",
  milhasFixas: null,
  faixas: [
    { ateMilhasVoadas: 250, milhas: 7500 },
    { ateMilhasVoadas: 400, milhas: 12500 },
    { ateMilhasVoadas: 550, milhas: 17500 },
    { ateMilhasVoadas: 1250, milhas: 22500 },
    { ateMilhasVoadas: 4000, milhas: 25000 },
  ],
  milheiroBrl: 60,
};
const aa: ProgramaTabelaFixa = { nome: "AAdvantage", milhasFixas: 7500, faixas: [], milheiroBrl: null };

describe("distância", () => {
  it("calcula GIG-REC e GRU-SDU aproximadamente", () => {
    expect(distanciaMilhas("GIG", "REC")).toBeGreaterThan(1100);
    expect(distanciaMilhas("GIG", "REC")).toBeLessThan(1200);
    expect(distanciaMilhas("GRU", "SDU")).toBeLessThan(250);
  });
  it("devolve null para aeroporto desconhecido", () => {
    expect(distanciaMilhas("GIG", "XXX")).toBeNull();
  });
});

const iberia: ProgramaTabelaFixa = {
  nome: "Iberia",
  milhasFixas: null,
  faixas: [
    { ateMilhasVoadas: 650, milhas: 6000 },
    { ateMilhasVoadas: 1151, milhas: 9000 },
    { ateMilhasVoadas: 2000, milhas: 11000 },
    { ateMilhasVoadas: 3000, milhas: 13000 },
    { ateMilhasVoadas: 4000, milhas: 20750 },
  ],
  milheiroBrl: 70,
};

describe("custo pela tabela fixa", () => {
  it("Iberia: ponte aérea na 1ª faixa, Rio-Recife na 3ª", () => {
    expect(custoPelaTabela(iberia, "GRU", "SDU", 45)!.milhas).toBe(6000);
    const c = custoPelaTabela(iberia, "GIG", "REC", 45)!;
    expect(c.milhas).toBe(11000);
    expect(c.equivalenteBrl).toBe(815); // 11 × 70 + 45
    expect(custoPelaTabela(iberia, "POA", "MAO", 45)!.milhas).toBe(11000);
  });
  it("usa a faixa de distância", () => {
    const c = custoPelaTabela(flyingClub, "GIG", "REC", 45)!;
    expect(c.milhas).toBe(22500);
    expect(c.equivalenteBrl).toBe(1395); // 22,5 × 60 + 45
    expect(custoPelaTabela(flyingClub, "GRU", "SDU", 45)!.milhas).toBe(7500);
  });
  it("preço único ignora a distância e fica sem reais se não há milheiro", () => {
    const c = custoPelaTabela(aa, "POA", "MAO", 45)!;
    expect(c).toMatchObject({ milhas: 7500, equivalenteBrl: null });
  });
  it("sem distância conhecida não calcula faixa", () => {
    expect(custoPelaTabela(flyingClub, "GIG", "XXX", 45)).toBeNull();
  });
});

function t(date: string, miles: number): TarifaVoo {
  return { origin: "GIG", destination: "REC", date, departureAt: null, flightNumber: null, stops: 0, durationMinutes: null, miles, fareType: "SMILES_CLUB" };
}

describe("datas sugeridas", () => {
  it("prioriza preço bem abaixo da média e explica o motivo", () => {
    // 01/03/2027 segunda, 02 terça, 03 quarta, 04 quinta
    const r = datasSugeridas([t("2027-03-01", 20000), t("2027-03-02", 20000), t("2027-03-03", 20000), t("2027-03-04", 10000), t("2027-03-04", 12000)]);
    expect(r[0].date).toBe("2027-03-04");
    expect(r[0].motivos[0]).toMatch(/abaixo da média/);
    expect(r.map((d) => d.date)).toEqual(["2027-03-04", "2027-03-02", "2027-03-03"]);
  });
  it("lista vazia sem tarifas", () => {
    expect(datasSugeridas([])).toEqual([]);
  });
});

describe("comparativo no alerta", () => {
  it("só lista programas mais baratos que a Smiles e com milheiro", () => {
    const aaCom = { ...aa, milheiroBrl: 20 };
    const linhas = comparativoTabelaFixa([aaCom, aa, flyingClub], [{ origem: "GIG", destino: "REC" }], 45, 400);
    expect(linhas).toHaveLength(1);
    expect(linhas[0]).toContain("AAdvantage: 7.500 milhas ≈ R$ 195,00");
  });
});
