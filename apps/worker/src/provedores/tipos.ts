import type { TarifaVoo, Trecho } from "@cacamilhas/core";

export type ResultadoBusca =
  | { tipo: "ok"; tarifas: TarifaVoo[]; httpStatus: number | null }
  | { tipo: "bloqueio"; motivo: string; httpStatus: number | null }
  | { tipo: "erro"; motivo: string; httpStatus: number | null };

/** Interface única de coleta (padrão adapter do PRD). */
export interface FlightProvider {
  readonly nome: "SMILES" | "GOL";
  buscar(trecho: Trecho, adultos: number): Promise<ResultadoBusca>;
  fechar(): Promise<void>;
}
