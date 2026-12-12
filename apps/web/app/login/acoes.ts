"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { setTimeout as esperar } from "node:timers/promises";
import { COOKIE_SESSAO, DURACAO_SESSAO_MS, criarSessao, iguais, usuarioDoPainel } from "@/lib/sessao";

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
  const jar = await cookies();
  jar.set(COOKIE_SESSAO, await criarSessao(usuarioDoPainel()), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: DURACAO_SESSAO_MS / 1000,
  });
  redirect(destinoSeguro(String(f.get("volta") ?? "/")));
}

export async function sair() {
  (await cookies()).delete(COOKIE_SESSAO);
  redirect("/login");
}
