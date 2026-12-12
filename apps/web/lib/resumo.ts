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

/**
 * Preço mais recente de cada data da rota (até 7 dias). Janelas grandes são varridas
 * em blocos, então as datas podem vir de varreduras diferentes. Mesma regra do worker.
 */
async function precosRecentes(rota: Route): Promise<PriceSnapshot[]> {
  const desde = new Date(Date.now() - 7 * 24 * 3600_000);
  const logs = await prisma.searchLog.findMany({
    where: { routeId: rota.id, status: "OK", createdAt: { gte: desde } },
    orderBy: { createdAt: "desc" },
    select: { runId: true, origin: true, departureDate: true },
  });
  const chave = (direcao: string, data: Date) => `${direcao}|${paraDataISO(data)}`;
  const ultima = new Map<string, string>();
  for (const l of logs) {
    const k = chave(l.origin === rota.origin ? "OUTBOUND" : "INBOUND", l.departureDate);
    if (!ultima.has(k)) ultima.set(k, l.runId);
  }
  const runIds = [...new Set(ultima.values())];
  if (runIds.length === 0) return [];
  const snaps = await prisma.priceSnapshot.findMany({
    where: { routeId: rota.id, runId: { in: runIds }, priceMiles: { not: null } },
    orderBy: [{ direction: "asc" }, { departureDate: "asc" }, { priceMiles: "asc" }],
  });
  return snaps.filter((s) => ultima.get(chave(s.direction, s.departureDate)) === s.runId);
}

/** Melhor opção com os preços mais recentes de cada data, calculada com o milheiro atual. */
export async function resumirRota(rota: Route, cfg: Settings): Promise<ResumoRota> {
  const [ultimoLog, snapshots] = await Promise.all([
    prisma.searchLog.findFirst({ where: { routeId: rota.id }, orderBy: { createdAt: "desc" } }),
    precosRecentes(rota),
  ]);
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
