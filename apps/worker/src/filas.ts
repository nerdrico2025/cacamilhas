import { FlowProducer, Queue } from "bullmq";
import { Redis } from "ioredis";
import { config } from "./config.js";

export const FILA_AGENDADOR = "agendador";
export const FILA_BUSCA = "busca";
export const FILA_AVALIACAO = "avaliacao";

export function novaConexao(): Redis {
  return new Redis(config.redisUrl, { maxRetriesPerRequest: null });
}

export const conexao = novaConexao();
export const filaAgendador = new Queue(FILA_AGENDADOR, { connection: conexao });
export const filaBusca = new Queue(FILA_BUSCA, { connection: conexao });
export const fluxos = new FlowProducer({ connection: conexao });
