"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { filas } from "@/lib/filas";

const IATA = /^[A-Z]{3}$/;

const ROTULOS: Record<string, string> = {
  minDays: "estadia mínima",
  maxDays: "estadia máxima",
  maxStops: "máximo de paradas",
  adults: "adultos",
  targetPriceBrl: "alvo em reais",
  targetMiles: "alvo em milhas",
  checkIntervalHours: "intervalo",
  smilesMileCostBrl: "valor do milheiro",
  estimatedTaxBrl: "taxa estimada",
  mileCostBrl: "milheiro do programa",
  flatMiles: "milhas por trecho",
  alertCooldownHours: "cooldown",
};

function texto(f: FormData, k: string): string {
  return String(f.get(k) ?? "").trim();
}

function inteiroOpcional(f: FormData, k: string): number | null {
  const v = texto(f, k);
  if (v === "") return null;
  const n = Number(v);
  if (!Number.isInteger(n) || n < 0) throw new Error(`Valor inválido em ${ROTULOS[k] ?? k}.`);
  return n;
}

function decimalOpcional(f: FormData, k: string): number | null {
  const v = texto(f, k).replace(",", ".");
  if (v === "") return null;
  const n = Number(v);
  if (!Number.isFinite(n) || n < 0) throw new Error(`Valor inválido em ${ROTULOS[k] ?? k}.`);
  return n;
}

function dias(f: FormData, k: string): number[] {
  return f.getAll(k).map(Number).filter((n) => Number.isInteger(n) && n >= 0 && n <= 6);
}

export interface EstadoForm {
  erro: string | null;
}

export async function criarRota(_: EstadoForm, f: FormData): Promise<EstadoForm> {
  try {
    await gravarRota(f);
  } catch (e) {
    return { erro: (e as Error).message };
  }
  revalidatePath("/");
  redirect("/");
}

async function gravarRota(f: FormData) {
  const origin = texto(f, "origin").toUpperCase();
  const destination = texto(f, "destination").toUpperCase();
  if (!IATA.test(origin) || !IATA.test(destination)) throw new Error("Escolha a origem e o destino na lista (busque pela cidade ou pela sigla, como GIG e REC).");
  if (origin === destination) throw new Error("Origem e destino precisam ser diferentes.");
  const tripType = texto(f, "tripType") === "ROUND_TRIP" ? "ROUND_TRIP" : "ONE_WAY";
  const dateStart = texto(f, "dateStart");
  const dateEnd = texto(f, "dateEnd");
  if (!dateStart || !dateEnd) throw new Error("Informe o início e o fim da janela de ida.");
  if (dateEnd < dateStart) throw new Error("O fim da janela precisa ser depois do início.");
  const minDays = inteiroOpcional(f, "minDays");
  const maxDays = inteiroOpcional(f, "maxDays");
  if (tripType === "ROUND_TRIP" && (minDays === null || maxDays === null || minDays < 1 || maxDays < minDays)) {
    throw new Error("Para ida e volta, informe a estadia mínima e a máxima (a máxima não pode ser menor).");
  }
  const targetPriceBrl = decimalOpcional(f, "targetPriceBrl");
  const targetMiles = inteiroOpcional(f, "targetMiles");
  if (targetPriceBrl === null && targetMiles === null) throw new Error("Defina pelo menos um alvo: em reais ou em milhas.");

  await prisma.route.create({
    data: {
      origin,
      destination,
      tripType,
      dateStart: new Date(`${dateStart}T00:00:00Z`),
      dateEnd: new Date(`${dateEnd}T00:00:00Z`),
      minDays: tripType === "ROUND_TRIP" ? minDays : null,
      maxDays: tripType === "ROUND_TRIP" ? maxDays : null,
      outboundWeekdays: dias(f, "outboundWeekdays"),
      returnWeekdays: tripType === "ROUND_TRIP" ? dias(f, "returnWeekdays") : [],
      directOnly: f.get("directOnly") === "on",
      maxStops: inteiroOpcional(f, "maxStops"),
      adults: inteiroOpcional(f, "adults") ?? 1,
      targetPriceBrl,
      targetMiles,
      checkIntervalHours: Math.max(1, inteiroOpcional(f, "checkIntervalHours") ?? 6),
    },
  });
}

export async function alternarRota(f: FormData) {
  const id = texto(f, "id");
  const rota = await prisma.route.findUniqueOrThrow({ where: { id } });
  await prisma.route.update({ where: { id }, data: { isActive: !rota.isActive } });
  revalidatePath("/");
  revalidatePath(`/rotas/${id}`);
}

export async function excluirRota(f: FormData) {
  await prisma.route.delete({ where: { id: texto(f, "id") } });
  revalidatePath("/");
  redirect("/");
}

export async function buscarAgora(f: FormData) {
  const id = texto(f, "id");
  await filas().agendador.add("varrer-rota", { routeId: id }, { removeOnComplete: 50, removeOnFail: 50 });
  revalidatePath(`/rotas/${id}`);
}

export async function retomarColetor() {
  await prisma.settings.update({
    where: { id: 1 },
    data: { collectorPaused: false, collectorPausedAt: null, collectorPauseReason: null },
  });
  await filas().busca.resume();
  revalidatePath("/", "layout");
}

export interface EstadoConfig {
  erro: string | null;
  salvoEm: number | null;
}

export async function salvarConfiguracoes(_: EstadoConfig, f: FormData): Promise<EstadoConfig> {
  try {
    const milheiro = decimalOpcional(f, "smilesMileCostBrl");
    const taxa = decimalOpcional(f, "estimatedTaxBrl");
    const cooldown = inteiroOpcional(f, "alertCooldownHours");
    await prisma.settings.upsert({ where: { id: 1 }, create: { id: 1 }, update: {} });
    await prisma.settings.update({
      where: { id: 1 },
      data: {
        ...(milheiro !== null && { smilesMileCostBrl: milheiro }),
        ...(taxa !== null && { estimatedTaxBrl: taxa }),
        ...(cooldown !== null && { alertCooldownHours: cooldown }),
        telegramChatId: texto(f, "telegramChatId") || null,
      },
    });
  } catch (e) {
    return { erro: (e as Error).message, salvoEm: null };
  }
  revalidatePath("/", "layout");
  return { erro: null, salvoEm: Date.now() };
}

export async function salvarPrograma(_: EstadoConfig, f: FormData): Promise<EstadoConfig> {
  try {
    const id = texto(f, "id");
    const milheiro = decimalOpcional(f, "mileCostBrl");
    const fixo = inteiroOpcional(f, "flatMiles");
    const ate = f.getAll("bandAte").map((v) => Number(String(v).trim()));
    const milhas = f.getAll("bandMilhas").map((v) => Number(String(v).trim()));
    const bands = ate
      .map((a, i) => ({ ateMilhasVoadas: a, milhas: milhas[i] }))
      .filter((b) => Number.isFinite(b.ateMilhasVoadas) && b.ateMilhasVoadas > 0 && Number.isFinite(b.milhas) && b.milhas > 0)
      .sort((a, b) => a.ateMilhasVoadas - b.ateMilhasVoadas);
    const atual = await prisma.fixedChartProgram.findUniqueOrThrow({ where: { id } });
    if (atual.flatMiles !== null && fixo === null) throw new Error("Informe as milhas por trecho.");
    if (atual.flatMiles === null && bands.length === 0) throw new Error("A tabela por distância precisa de pelo menos uma faixa.");
    await prisma.fixedChartProgram.update({
      where: { id },
      data: {
        mileCostBrl: milheiro,
        isActive: f.get("isActive") === "on",
        ...(atual.flatMiles !== null ? { flatMiles: fixo } : { bands }),
      },
    });
  } catch (e) {
    return { erro: (e as Error).message, salvoEm: null };
  }
  revalidatePath("/", "layout");
  return { erro: null, salvoEm: Date.now() };
}
