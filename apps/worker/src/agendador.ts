import { randomUUID } from "node:crypto";
import { paraDataISO, trechosDaVarredura, type Trecho } from "@cacamilhas/core";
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
  /** Em quantas varreduras a janela inteira é coberta (janelas grandes são feitas em blocos). */
  totalBlocos?: number;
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
  // Janelas maiores que uma varredura são cobertas em blocos: cada varredura pega o bloco seguinte.
  const rodada = (await prisma.searchLog.groupBy({ by: ["runId"], where: { routeId: rota.id } })).length;
  const { trechos, bloco, totalBlocos } = trechosDaVarredura(
    janelaDaRota(rota),
    paraDataISO(new Date()),
    config.maxConsultasPorVarredura,
    rodada,
  );
  await prisma.route.update({ where: { id: rota.id }, data: { lastCheckedAt: new Date() } });
  if (trechos.length === 0) {
    console.log(`[agendador] rota ${rota.id} sem datas futuras na janela`);
    return null;
  }
  if (totalBlocos > 1) {
    console.log(`[agendador] rota ${rota.id}: janela grande, varrendo o bloco ${bloco + 1} de ${totalBlocos} (MAX_SEARCHES_PER_RUN=${config.maxConsultasPorVarredura})`);
  }
  const runId = randomUUID();
  await fluxos.add({
    name: "avaliar",
    queueName: FILA_AVALIACAO,
    data: { routeId: rota.id, runId, totalBlocos } satisfies DadosAvaliacao,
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
