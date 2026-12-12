import type { DataISO, JanelaRota, Trecho } from "./tipos.js";

const DIA_MS = 24 * 60 * 60 * 1000;

export function paraDataISO(d: Date): DataISO {
  return d.toISOString().slice(0, 10);
}

export function deDataISO(s: DataISO): Date {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function somarDias(s: DataISO, dias: number): DataISO {
  return paraDataISO(new Date(deDataISO(s).getTime() + dias * DIA_MS));
}

export function diferencaDias(de: DataISO, ate: DataISO): number {
  return Math.round((deDataISO(ate).getTime() - deDataISO(de).getTime()) / DIA_MS);
}

export function diaDaSemana(s: DataISO): number {
  return deDataISO(s).getUTCDay();
}

function diasEntre(inicio: DataISO, fim: DataISO): DataISO[] {
  const out: DataISO[] = [];
  for (let d = inicio; d <= fim; d = somarDias(d, 1)) out.push(d);
  return out;
}

function permitido(d: DataISO, dias: number[]): boolean {
  return dias.length === 0 || dias.includes(diaDaSemana(d));
}

/**
 * Lista as consultas de somente ida necessárias para cobrir a janela.
 * Ida e volta vira duas listas de somente ida (ida e volta separadas),
 * o que custa N + M consultas em vez de N × M.
 * Datas no passado (antes de `hoje`) são ignoradas.
 */
export function trechosDaJanela(j: JanelaRota, hoje: DataISO): Trecho[] {
  const inicio = j.dateStart < hoje ? hoje : j.dateStart;
  if (inicio > j.dateEnd) return [];
  const idas = diasEntre(inicio, j.dateEnd).filter((d) => permitido(d, j.outboundWeekdays));
  const trechos: Trecho[] = idas.map((date) => ({
    direction: "OUTBOUND",
    origin: j.origin,
    destination: j.destination,
    date,
  }));
  if (j.tripType === "ONE_WAY") return trechos;

  const min = j.minDays ?? 1;
  const max = j.maxDays ?? min;
  const voltas = new Set<DataISO>();
  for (const ida of idas) {
    for (let n = min; n <= max; n++) {
      const volta = somarDias(ida, n);
      if (permitido(volta, j.returnWeekdays)) voltas.add(volta);
    }
  }
  for (const date of [...voltas].sort()) {
    trechos.push({ direction: "INBOUND", origin: j.destination, destination: j.origin, date });
  }
  return trechos;
}

/**
 * Divide a janela em blocos que cabem em uma varredura (no máximo `max` consultas),
 * das datas mais próximas para as mais distantes, misturando idas e voltas.
 * Cada varredura usa o bloco seguinte (`rodada`), então janelas grandes são cobertas aos poucos.
 * A avaliação junta os preços mais recentes de cada data, mesmo vindos de varreduras diferentes.
 */
export function blocosDaJanela(j: JanelaRota, hoje: DataISO, max: number): Trecho[][] {
  const todos = [...trechosDaJanela(j, hoje)].sort((x, y) =>
    x.date === y.date ? (x.direction === "OUTBOUND" ? -1 : 1) : x.date < y.date ? -1 : 1,
  );
  const tamanho = Math.max(1, max);
  const blocos: Trecho[][] = [];
  for (let i = 0; i < todos.length; i += tamanho) blocos.push(todos.slice(i, i + tamanho));
  return blocos;
}

/** Consultas de uma varredura: o bloco da vez e quantas consultas a janela inteira tem. */
export function trechosDaVarredura(
  j: JanelaRota,
  hoje: DataISO,
  max: number,
  rodada: number,
): { trechos: Trecho[]; bloco: number; totalBlocos: number } {
  const blocos = blocosDaJanela(j, hoje, max);
  if (blocos.length === 0) return { trechos: [], bloco: 0, totalBlocos: 0 };
  const bloco = ((rodada % blocos.length) + blocos.length) % blocos.length;
  return { trechos: blocos[bloco], bloco, totalBlocos: blocos.length };
}

/** Limita o número de consultas por varredura, mantendo as datas mais próximas. */
export function limitarTrechos(trechos: Trecho[], max: number): { trechos: Trecho[]; cortados: number } {
  if (trechos.length <= max) return { trechos, cortados: 0 };
  return { trechos: trechos.slice(0, max), cortados: trechos.length - max };
}
