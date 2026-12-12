import { Queue } from "bullmq";
import { Redis } from "ioredis";

const global = globalThis as unknown as { filas?: { agendador: Queue; busca: Queue } };

function criar() {
  const connection = new Redis(process.env.REDIS_URL ?? "redis://localhost:6379", { maxRetriesPerRequest: null });
  return { agendador: new Queue("agendador", { connection }), busca: new Queue("busca", { connection }) };
}

export function filas() {
  global.filas ??= criar();
  return global.filas;
}
