import { setTimeout as esperar } from "node:timers/promises";
import { custoEquivalente, deDataISO, linkBuscaSmiles } from "@cacamilhas/core";
import { UnrecoverableError, type Job } from "bullmq";
import type { DadosBusca } from "./agendador.js";
import { config } from "./config.js";
import { lerConfiguracoes, prisma } from "./db.js";
import { pausarColetor } from "./pausa.js";
import type { FlightProvider } from "./provedores/tipos.js";

export function processarBusca(provedor: FlightProvider) {
  return async (job: Job<DadosBusca>) => {
    const { routeId, runId, trecho, adultos } = job.data;

    const cfg = await lerConfiguracoes();
    if (cfg.collectorPaused) throw new UnrecoverableError("coletor pausado");

    // Ritmo moderado: além do limite da fila, uma espera aleatória antes de cada consulta.
    await esperar(Math.floor(Math.random() * config.esperaAleatoriaMs));

    const inicio = Date.now();
    const r = await provedor.buscar(trecho, adultos);
    const durationMs = Date.now() - inicio;
    const base = {
      routeId,
      runId,
      provider: provedor.nome,
      origin: trecho.origin,
      destination: trecho.destination,
      departureDate: deDataISO(trecho.date),
      httpStatus: r.httpStatus,
      durationMs,
    };

    if (r.tipo === "bloqueio") {
      await prisma.searchLog.create({ data: { ...base, status: "BLOCKED", message: r.motivo } });
      await pausarColetor(r.motivo);
      throw new UnrecoverableError(`bloqueio: ${r.motivo}`);
    }
    if (r.tipo === "erro") {
      await prisma.searchLog.create({ data: { ...base, status: "ERROR", message: r.motivo } });
      throw new Error(r.motivo);
    }

    const valorMilheiro = Number(cfg.smilesMileCostBrl);
    const taxa = Number(cfg.estimatedTaxBrl);
    await prisma.$transaction([
      prisma.priceSnapshot.createMany({
        data: r.tarifas.map((t) => ({
          routeId,
          runId,
          direction: trecho.direction,
          provider: provedor.nome,
          origin: t.origin,
          destination: t.destination,
          departureDate: deDataISO(t.date),
          departureAt: t.departureAt ? new Date(`${t.departureAt.slice(0, 19)}-03:00`) : null,
          flightNumber: t.flightNumber,
          priceMiles: t.miles,
          taxBrl: taxa,
          equivalentBrl: custoEquivalente(t.miles, valorMilheiro, taxa),
          stops: t.stops,
          durationMinutes: t.durationMinutes,
          deepLink: linkBuscaSmiles({ ...trecho, adults: adultos }),
        })),
      }),
      prisma.searchLog.create({ data: { ...base, status: "OK", flightsFound: r.tarifas.length } }),
    ]);
    console.log(`[busca] ${trecho.origin}-${trecho.destination} ${trecho.date}: ${r.tarifas.length} voos`);
  };
}
