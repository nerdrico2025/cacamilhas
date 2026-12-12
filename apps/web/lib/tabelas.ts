import type { FaixaDistancia, ProgramaTabelaFixa } from "@cacamilhas/core";
import type { FixedChartProgram } from "@prisma/client";
import { prisma } from "./db";

export function faixasDe(p: FixedChartProgram): FaixaDistancia[] {
  return Array.isArray(p.bands) ? (p.bands as unknown as FaixaDistancia[]) : [];
}

export function paraPrograma(p: FixedChartProgram): ProgramaTabelaFixa {
  return {
    nome: p.name,
    milhasFixas: p.flatMiles,
    faixas: faixasDe(p),
    milheiroBrl: p.mileCostBrl === null ? null : Number(p.mileCostBrl),
  };
}

export function listarProgramas(somenteAtivos = false) {
  return prisma.fixedChartProgram.findMany({ where: somenteAtivos ? { isActive: true } : {}, orderBy: { name: "asc" } });
}
