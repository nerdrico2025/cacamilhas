import { deDataISO } from "./datas.js";
import type { DataISO, TarifaVoo } from "./tipos.js";

/** Trecho do endereço da API interna de busca que a página da Smiles chama. */
export const SMILES_SEARCH_URL_PART = "/v1/airlines/search";

/** Link da busca da Smiles já preenchida (somente ida). */
export function linkBuscaSmiles(p: { origin: string; destination: string; date: DataISO; adults?: number }): string {
  // A Smiles recebe a data como epoch em ms. Meio-dia UTC evita virar o dia no fuso de Brasília.
  const epoch = deDataISO(p.date).getTime() + 12 * 60 * 60 * 1000;
  const q = new URLSearchParams({
    adults: String(p.adults ?? 1),
    cabin: "ALL",
    children: "0",
    departureDate: String(epoch),
    infants: "0",
    isFlexibleDateChecked: "false",
    tripType: "2",
    originAirportCode: p.origin,
    destinationAirportCode: p.destination,
    segments: "1",
    searchType: "g3",
    isElegible: "false",
    originAirportIsAny: "false",
    destinationAirportIsAny: "false",
  });
  return `https://www.smiles.com.br/mfe/emissao-passagem/?${q.toString()}`;
}

export type ClassificacaoResposta =
  | { tipo: "ok" }
  | { tipo: "bloqueio"; motivo: string }
  | { tipo: "erro"; motivo: string };

const SINAIS_DE_BLOQUEIO = [
  /captcha/i,
  /access denied/i,
  /request unsuccessful/i,
  /bot manager/i,
  /are you a robot/i,
  /you don't have permission to access/i,
];

/**
 * Decide se uma resposta da Smiles é um bloqueio.
 * 403, 406 e 429 e páginas de desafio/captcha contam como bloqueio:
 * nesses casos o coletor para, em vez de insistir.
 */
export function classificarResposta(httpStatus: number | null, corpo: string): ClassificacaoResposta {
  if (httpStatus === 403 || httpStatus === 406 || httpStatus === 429) {
    return { tipo: "bloqueio", motivo: `HTTP ${httpStatus}` };
  }
  const trecho = corpo.slice(0, 20_000);
  for (const sinal of SINAIS_DE_BLOQUEIO) {
    if (sinal.test(trecho)) return { tipo: "bloqueio", motivo: `página de desafio (${sinal.source})` };
  }
  if (httpStatus === null) return { tipo: "erro", motivo: "sem resposta" };
  if (httpStatus >= 400) return { tipo: "erro", motivo: `HTTP ${httpStatus}` };
  return { tipo: "ok" };
}

type Json = Record<string, unknown>;

function obj(v: unknown): Json | null {
  return v && typeof v === "object" && !Array.isArray(v) ? (v as Json) : null;
}

function num(v: unknown): number | null {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string" && v.trim() !== "" && Number.isFinite(Number(v))) return Number(v);
  return null;
}

function str(v: unknown): string | null {
  return typeof v === "string" && v.length > 0 ? v : null;
}

/** Procura listas de voos (flightList) em qualquer nível do JSON. */
function coletarVoos(raiz: unknown): Json[] {
  const out: Json[] = [];
  const visitar = (v: unknown, prof: number) => {
    if (prof > 8 || v === null || typeof v !== "object") return;
    if (Array.isArray(v)) {
      for (const item of v) visitar(item, prof + 1);
      return;
    }
    for (const [k, filho] of Object.entries(v as Json)) {
      if (k === "flightList" && Array.isArray(filho)) {
        for (const f of filho) {
          const o = obj(f);
          if (o) out.push(o);
        }
      } else {
        visitar(filho, prof + 1);
      }
    }
  };
  visitar(raiz, 0);
  return out;
}

function tarifas(voo: Json): { type: string; miles: number }[] {
  const listas = [voo.fareList, voo.fareOptions].filter(Array.isArray) as unknown[][];
  const out: { type: string; miles: number }[] = [];
  for (const lista of listas) {
    for (const f of lista) {
      const o = obj(f);
      if (!o) continue;
      const type = str(o.type) ?? "";
      const miles = num(o.miles);
      if (miles !== null && miles > 0) out.push({ type, miles });
    }
  }
  return out;
}

/** Escolhe a tarifa Clube Smiles; se não houver, a tarifa Smiles só em milhas. */
function melhorTarifa(lista: { type: string; miles: number }[]): { type: string; miles: number } | null {
  const soMilhas = lista.filter((f) => !/MONEY/i.test(f.type));
  const clube = soMilhas.filter((f) => /CLUB/i.test(f.type));
  const candidatas = clube.length > 0 ? clube : soMilhas;
  if (candidatas.length === 0) return null;
  return candidatas.reduce((a, b) => (b.miles < a.miles ? b : a));
}

function duracaoMinutos(voo: Json): number | null {
  const d = obj(voo.duration);
  if (d) {
    const h = num(d.hours) ?? 0;
    const m = num(d.minutes) ?? 0;
    if (h > 0 || m > 0) return h * 60 + m;
  }
  const saida = str(obj(voo.departure)?.date);
  const chegada = str(obj(voo.arrival)?.date);
  if (saida && chegada) {
    const diff = (Date.parse(chegada) - Date.parse(saida)) / 60000;
    if (Number.isFinite(diff) && diff > 0) return Math.round(diff);
  }
  return null;
}

function numeroVoo(voo: Json): string | null {
  const pernas = Array.isArray(voo.legList) ? voo.legList : [];
  const numeros = pernas
    .map((l) => {
      const o = obj(l);
      if (!o) return null;
      const n = str(o.flightNumber) ?? (num(o.flightNumber) !== null ? String(o.flightNumber) : null);
      const cia = str(obj(o.marketingAirline)?.code) ?? str(obj(o.operationAirline)?.code) ?? "";
      return n ? `${cia}${n}` : null;
    })
    .filter((x): x is string => x !== null);
  return numeros.length > 0 ? numeros.join("/") : str(voo.uid);
}

/**
 * Lê o JSON da busca da Smiles e devolve uma tarifa por voo.
 * O formato não é documentado: o parser é tolerante e ignora voos sem tarifa em milhas.
 */
export function lerBuscaSmiles(
  json: unknown,
  trecho: { origin: string; destination: string; date: DataISO },
): TarifaVoo[] {
  const out: TarifaVoo[] = [];
  for (const voo of coletarVoos(json)) {
    const tarifa = melhorTarifa(tarifas(voo));
    if (!tarifa) continue;
    const pernas = Array.isArray(voo.legList) ? voo.legList.length : 0;
    const stops = num(voo.stops) ?? Math.max(0, pernas - 1);
    out.push({
      origin: str(obj(obj(voo.departure)?.airport)?.code) ?? trecho.origin,
      destination: str(obj(obj(voo.arrival)?.airport)?.code) ?? trecho.destination,
      date: trecho.date,
      departureAt: str(obj(voo.departure)?.date),
      flightNumber: numeroVoo(voo),
      stops,
      durationMinutes: duracaoMinutos(voo),
      miles: tarifa.miles,
      fareType: tarifa.type,
    });
  }
  return out;
}
