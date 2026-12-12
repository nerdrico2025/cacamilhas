import { rotuloAeroporto } from "./aeroportos.js";
import { formatarBrl, formatarMilhas } from "./milheiro.js";
import type { Oportunidade } from "./oportunidades.js";
import { linkBuscaSmiles } from "./smiles.js";
import type { TarifaVoo } from "./tipos.js";

function escapar(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function dataBr(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}

function descreverVoo(t: TarifaVoo): string {
  const paradas = t.stops === 0 ? "direto" : t.stops === 1 ? "1 parada" : `${t.stops} paradas`;
  const dur = t.durationMinutes ? `, ${Math.floor(t.durationMinutes / 60)}h${String(t.durationMinutes % 60).padStart(2, "0")}` : "";
  const voo = t.flightNumber ? ` ${t.flightNumber}` : "";
  return `${rotuloAeroporto(t.origin)} → ${rotuloAeroporto(t.destination)} em ${dataBr(t.date)}${voo} (${paradas}${dur}): ${formatarMilhas(t.miles)}`;
}

/** Mensagem de oportunidade em HTML do Telegram. */
export function mensagemOportunidade(o: Oportunidade, adults = 1, extras: string[] = []): string {
  const linhas = [
    "✈️ <b>Oportunidade Smiles</b>",
    "",
    `Ida: ${escapar(descreverVoo(o.ida))}`,
  ];
  if (o.volta) linhas.push(`Volta: ${escapar(descreverVoo(o.volta))}`);
  linhas.push(
    "",
    `<b>Clube Smiles: ${formatarMilhas(o.milhas)} + ${formatarBrl(o.taxaBrl)} taxa (estimada) = ${formatarBrl(o.equivalenteBrl)} equiv.</b>`,
    "",
    `<a href="${linkBuscaSmiles({ ...o.ida, adults })}">Abrir busca da ida na Smiles</a>`,
  );
  if (o.volta) linhas.push(`<a href="${linkBuscaSmiles({ ...o.volta, adults })}">Abrir busca da volta na Smiles</a>`);
  if (extras.length > 0) linhas.push("", ...extras.map(escapar));
  return linhas.join("\n");
}

/** Aviso técnico quando a Smiles bloqueia o coletor. */
export function mensagemBloqueio(motivo: string): string {
  return [
    "⚠️ <b>Coletor pausado</b>",
    "",
    `A Smiles bloqueou a consulta (${escapar(motivo)}).`,
    "O monitor parou e não vai tentar contornar o bloqueio.",
    "Retome pelo painel quando quiser tentar de novo.",
  ].join("\n");
}

export async function enviarTelegram(
  token: string,
  chatId: string,
  html: string,
  fetchFn: typeof fetch = fetch,
): Promise<void> {
  const r = await fetchFn(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text: html, parse_mode: "HTML", disable_web_page_preview: true }),
  });
  if (!r.ok) {
    const corpo = await r.text().catch(() => "");
    throw new Error(`Telegram respondeu ${r.status}: ${corpo.slice(0, 200)}`);
  }
}
