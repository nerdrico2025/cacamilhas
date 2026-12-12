export { formatarBrl, formatarMilhas } from "@cacamilhas/core";

export function dataBr(d: Date | string | null | undefined): string {
  if (!d) return "—";
  const iso = typeof d === "string" ? d : d.toISOString().slice(0, 10);
  return iso.slice(0, 10).split("-").reverse().join("/");
}

/** "12 mar" */
export function dataCurta(d: Date | string): string {
  const iso = typeof d === "string" ? d : d.toISOString().slice(0, 10);
  const [y, m, dia] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, dia)).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", timeZone: "UTC" }).replace(".", "");
}

export function diaSemana(d: Date | string): string {
  const iso = typeof d === "string" ? d : d.toISOString().slice(0, 10);
  const [y, m, dia] = iso.split("-").map(Number);
  return DIAS[new Date(Date.UTC(y, m - 1, dia)).getUTCDay()];
}

export function dataHoraBr(d: Date | null | undefined): string {
  if (!d) return "—";
  return d.toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" });
}

/** "há 5 min", "há 3 h", "há 2 dias" */
export function haQuanto(d: Date | null | undefined, agora = new Date()): string {
  if (!d) return "nunca";
  const min = Math.round((agora.getTime() - d.getTime()) / 60000);
  if (min < 1) return "agora";
  if (min < 60) return `há ${min} min`;
  const h = Math.round(min / 60);
  if (h < 48) return `há ${h} h`;
  return `há ${Math.round(h / 24)} dias`;
}

export function duracao(min: number | null): string {
  if (!min) return "—";
  return `${Math.floor(min / 60)}h${String(min % 60).padStart(2, "0")}`;
}

export const DIAS = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
