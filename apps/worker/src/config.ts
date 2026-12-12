function inteiro(nome: string, padrao: number): number {
  const v = process.env[nome];
  if (!v) return padrao;
  const n = Number(v);
  if (!Number.isFinite(n) || n < 0) throw new Error(`${nome} inválido: ${v}`);
  return n;
}

export const config = {
  redisUrl: process.env.REDIS_URL ?? "redis://localhost:6379",
  telegramToken: process.env.TELEGRAM_BOT_TOKEN ?? "",
  /** Chat padrão; o chat id salvo no painel tem prioridade. */
  telegramChatId: process.env.TELEGRAM_CHAT_ID ?? "",
  /** "smiles" usa o site real; "exemplo" gera preços falsos para testar sem consultar a Smiles. */
  provider: (process.env.FLIGHT_PROVIDER ?? "smiles") as "smiles" | "exemplo",
  /** Intervalo mínimo entre duas consultas à Smiles. */
  intervaloMinimoMs: inteiro("SEARCH_MIN_INTERVAL_MS", 30_000),
  /** Espera extra aleatória somada ao intervalo mínimo. */
  esperaAleatoriaMs: inteiro("SEARCH_JITTER_MS", 15_000),
  /** Máximo de consultas por varredura de rota. */
  maxConsultasPorVarredura: inteiro("MAX_SEARCHES_PER_RUN", 12),
  /** Tempo máximo esperando a resposta da busca. */
  timeoutBuscaMs: inteiro("SEARCH_TIMEOUT_MS", 60_000),
  /** De quanto em quanto tempo o agendador olha as rotas. */
  agendadorMs: inteiro("SCHEDULER_EVERY_MS", 5 * 60_000),
  maxAlertasPorVarredura: inteiro("MAX_ALERTS_PER_RUN", 3),
};
