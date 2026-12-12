import { distanciaMilhas } from "./aeroportos.js";
import { diaDaSemana } from "./datas.js";
import { custoEquivalente, formatarBrl, formatarMilhas } from "./milheiro.js";
import type { DataISO, TarifaVoo } from "./tipos.js";

export interface FaixaDistancia {
  /** Distância máxima do trecho, em milhas terrestres. */
  ateMilhasVoadas: number;
  milhas: number;
}

export interface ProgramaTabelaFixa {
  nome: string;
  /** Preço único por trecho (ex.: AAdvantage na GOL). */
  milhasFixas: number | null;
  /** Preço por distância (ex.: Flying Club na LATAM). Usado quando milhasFixas é null. */
  faixas: FaixaDistancia[];
  /** Quanto você paga por 1.000 milhas/pontos desse programa. */
  milheiroBrl: number | null;
}

export interface CustoTabela {
  milhas: number;
  /** null quando o milheiro do programa ainda não foi informado. */
  equivalenteBrl: number | null;
  distancia: number | null;
  regra: string;
}

/** Custo de um trecho (somente ida) pela tabela fixa do programa. */
export function custoPelaTabela(p: ProgramaTabelaFixa, origem: string, destino: string, taxaBrl: number): CustoTabela | null {
  let milhas: number;
  let regra: string;
  const distancia = distanciaMilhas(origem, destino);
  if (p.milhasFixas !== null) {
    milhas = p.milhasFixas;
    regra = "preço único por trecho";
  } else {
    if (distancia === null) return null;
    const faixa = [...p.faixas].sort((a, b) => a.ateMilhasVoadas - b.ateMilhasVoadas).find((f) => distancia <= f.ateMilhasVoadas);
    if (!faixa) return null;
    milhas = faixa.milhas;
    regra = `faixa até ${faixa.ateMilhasVoadas} milhas voadas (trecho de ~${distancia})`;
  }
  return {
    milhas,
    equivalenteBrl: p.milheiroBrl === null ? null : custoEquivalente(milhas, p.milheiroBrl, taxaBrl),
    distancia,
    regra,
  };
}

export interface DataSugerida {
  date: DataISO;
  milhasSmiles: number;
  motivos: string[];
  pontuacao: number;
}

const DIAS_BONS = new Set([2, 3, 6]); // terça, quarta e sábado
const NOMES = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];

/**
 * Estimativa das datas com mais chance de assento de tabela fixa.
 * Pista principal: datas em que a Smiles está bem abaixo da média da janela
 * (sinal de que a companhia abriu tarifas baratas). Pista secundária: dia da semana.
 * É uma heurística, não um dado de disponibilidade.
 */
export function datasSugeridas(tarifas: TarifaVoo[], quantas = 3): DataSugerida[] {
  const porData = new Map<DataISO, number>();
  for (const t of tarifas) {
    const atual = porData.get(t.date);
    if (atual === undefined || t.miles < atual) porData.set(t.date, t.miles);
  }
  if (porData.size === 0) return [];
  const valores = [...porData.values()];
  const media = valores.reduce((a, b) => a + b, 0) / valores.length;

  const lista: DataSugerida[] = [...porData.entries()].map(([date, milhas]) => {
    const motivos: string[] = [];
    const abaixo = media > 0 ? Math.round(((media - milhas) / media) * 100) : 0;
    let pontuacao = abaixo;
    if (abaixo >= 5) motivos.push(`Smiles ${abaixo}% abaixo da média da janela`);
    if (milhas === Math.min(...valores)) motivos.push("menor preço da Smiles na janela");
    const dia = diaDaSemana(date);
    if (DIAS_BONS.has(dia)) {
      pontuacao += 5;
      motivos.push(`${NOMES[dia]}, dia de menor procura`);
    }
    return { date, milhasSmiles: milhas, motivos, pontuacao };
  });
  return lista
    .filter((d) => d.motivos.length > 0)
    .sort((a, b) => b.pontuacao - a.pontuacao || a.date.localeCompare(b.date))
    .slice(0, quantas);
}

/**
 * Linhas extras do alerta: programas de tabela fixa que sairiam mais baratos que a Smiles.
 */
export function comparativoTabelaFixa(
  programas: ProgramaTabelaFixa[],
  trechos: { origem: string; destino: string }[],
  taxaPorTrechoBrl: number,
  equivalenteSmilesBrl: number,
): string[] {
  const linhas: string[] = [];
  for (const p of programas) {
    if (p.milheiroBrl === null) continue;
    let milhas = 0;
    let total = 0;
    let ok = true;
    for (const t of trechos) {
      const c = custoPelaTabela(p, t.origem, t.destino, taxaPorTrechoBrl);
      if (!c || c.equivalenteBrl === null) { ok = false; break; }
      milhas += c.milhas;
      total += c.equivalenteBrl;
    }
    if (ok && total < equivalenteSmilesBrl) {
      linhas.push(
        `💡 Pela tabela fixa ${p.nome}: ${formatarMilhas(milhas)} ≈ ${formatarBrl(total)}, se houver assento. Veja o passo a passo no painel.`,
      );
    }
  }
  return linhas;
}
