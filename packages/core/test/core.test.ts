import { describe, expect, it } from "vitest";
import {
  atingiuAlvo,
  chaveOportunidade,
  classificarResposta,
  custoEquivalente,
  deveAlertar,
  lerBuscaSmiles,
  limitarTrechos,
  linkBuscaSmiles,
  mensagemOportunidade,
  montarOportunidades,
  trechosDaJanela,
  type JanelaRota,
  type TarifaVoo,
} from "../src/index.js";

describe("milheiro", () => {
  it("calcula o custo equivalente do PRD", () => {
    // 14.500 milhas a R$ 15 o milheiro + R$ 45 de taxa = R$ 262,50
    expect(custoEquivalente(14500, 15, 45)).toBe(262.5);
  });
  it("recusa valores negativos", () => {
    expect(() => custoEquivalente(-1, 15, 0)).toThrow();
  });
});

const base: JanelaRota = {
  tripType: "ONE_WAY",
  origin: "GIG",
  destination: "REC",
  dateStart: "2027-03-01",
  dateEnd: "2027-03-07",
  minDays: null,
  maxDays: null,
  outboundWeekdays: [],
  returnWeekdays: [],
};

describe("janela flexível", () => {
  it("gera uma consulta por dia na ida simples", () => {
    const t = trechosDaJanela(base, "2027-01-01");
    expect(t).toHaveLength(7);
    expect(t[0]).toEqual({ direction: "OUTBOUND", origin: "GIG", destination: "REC", date: "2027-03-01" });
  });
  it("ignora datas no passado", () => {
    expect(trechosDaJanela(base, "2027-03-06")).toHaveLength(2);
    expect(trechosDaJanela(base, "2027-04-01")).toHaveLength(0);
  });
  it("filtra dias da semana (01/03/2027 é segunda)", () => {
    const t = trechosDaJanela({ ...base, outboundWeekdays: [4, 5] }, "2027-01-01");
    expect(t.map((x) => x.date)).toEqual(["2027-03-04", "2027-03-05"]);
  });
  it("ida e volta vira consultas separadas, sem repetir datas de volta", () => {
    const t = trechosDaJanela(
      { ...base, tripType: "ROUND_TRIP", dateEnd: "2027-03-03", minDays: 2, maxDays: 3 },
      "2027-01-01",
    );
    const idas = t.filter((x) => x.direction === "OUTBOUND").map((x) => x.date);
    const voltas = t.filter((x) => x.direction === "INBOUND");
    expect(idas).toEqual(["2027-03-01", "2027-03-02", "2027-03-03"]);
    expect(voltas.map((x) => x.date)).toEqual(["2027-03-03", "2027-03-04", "2027-03-05", "2027-03-06"]);
    expect(voltas[0].origin).toBe("REC");
  });
  it("limita o total de consultas", () => {
    const r = limitarTrechos(trechosDaJanela(base, "2027-01-01"), 3);
    expect(r.trechos).toHaveLength(3);
    expect(r.cortados).toBe(4);
  });
});

describe("parser da Smiles", () => {
  const json = {
    requestedFlightSegmentList: [
      {
        flightList: [
          {
            uid: "a1",
            stops: 0,
            departure: { date: "2027-03-01T06:00:00", airport: { code: "GIG" } },
            arrival: { date: "2027-03-01T09:05:00", airport: { code: "REC" } },
            duration: { hours: 3, minutes: 5 },
            legList: [{ flightNumber: "1234", marketingAirline: { code: "G3" } }],
            fareList: [
              { type: "SMILES", miles: 18000 },
              { type: "SMILES_CLUB", miles: 14500 },
              { type: "SMILES_MONEY_CLUB", miles: 7000, money: 150 },
            ],
          },
          {
            uid: "b2",
            departure: { date: "2027-03-01T10:00:00", airport: { code: "GIG" } },
            arrival: { date: "2027-03-01T16:30:00", airport: { code: "REC" } },
            legList: [{ flightNumber: "1" }, { flightNumber: "2" }],
            fareList: [{ type: "SMILES", miles: 12000 }],
          },
          { uid: "sem-tarifa", fareList: [] },
        ],
      },
    ],
  };

  it("prefere a tarifa Clube Smiles e ignora milhas+dinheiro", () => {
    const r = lerBuscaSmiles(json, { origin: "GIG", destination: "REC", date: "2027-03-01" });
    expect(r).toHaveLength(2);
    expect(r[0]).toMatchObject({ miles: 14500, fareType: "SMILES_CLUB", stops: 0, durationMinutes: 185, flightNumber: "G31234" });
  });
  it("usa a tarifa Smiles comum quando não há Clube e deduz paradas e duração", () => {
    const r = lerBuscaSmiles(json, { origin: "GIG", destination: "REC", date: "2027-03-01" });
    expect(r[1]).toMatchObject({ miles: 12000, fareType: "SMILES", stops: 1, durationMinutes: 390, flightNumber: "1/2" });
  });
  it("devolve lista vazia para JSON sem voos", () => {
    expect(lerBuscaSmiles({ foo: 1 }, { origin: "GIG", destination: "REC", date: "2027-03-01" })).toEqual([]);
  });
});

describe("bloqueio", () => {
  it.each([403, 406, 429])("HTTP %i é bloqueio", (s) => {
    expect(classificarResposta(s, "").tipo).toBe("bloqueio");
  });
  it("página de captcha é bloqueio mesmo com 200", () => {
    expect(classificarResposta(200, "<div class='captcha'>").tipo).toBe("bloqueio");
  });
  it("500 é erro comum", () => {
    expect(classificarResposta(500, "oops")).toEqual({ tipo: "erro", motivo: "HTTP 500" });
  });
  it("200 limpo é ok", () => {
    expect(classificarResposta(200, "{}").tipo).toBe("ok");
  });
});

function voo(date: string, miles: number, extra: Partial<TarifaVoo> = {}): TarifaVoo {
  return {
    origin: "GIG", destination: "REC", date, departureAt: null, flightNumber: `G3${miles}`,
    stops: 0, durationMinutes: 180, miles, fareType: "SMILES_CLUB", ...extra,
  };
}

describe("oportunidades", () => {
  const preco = { valorMilheiroBrl: 15, taxaPorTrechoBrl: 45 };
  it("pega o voo mais barato por data e respeita filtros", () => {
    const r = montarOportunidades(
      base,
      { directOnly: true, maxStops: null },
      [voo("2027-03-01", 20000), voo("2027-03-01", 9000, { stops: 1 }), voo("2027-03-02", 14500)],
      [],
      preco,
    );
    expect(r.map((o) => [o.ida.date, o.milhas, o.equivalenteBrl])).toEqual([
      ["2027-03-02", 14500, 262.5],
      ["2027-03-01", 20000, 345],
    ]);
  });
  it("combina ida e volta dentro da estadia", () => {
    const janela: JanelaRota = { ...base, tripType: "ROUND_TRIP", minDays: 2, maxDays: 2 };
    const voltas = [voo("2027-03-03", 10000, { origin: "REC", destination: "GIG" }), voo("2027-03-09", 1000, { origin: "REC", destination: "GIG" })];
    const r = montarOportunidades(janela, { directOnly: false, maxStops: null }, [voo("2027-03-01", 10000)], voltas, preco);
    expect(r).toHaveLength(1);
    expect(r[0]).toMatchObject({ milhas: 20000, taxaBrl: 90, equivalenteBrl: 390 });
  });
  it("gatilhos de preço-alvo", () => {
    const [o] = montarOportunidades(base, { directOnly: false, maxStops: null }, [voo("2027-03-01", 14500)], [], preco);
    expect(atingiuAlvo(o, { targetPriceBrl: 300, targetMiles: null })).toBe(true);
    expect(atingiuAlvo(o, { targetPriceBrl: 200, targetMiles: null })).toBe(false);
    expect(atingiuAlvo(o, { targetPriceBrl: null, targetMiles: 15000 })).toBe(true);
    expect(atingiuAlvo(o, { targetPriceBrl: null, targetMiles: null })).toBe(false);
  });
  it("cooldown só deixa reenviar se o preço cair", () => {
    const [o] = montarOportunidades(base, { directOnly: false, maxStops: null }, [voo("2027-03-01", 14500)], [], preco);
    const agora = new Date("2027-01-02T12:00:00Z");
    const ontem = new Date("2027-01-01T13:00:00Z");
    expect(deveAlertar(o, null, 24, agora)).toBe(true);
    expect(deveAlertar(o, { precoBrl: 262.5, enviadoEm: ontem }, 24, agora)).toBe(false);
    expect(deveAlertar(o, { precoBrl: 300, enviadoEm: ontem }, 24, agora)).toBe(true);
    expect(deveAlertar(o, { precoBrl: 262.5, enviadoEm: new Date("2027-01-01T11:00:00Z") }, 24, agora)).toBe(true);
    expect(chaveOportunidade("r1", o)).toBe("r1|GIG-REC-2027-03-01-G314500|so-ida");
  });
});

describe("links e mensagens", () => {
  it("monta o deep link da Smiles", () => {
    const url = new URL(linkBuscaSmiles({ origin: "GIG", destination: "REC", date: "2027-03-01" }));
    expect(url.searchParams.get("originAirportCode")).toBe("GIG");
    expect(url.searchParams.get("departureDate")).toBe(String(Date.UTC(2027, 2, 1, 12)));
  });
  it("mensagem destaca o custo equivalente", () => {
    const [o] = montarOportunidades(base, { directOnly: false, maxStops: null }, [voo("2027-03-01", 14500)], [], { valorMilheiroBrl: 15, taxaPorTrechoBrl: 45 });
    const msg = mensagemOportunidade(o);
    expect(msg).toContain("14.500 milhas + R$ 45,00 taxa (estimada) = R$ 262,50 equiv.");
    expect(msg).toContain("01/03/2027");
    expect(msg).toContain("Rio de Janeiro – Galeão (GIG) → Recife (REC)");
  });
});
