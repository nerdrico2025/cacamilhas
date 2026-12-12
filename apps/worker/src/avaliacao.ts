import { createHash } from "node:crypto";
import {
  atingiuAlvo,
  chaveOportunidade,
  comparativoTabelaFixa,
  type FaixaDistancia,
  deveAlertar,
  mensagemOportunidade,
  montarOportunidades,
  paraDataISO,
  type TarifaVoo,
} from "@cacamilhas/core";
import type { Job } from "bullmq";
import type { PriceSnapshot, Route } from "@prisma/client";
import { janelaDaRota, type DadosAvaliacao } from "./agendador.js";
import { config } from "./config.js";
import { lerConfiguracoes, prisma } from "./db.js";
import { notificarTelegram } from "./notificar.js";

function paraTarifa(s: PriceSnapshot): TarifaVoo {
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

const HORA_MS = 3600_000;

/**
 * Preços mais recentes de cada data da rota. Janelas grandes são varridas em blocos,
 * então a ida pode ter vindo de uma varredura e a volta de outra. Para cada data vale
 * só a consulta mais recente que deu certo, e consultas velhas demais ficam de fora.
 */
async function precosRecentes(rota: Route, totalBlocos: number): Promise<PriceSnapshot[]> {
  const idadeMaxMs = Math.min(7 * 24 * HORA_MS, Math.max(24 * HORA_MS, totalBlocos * rota.checkIntervalHours * HORA_MS * 1.5));
  const desde = new Date(Date.now() - idadeMaxMs);
  const logs = await prisma.searchLog.findMany({
    where: { routeId: rota.id, status: "OK", createdAt: { gte: desde } },
    orderBy: { createdAt: "desc" },
    select: { runId: true, origin: true, destination: true, departureDate: true },
  });
  const chave = (direcao: string, data: Date) => `${direcao}|${paraDataISO(data)}`;
  const ultimaVarredura = new Map<string, string>();
  for (const l of logs) {
    const direcao = l.origin === rota.origin ? "OUTBOUND" : "INBOUND";
    const k = chave(direcao, l.departureDate);
    if (!ultimaVarredura.has(k)) ultimaVarredura.set(k, l.runId);
  }
  const runIds = [...new Set(ultimaVarredura.values())];
  if (runIds.length === 0) return [];
  const snaps = await prisma.priceSnapshot.findMany({
    where: { routeId: rota.id, runId: { in: runIds }, priceMiles: { not: null } },
  });
  return snaps.filter((s) => ultimaVarredura.get(chave(s.direction, s.departureDate)) === s.runId);
}

/** Depois que todas as consultas da varredura terminam: calcula as opções e dispara alertas. */
export async function processarAvaliacao(job: Job<DadosAvaliacao>): Promise<void> {
  const { routeId, runId, totalBlocos = 1 } = job.data;
  const rota = await prisma.route.findUnique({ where: { id: routeId } });
  if (!rota) return;
  const cfg = await lerConfiguracoes();

  const snaps = await precosRecentes(rota, totalBlocos);
  const idas = snaps.filter((s) => s.direction === "OUTBOUND").map(paraTarifa);
  const voltas = snaps.filter((s) => s.direction === "INBOUND").map(paraTarifa);

  const opcoes = montarOportunidades(
    janelaDaRota(rota),
    { directOnly: rota.directOnly, maxStops: rota.maxStops },
    idas,
    voltas,
    { valorMilheiroBrl: Number(cfg.smilesMileCostBrl), taxaPorTrechoBrl: Number(cfg.estimatedTaxBrl) },
  );
  const gatilhos = {
    targetPriceBrl: rota.targetPriceBrl === null ? null : Number(rota.targetPriceBrl),
    targetMiles: rota.targetMiles,
  };
  const candidatas = opcoes.filter((o) => atingiuAlvo(o, gatilhos)).slice(0, config.maxAlertasPorVarredura);
  console.log(`[avaliacao] ${rota.origin}-${rota.destination} varredura ${runId}: ${opcoes.length} opções, ${candidatas.length} no alvo`);

  const programas = (await prisma.fixedChartProgram.findMany({ where: { isActive: true } })).map((p) => ({
    nome: p.name,
    milhasFixas: p.flatMiles,
    faixas: (Array.isArray(p.bands) ? p.bands : []) as unknown as FaixaDistancia[],
    milheiroBrl: p.mileCostBrl === null ? null : Number(p.mileCostBrl),
  }));
  const agora = new Date();
  for (const o of candidatas) {
    const hash = createHash("sha256").update(chaveOportunidade(routeId, o)).digest("hex");
    const ultimo = await prisma.alertSent.findFirst({
      where: { routeId, fingerprintHash: hash, channel: "TELEGRAM" },
      orderBy: { sentAt: "desc" },
    });
    const anterior = ultimo ? { precoBrl: Number(ultimo.sentPriceBrl), enviadoEm: ultimo.sentAt } : null;
    if (!deveAlertar(o, anterior, cfg.alertCooldownHours, agora)) continue;

    const trechos = [{ origem: o.ida.origin, destino: o.ida.destination }];
    if (o.volta) trechos.push({ origem: o.volta.origin, destino: o.volta.destination });
    const extras = comparativoTabelaFixa(programas, trechos, Number(cfg.estimatedTaxBrl), o.equivalenteBrl);
    const enviou = await notificarTelegram(mensagemOportunidade(o, rota.adults, extras));
    if (enviou) {
      await prisma.alertSent.create({
        data: { routeId, fingerprintHash: hash, sentPriceBrl: o.equivalenteBrl, channel: "TELEGRAM" },
      });
    }
  }
}
