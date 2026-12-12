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

/** Limita o número de consultas por varredura, mantendo as datas mais próximas. */
export function limitarTrechos(trechos: Trecho[], max: number): { trechos: Trecho[]; cortados: number } {
  if (trechos.length <= max) return { trechos, cortados: 0 };
  return { trechos: trechos.slice(0, max), cortados: trechos.length - max };
}
