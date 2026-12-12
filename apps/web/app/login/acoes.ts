"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { setTimeout as esperar } from "node:timers/promises";
import { COOKIE_MARCA_LOGIN, COOKIE_SESSAO, DURACAO_SESSAO_MS, criarSessao, iguais, usuarioDoPainel } from "@/lib/sessao";

export interface EstadoLogin {
  erro: string | null;
  /** Usuário digitado, para não apagar o campo depois de um erro. */
  usuario: string;
  tentativa: number;
}

function destinoSeguro(v: string): string {
  return v.startsWith("/") && !v.startsWith("//") ? v : "/";
}

export async function entrar(anterior: EstadoLogin, f: FormData): Promise<EstadoLogin> {
  const usuario = String(f.get("usuario") ?? "").trim();
  const senha = String(f.get("senha") ?? "");
  const okUsuario = iguais(usuario.toLowerCase(), usuarioDoPainel().toLowerCase());
  const okSenha = iguais(senha, process.env.PAINEL_SENHA ?? "");
  if (!okUsuario || !okSenha) {
    await esperar(800); // freia tentativas em sequência
    return { erro: "Usuário ou senha incorretos.", usuario, tentativa: anterior.tentativa + 1 };
  }
  // "Secure" só quando o acesso é por HTTPS (atrás do proxy do Easypanel vem em x-forwarded-proto).
  const h = await headers();
  const proto = h.get("x-forwarded-proto")?.split(",")[0].trim() ?? (process.env.NODE_ENV === "production" ? "https" : "http");
  const seguro = proto === "https";
  const jar = await cookies();
  jar.set(COOKIE_SESSAO, await criarSessao(usuarioDoPainel()), {
    httpOnly: true,
    sameSite: "lax",
    secure: seguro,
    path: "/",
    maxAge: DURACAO_SESSAO_MS / 1000,
  });
  jar.set(COOKIE_MARCA_LOGIN, "1", { httpOnly: true, sameSite: "lax", secure: false, path: "/", maxAge: 120 });
  console.log(`[login] credenciais aceitas; cookie de sessão gravado (secure=${seguro}, proto=${proto})`);
  redirect(destinoSeguro(String(f.get("volta") ?? "/")));
}

export async function sair() {
  (await cookies()).delete(COOKIE_SESSAO);
  redirect("/login");
}
