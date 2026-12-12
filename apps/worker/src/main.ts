import { Worker } from "bullmq";
import { processarAvaliacao } from "./avaliacao.js";
import { varrerRotaAgora, verificarRotas } from "./agendador.js";
import { processarBusca } from "./busca.js";
import { config } from "./config.js";
import { prisma } from "./db.js";
import { FILA_AGENDADOR, FILA_AVALIACAO, FILA_BUSCA, conexao, filaAgendador, novaConexao } from "./filas.js";
import { sincronizarPausa } from "./pausa.js";
import { ExemploProvider } from "./provedores/exemplo.js";
import { SmilesProvider } from "./provedores/smiles.js";
import type { FlightProvider } from "./provedores/tipos.js";

async function main() {
  const provedor: FlightProvider =
    config.provider === "exemplo" ? new ExemploProvider() : new SmilesProvider(config.timeoutBuscaMs);
  console.log(`[worker] provedor: ${config.provider}; no máximo 1 consulta a cada ${config.intervaloMinimoMs / 1000}s (+ até ${config.esperaAleatoriaMs / 1000}s)`);

  await sincronizarPausa();
  await filaAgendador.upsertJobScheduler(
    "verificar-rotas",
    { every: config.agendadorMs },
    { name: "verificar-rotas", opts: { removeOnComplete: 50, removeOnFail: 50 } },
  );

  const agendador = new Worker(
    FILA_AGENDADOR,
    async (job) => {
      if (job.name === "varrer-rota") await varrerRotaAgora(job.data.routeId as string);
      else await verificarRotas();
    },
    { connection: novaConexao(), concurrency: 1 },
  );

  // Uma consulta por vez e no máximo uma por intervalo mínimo.
  const busca = new Worker(FILA_BUSCA, processarBusca(provedor), {
    connection: novaConexao(),
    concurrency: 1,
    limiter: { max: 1, duration: config.intervaloMinimoMs },
  });

  const avaliacao = new Worker(FILA_AVALIACAO, processarAvaliacao, { connection: novaConexao(), concurrency: 1 });

  for (const w of [agendador, busca, avaliacao]) {
    w.on("failed", (job, err) => console.error(`[${w.name}] job ${job?.id} falhou: ${err.message}`));
  }

  const encerrar = async () => {
    console.log("[worker] encerrando…");
    await Promise.allSettled([agendador.close(), busca.close(), avaliacao.close()]);
    await provedor.fechar();
    await prisma.$disconnect();
    await conexao.quit();
    process.exit(0);
  };
  process.on("SIGTERM", encerrar);
  process.on("SIGINT", encerrar);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
