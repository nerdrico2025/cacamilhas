import { createHash } from "node:crypto";
import {
  atingiuAlvo,
  chaveOportunidade,
  deveAlertar,
  mensagemOportunidade,
  montarOportunidades,
  paraDataISO,
  type TarifaVoo,
} from "@cacamilhas/core";
import type { Job } from "bullmq";
import type { PriceSnapshot } from "@prisma/client";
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

/** Depois que todas as consultas da varredura terminam: calcula as opções e dispara alertas. */
export async function processarAvaliacao(job: Job<DadosAvaliacao>): Promise<void> {
  const { routeId, runId } = job.data;
  const rota = await prisma.route.findUnique({ where: { id: routeId } });
  if (!rota) return;
  const cfg = await lerConfiguracoes();

  const snaps = await prisma.priceSnapshot.findMany({ where: { routeId, runId, priceMiles: { not: null } } });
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

  const agora = new Date();
  for (const o of candidatas) {
    const hash = createHash("sha256").update(chaveOportunidade(routeId, o)).digest("hex");
    const ultimo = await prisma.alertSent.findFirst({
      where: { routeId, fingerprintHash: hash, channel: "TELEGRAM" },
      orderBy: { sentAt: "desc" },
    });
    const anterior = ultimo ? { precoBrl: Number(ultimo.sentPriceBrl), enviadoEm: ultimo.sentAt } : null;
    if (!deveAlertar(o, anterior, cfg.alertCooldownHours, agora)) continue;

    const enviou = await notificarTelegram(mensagemOportunidade(o, rota.adults));
    if (enviou) {
      await prisma.alertSent.create({
        data: { routeId, fingerprintHash: hash, sentPriceBrl: o.equivalenteBrl, channel: "TELEGRAM" },
      });
    }
  }
}
