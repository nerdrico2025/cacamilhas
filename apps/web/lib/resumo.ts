import { atingiuAlvo, montarOportunidades, paraDataISO, type Oportunidade, type TarifaVoo } from "@cacamilhas/core";
import type { PriceSnapshot, Route, Settings } from "@prisma/client";
import { prisma } from "./db";

export function paraTarifa(s: PriceSnapshot): TarifaVoo {
  return {
    origin: s.origin,
    destination: s.destination,
    date: paraDataISO(s.departureDate),
    departureAt: s.departureAt?.toISOString() ?? null,
    flightNumber: s.flightNumber,
    stops: s.stops,
    durationMinutes: s.durationMinutes,
    miles: s.priceMiles ?? 0,
    fareType: "SMILES_CLUB",
  };
}

export function janela(r: Route) {
  return {
    tripType: r.tripType,
    origin: r.origin,
    destination: r.destination,
    dateStart: paraDataISO(r.dateStart),
    dateEnd: paraDataISO(r.dateEnd),
    minDays: r.minDays,
    maxDays: r.maxDays,
    outboundWeekdays: r.outboundWeekdays,
    returnWeekdays: r.returnWeekdays,
  };
}

export interface ResumoRota {
  rota: Route;
  ultimoStatus: string | null;
  ultimaConsulta: Date | null;
  melhor: Oportunidade | null;
  noAlvo: boolean;
  snapshots: PriceSnapshot[];
}

/** Melhor opção da última varredura com resultado, calculada com o milheiro atual. */
export async function resumirRota(rota: Route, cfg: Settings): Promise<ResumoRota> {
  const [ultimoLog, ultimoOk] = await Promise.all([
    prisma.searchLog.findFirst({ where: { routeId: rota.id }, orderBy: { createdAt: "desc" } }),
    prisma.searchLog.findFirst({ where: { routeId: rota.id, status: "OK" }, orderBy: { createdAt: "desc" } }),
  ]);
  const snapshots = ultimoOk
    ? await prisma.priceSnapshot.findMany({
        where: { routeId: rota.id, runId: ultimoOk.runId, priceMiles: { not: null } },
        orderBy: [{ direction: "asc" }, { departureDate: "asc" }, { priceMiles: "asc" }],
      })
    : [];
  const opcoes = montarOportunidades(
    janela(rota),
    { directOnly: rota.directOnly, maxStops: rota.maxStops },
    snapshots.filter((s) => s.direction === "OUTBOUND").map(paraTarifa),
    snapshots.filter((s) => s.direction === "INBOUND").map(paraTarifa),
    { valorMilheiroBrl: Number(cfg.smilesMileCostBrl), taxaPorTrechoBrl: Number(cfg.estimatedTaxBrl) },
  );
  const melhor = opcoes[0] ?? null;
  const noAlvo =
    melhor !== null &&
    atingiuAlvo(melhor, {
      targetPriceBrl: rota.targetPriceBrl === null ? null : Number(rota.targetPriceBrl),
      targetMiles: rota.targetMiles,
    });
  return { rota, ultimoStatus: ultimoLog?.status ?? null, ultimaConsulta: ultimoLog?.createdAt ?? null, melhor, noAlvo, snapshots };
}
