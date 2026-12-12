import { diferencaDias, diaDaSemana } from "./datas.js";
import { arredondar, custoEquivalente } from "./milheiro.js";
import type { DataISO, FiltrosRota, JanelaRota, TarifaVoo } from "./tipos.js";

export interface Oportunidade {
  ida: TarifaVoo;
  volta: TarifaVoo | null;
  milhas: number;
  taxaBrl: number;
  equivalenteBrl: number;
}

export interface ParametrosPreco {
  valorMilheiroBrl: number;
  /** Taxa de embarque estimada por trecho. */
  taxaPorTrechoBrl: number;
}

export function passaFiltros(t: TarifaVoo, f: FiltrosRota): boolean {
  if (f.directOnly && t.stops > 0) return false;
  if (f.maxStops !== null && t.stops > f.maxStops) return false;
  return true;
}

function maisBaratoPorData(tarifas: TarifaVoo[], f: FiltrosRota): Map<DataISO, TarifaVoo> {
  const m = new Map<DataISO, TarifaVoo>();
  for (const t of tarifas) {
    if (!passaFiltros(t, f)) continue;
    const atual = m.get(t.date);
    if (!atual || t.miles < atual.miles) m.set(t.date, t);
  }
  return m;
}

/**
 * Monta as melhores opções da varredura: uma por data (somente ida)
 * ou uma por par ida/volta que respeita a duração da estadia.
 * Resultado ordenado do menor custo equivalente para o maior.
 */
export function montarOportunidades(
  janela: JanelaRota,
  filtros: FiltrosRota,
  idas: TarifaVoo[],
  voltas: TarifaVoo[],
  preco: ParametrosPreco,
): Oportunidade[] {
  const melhoresIdas = maisBaratoPorData(idas, filtros);
  const out: Oportunidade[] = [];

  if (janela.tripType === "ONE_WAY") {
    for (const ida of melhoresIdas.values()) {
      const taxa = preco.taxaPorTrechoBrl;
      out.push({
        ida,
        volta: null,
        milhas: ida.miles,
        taxaBrl: taxa,
        equivalenteBrl: custoEquivalente(ida.miles, preco.valorMilheiroBrl, taxa),
      });
    }
  } else {
    const melhoresVoltas = maisBaratoPorData(voltas, filtros);
    const min = janela.minDays ?? 1;
    const max = janela.maxDays ?? min;
    for (const ida of melhoresIdas.values()) {
      for (const volta of melhoresVoltas.values()) {
        const estadia = diferencaDias(ida.date, volta.date);
        if (estadia < min || estadia > max) continue;
        if (janela.returnWeekdays.length > 0 && !janela.returnWeekdays.includes(diaDaSemana(volta.date))) continue;
        const milhas = ida.miles + volta.miles;
        const taxa = arredondar(preco.taxaPorTrechoBrl * 2);
        out.push({
          ida,
          volta,
          milhas,
          taxaBrl: taxa,
          equivalenteBrl: custoEquivalente(milhas, preco.valorMilheiroBrl, taxa),
        });
      }
    }
  }
  return out.sort((a, b) => a.equivalenteBrl - b.equivalenteBrl || a.ida.date.localeCompare(b.ida.date));
}

export interface Gatilhos {
  targetPriceBrl: number | null;
  targetMiles: number | null;
}

/** Preço-alvo: custo equivalente abaixo de R$ X ou milhas abaixo de Y. */
export function atingiuAlvo(o: Oportunidade, g: Gatilhos): boolean {
  if (g.targetPriceBrl !== null && o.equivalenteBrl <= g.targetPriceBrl) return true;
  if (g.targetMiles !== null && o.milhas <= g.targetMiles) return true;
  return false;
}

/** Identifica a combinação exata (datas + voos) para o anti-spam. */
export function chaveOportunidade(routeId: string, o: Oportunidade): string {
  const parte = (t: TarifaVoo) => `${t.origin}-${t.destination}-${t.date}-${t.flightNumber ?? "?"}`;
  return [routeId, parte(o.ida), o.volta ? parte(o.volta) : "so-ida"].join("|");
}

/**
 * Cooldown: não reenviar a mesma combinação dentro da janela,
 * a não ser que o preço tenha caído em relação ao último alerta.
 */
export function deveAlertar(
  o: Oportunidade,
  ultimoEnvio: { precoBrl: number; enviadoEm: Date } | null,
  cooldownHoras: number,
  agora: Date,
): boolean {
  if (!ultimoEnvio) return true;
  const dentroDoCooldown = agora.getTime() - ultimoEnvio.enviadoEm.getTime() < cooldownHoras * 3600_000;
  if (!dentroDoCooldown) return true;
  return o.equivalenteBrl < ultimoEnvio.precoBrl;
}
