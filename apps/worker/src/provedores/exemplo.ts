import type { TarifaVoo, Trecho } from "@cacamilhas/core";
import type { FlightProvider, ResultadoBusca } from "./tipos.js";

/**
 * Provedor de exemplo: devolve preços inventados e determinísticos.
 * Serve para testar o fluxo inteiro (fila, cálculo, alerta) sem consultar a Smiles.
 * Com EXEMPLO_BLOQUEAR=1 simula um bloqueio HTTP 403.
 */
export class ExemploProvider implements FlightProvider {
  readonly nome = "SMILES" as const;

  async buscar(trecho: Trecho): Promise<ResultadoBusca> {
    if (process.env.EXEMPLO_BLOQUEAR === "1") return { tipo: "bloqueio", motivo: "HTTP 403", httpStatus: 403 };
    const dia = Number(trecho.date.slice(8, 10));
    const tarifas: TarifaVoo[] = [0, 1].map((i) => ({
      origin: trecho.origin,
      destination: trecho.destination,
      date: trecho.date,
      departureAt: `${trecho.date}T0${6 + i * 3}:00:00`,
      flightNumber: `G3${1000 + dia * 10 + i}`,
      stops: i,
      durationMinutes: 180 + i * 120,
      miles: 9000 + ((dia * 1337) % 11) * 1000 - i * 1500,
      fareType: "SMILES_CLUB",
    }));
    return { tipo: "ok", tarifas, httpStatus: 200 };
  }

  async fechar(): Promise<void> {}
}
