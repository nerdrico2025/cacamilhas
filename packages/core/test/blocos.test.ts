import { describe, expect, it } from "vitest";
import { blocosDaJanela, trechosDaVarredura, type JanelaRota } from "../src/index.js";

const idaEVolta: JanelaRota = {
  tripType: "ROUND_TRIP",
  origin: "GIG",
  destination: "NAT",
  dateStart: "2027-06-01",
  dateEnd: "2027-07-14",
  minDays: 5,
  maxDays: 40,
  outboundWeekdays: [],
  returnWeekdays: [],
};

describe("blocos da janela", () => {
  it("janela pequena cabe num bloco só", () => {
    const b = blocosDaJanela({ ...idaEVolta, dateEnd: "2027-06-03", minDays: 3, maxDays: 4 }, "2027-01-01", 12);
    expect(b).toHaveLength(1);
  });

  it("janela grande: cobre cada data uma vez, em blocos dentro do limite", () => {
    const blocos = blocosDaJanela(idaEVolta, "2027-01-01", 12);
    const todos = blocos.flat();
    // 44 idas (01/06 a 14/07) + 79 voltas (06/06 a 23/08)
    expect(todos.filter((t) => t.direction === "OUTBOUND")).toHaveLength(44);
    expect(todos.filter((t) => t.direction === "INBOUND")).toHaveLength(79);
    expect(blocos).toHaveLength(11);
    blocos.forEach((b) => expect(b.length).toBeLessThanOrEqual(12));
    // Começa pelas datas mais próximas.
    expect(blocos[0][0].date).toBe("2027-06-01");
  });

  it("somente ida é dividida em pedaços do tamanho do limite", () => {
    const b = blocosDaJanela({ ...idaEVolta, tripType: "ONE_WAY", minDays: null, maxDays: null }, "2027-01-01", 12);
    expect(b.map((x) => x.length)).toEqual([12, 12, 12, 8]);
  });

  it("a rodada escolhe o bloco e dá a volta", () => {
    const j = { ...idaEVolta, tripType: "ONE_WAY" as const, minDays: null, maxDays: null };
    expect(trechosDaVarredura(j, "2027-01-01", 12, 0).trechos[0].date).toBe("2027-06-01");
    expect(trechosDaVarredura(j, "2027-01-01", 12, 1).trechos[0].date).toBe("2027-06-13");
    expect(trechosDaVarredura(j, "2027-01-01", 12, 4).bloco).toBe(0);
  });
});
