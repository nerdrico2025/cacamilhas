import { mensagemBloqueio } from "@cacamilhas/core";
import { prisma } from "./db.js";
import { filaBusca } from "./filas.js";
import { notificarTelegram } from "./notificar.js";

/**
 * Pausa o coletor depois de um bloqueio da Smiles.
 * Não há retentativa automática: o coletor só volta quando alguém retomar pelo painel.
 */
export async function pausarColetor(motivo: string): Promise<void> {
  await filaBusca.pause();
  const { count } = await prisma.settings.updateMany({
    where: { id: 1, collectorPaused: false },
    data: { collectorPaused: true, collectorPausedAt: new Date(), collectorPauseReason: motivo },
  });
  console.warn(`[coletor] pausado: ${motivo}`);
  // Avisa só na primeira vez, para não mandar uma mensagem por consulta bloqueada.
  if (count > 0) {
    await notificarTelegram(mensagemBloqueio(motivo)).catch((e) => console.error("[telegram]", e));
  }
}

/** Garante que a fila reflita o estado salvo no banco (útil ao reiniciar o worker). */
export async function sincronizarPausa(): Promise<void> {
  const cfg = await prisma.settings.upsert({ where: { id: 1 }, create: { id: 1 }, update: {} });
  if (cfg.collectorPaused) await filaBusca.pause();
  else await filaBusca.resume();
}
