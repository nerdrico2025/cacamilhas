"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { filas } from "@/lib/filas";

const IATA = /^[A-Z]{3}$/;

function texto(f: FormData, k: string): string {
  return String(f.get(k) ?? "").trim();
}

function inteiroOpcional(f: FormData, k: string): number | null {
  const v = texto(f, k);
  if (v === "") return null;
  const n = Number(v);
  if (!Number.isInteger(n) || n < 0) throw new Error(`Campo ${k} inválido`);
  return n;
}

function decimalOpcional(f: FormData, k: string): number | null {
  const v = texto(f, k).replace(",", ".");
  if (v === "") return null;
  const n = Number(v);
  if (!Number.isFinite(n) || n < 0) throw new Error(`Campo ${k} inválido`);
  return n;
}

function dias(f: FormData, k: string): number[] {
  return f.getAll(k).map(Number).filter((n) => Number.isInteger(n) && n >= 0 && n <= 6);
}

export async function criarRota(f: FormData) {
  const origin = texto(f, "origin").toUpperCase();
  const destination = texto(f, "destination").toUpperCase();
  if (!IATA.test(origin) || !IATA.test(destination)) throw new Error("Use códigos IATA de 3 letras");
  const tripType = texto(f, "tripType") === "ROUND_TRIP" ? "ROUND_TRIP" : "ONE_WAY";
  const dateStart = texto(f, "dateStart");
  const dateEnd = texto(f, "dateEnd");
  if (!dateStart || !dateEnd || dateEnd < dateStart) throw new Error("Janela de datas inválida");
  const minDays = inteiroOpcional(f, "minDays");
  const maxDays = inteiroOpcional(f, "maxDays");
  if (tripType === "ROUND_TRIP" && (minDays === null || maxDays === null || maxDays < minDays || minDays < 1)) {
    throw new Error("Para ida e volta, informe a estadia mínima e máxima");
  }
  const targetPriceBrl = decimalOpcional(f, "targetPriceBrl");
  const targetMiles = inteiroOpcional(f, "targetMiles");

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
  revalidatePath("/");
  redirect("/");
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
  revalidatePath("/");
}

export async function salvarConfiguracoes(f: FormData) {
  const milheiro = decimalOpcional(f, "smilesMileCostBrl");
  const taxa = decimalOpcional(f, "estimatedTaxBrl");
  const cooldown = inteiroOpcional(f, "alertCooldownHours");
  await prisma.settings.upsert({
    where: { id: 1 },
    create: { id: 1 },
    update: {},
  });
  await prisma.settings.update({
    where: { id: 1 },
    data: {
      ...(milheiro !== null && { smilesMileCostBrl: milheiro }),
      ...(taxa !== null && { estimatedTaxBrl: taxa }),
      ...(cooldown !== null && { alertCooldownHours: cooldown }),
      telegramChatId: texto(f, "telegramChatId") || null,
    },
  });
  revalidatePath("/configuracoes");
  redirect("/");
}
