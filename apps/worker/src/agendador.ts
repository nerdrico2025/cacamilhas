import { randomUUID } from "node:crypto";
import { limitarTrechos, paraDataISO, trechosDaJanela, type Trecho } from "@cacamilhas/core";
import type { Route } from "@prisma/client";
import { config } from "./config.js";
import { lerConfiguracoes, prisma } from "./db.js";
import { FILA_AVALIACAO, FILA_BUSCA, fluxos } from "./filas.js";

export interface DadosBusca {
  routeId: string;
  runId: string;
  trecho: Trecho;
  adultos: number;
}

export interface DadosAvaliacao {
  routeId: string;
  runId: string;
}

export function janelaDaRota(r: Route) {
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

/** Cria uma varredura: uma consulta por trecho e, no fim, a avaliação dos preços. */
export async function criarVarredura(rota: Route): Promise<string | null> {
  const todos = trechosDaJanela(janelaDaRota(rota), paraDataISO(new Date()));
  const { trechos, cortados } = limitarTrechos(todos, config.maxConsultasPorVarredura);
  await prisma.route.update({ where: { id: rota.id }, data: { lastCheckedAt: new Date() } });
  if (trechos.length === 0) {
    console.log(`[agendador] rota ${rota.id} sem datas futuras na janela`);
    return null;
  }
  if (cortados > 0) {
    console.warn(`[agendador] rota ${rota.id}: ${cortados} consultas ficaram de fora (MAX_SEARCHES_PER_RUN=${config.maxConsultasPorVarredura})`);
  }
  const runId = randomUUID();
  await fluxos.add({
    name: "avaliar",
    queueName: FILA_AVALIACAO,
    data: { routeId: rota.id, runId } satisfies DadosAvaliacao,
    opts: { removeOnComplete: 200, removeOnFail: 500 },
    children: trechos.map((trecho) => ({
      name: "buscar",
      queueName: FILA_BUSCA,
      data: { routeId: rota.id, runId, trecho, adultos: rota.adults } satisfies DadosBusca,
      opts: {
        attempts: 2,
        backoff: { type: "fixed", delay: 10 * 60_000 },
        ignoreDependencyOnFailure: true,
        removeOnComplete: 500,
        removeOnFail: 500,
      },
    })),
  });
  console.log(`[agendador] varredura ${runId} da rota ${rota.origin}-${rota.destination}: ${trechos.length} consultas`);
  return runId;
}

/** Olha as rotas ativas e cria varreduras para as que já passaram do intervalo. */
export async function verificarRotas(): Promise<void> {
  const cfg = await lerConfiguracoes();
  if (cfg.collectorPaused) {
    console.log("[agendador] coletor pausado; nenhuma varredura criada");
    return;
  }
  const agora = Date.now();
  const rotas = await prisma.route.findMany({ where: { isActive: true }, orderBy: { lastCheckedAt: { sort: "asc", nulls: "first" } } });
  for (const rota of rotas) {
    const vencida = !rota.lastCheckedAt || agora - rota.lastCheckedAt.getTime() >= rota.checkIntervalHours * 3600_000;
    if (vencida) await criarVarredura(rota);
  }
}

/** Varredura pedida pelo botão "Buscar agora" do painel. */
export async function varrerRotaAgora(routeId: string): Promise<void> {
  const cfg = await lerConfiguracoes();
  if (cfg.collectorPaused) {
    console.log("[agendador] busca manual ignorada: coletor pausado");
    return;
  }
  const rota = await prisma.route.findUnique({ where: { id: routeId } });
  if (rota) await criarVarredura(rota);
}
