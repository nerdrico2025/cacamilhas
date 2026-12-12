/** Data no formato YYYY-MM-DD (sem fuso). */
export type DataISO = string;

export type TipoViagem = "ONE_WAY" | "ROUND_TRIP";

/** Uma consulta de somente ida que o coletor vai fazer. */
export interface Trecho {
  direction: "OUTBOUND" | "INBOUND";
  origin: string;
  destination: string;
  date: DataISO;
}

/** Tarifa de um voo de somente ida, já normalizada. */
export interface TarifaVoo {
  origin: string;
  destination: string;
  date: DataISO;
  departureAt: string | null;
  flightNumber: string | null;
  stops: number;
  durationMinutes: number | null;
  /** Milhas da tarifa Clube Smiles (ou da tarifa Smiles comum, se não houver Clube). */
  miles: number;
  fareType: string;
}

export interface FiltrosRota {
  directOnly: boolean;
  maxStops: number | null;
}

export interface JanelaRota {
  tripType: TipoViagem;
  origin: string;
  destination: string;
  dateStart: DataISO;
  dateEnd: DataISO;
  minDays: number | null;
  maxDays: number | null;
  outboundWeekdays: number[];
  returnWeekdays: number[];
}
