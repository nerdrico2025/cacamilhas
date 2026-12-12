/**
 * Sessão do painel: cookie assinado com HMAC-SHA256 (Web Crypto, funciona no middleware e no servidor).
 * Valor do cookie: "<usuario em base64url>.<expira_em_ms>.<assinatura>".
 * O usuário vai em base64url para que pontos (ex.: um e-mail) não quebrem o formato.
 */
export const COOKIE_SESSAO = "cm_sessao";
export const DURACAO_SESSAO_MS = 30 * 24 * 60 * 60 * 1000;

function segredo(): string {
  const s = process.env.SESSION_SECRET || process.env.PAINEL_SENHA;
  if (!s) throw new Error("Defina PAINEL_SENHA");
  return `cacamilhas:${s}`;
}

function base64url(buf: ArrayBuffer): string {
  let bin = "";
  for (const b of new Uint8Array(buf)) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function assinar(texto: string): Promise<string> {
  const chave = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(segredo()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return base64url(await crypto.subtle.sign("HMAC", chave, new TextEncoder().encode(texto)));
}

/** Comparação em tempo constante para strings. */
export function iguais(a: string, b: string): boolean {
  const ea = new TextEncoder().encode(a);
  const eb = new TextEncoder().encode(b);
  let dif = ea.length ^ eb.length;
  for (let i = 0; i < Math.max(ea.length, eb.length); i++) dif |= (ea[i] ?? 0) ^ (eb[i] ?? 0);
  return dif === 0;
}

function codificar(texto: string): string {
  return base64url(new TextEncoder().encode(texto).buffer as ArrayBuffer);
}

function decodificar(b64: string): string | null {
  try {
    const bin = atob(b64.replace(/-/g, "+").replace(/_/g, "/"));
    return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
  } catch {
    return null;
  }
}

export async function criarSessao(usuario: string, agora = Date.now()): Promise<string> {
  const corpo = `${codificar(usuario)}.${agora + DURACAO_SESSAO_MS}`;
  return `${corpo}.${await assinar(corpo)}`;
}

export type MotivoSessao = "sem-cookie" | "formato" | "vencida" | "assinatura";

/** Valida o cookie e diz o motivo quando ele é recusado. */
export async function verificarSessao(
  valor: string | undefined,
  agora = Date.now(),
): Promise<{ usuario: string } | { motivo: MotivoSessao }> {
  if (!valor) return { motivo: "sem-cookie" };
  const partes = valor.split(".");
  if (partes.length !== 3) return { motivo: "formato" };
  const [usuario, expira, assinatura] = partes;
  if (!/^\d+$/.test(expira)) return { motivo: "formato" };
  if (Number(expira) < agora) return { motivo: "vencida" };
  if (!iguais(assinatura, await assinar(`${usuario}.${expira}`))) return { motivo: "assinatura" };
  const nome = decodificar(usuario);
  return nome === null ? { motivo: "formato" } : { usuario: nome };
}

/** Devolve o usuário da sessão, ou null se o cookie for inválido ou estiver vencido. */
export async function lerSessao(valor: string | undefined, agora = Date.now()): Promise<string | null> {
  const r = await verificarSessao(valor, agora);
  return "usuario" in r ? r.usuario : null;
}

/** Marca curta gravada no login, para saber se o navegador descartou o cookie da sessão. */
export const COOKIE_MARCA_LOGIN = "cm_login";

export function usuarioDoPainel(): string {
  return process.env.PAINEL_USUARIO || "admin";
}
