export { formatarBrl, formatarMilhas } from "@cacamilhas/core";

export function dataBr(d: Date | null | undefined): string {
  if (!d) return "—";
  return d.toISOString().slice(0, 10).split("-").reverse().join("/");
}

export function dataHoraBr(d: Date | null | undefined): string {
  if (!d) return "—";
  return d.toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" });
}

export const DIAS = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
