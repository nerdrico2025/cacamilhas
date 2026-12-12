"use client";

import { useActionState } from "react";
import { entrar, type EstadoLogin } from "./acoes";

export function FormLogin({ volta }: { volta: string }) {
  const [estado, acao, enviando] = useActionState<EstadoLogin, FormData>(entrar, { erro: null, usuario: "", tentativa: 0 });
  return (
    <form action={acao} className="campos">
      <input type="hidden" name="volta" value={volta} />
      <label className="campo">
        <span>Usuário</span>
        <input key={`u${estado.tentativa}`} name="usuario" autoComplete="username" required autoFocus={!estado.usuario} defaultValue={estado.usuario} />
      </label>
      <label className="campo">
        <span>Senha</span>
        <input key={`s${estado.tentativa}`} name="senha" type="password" autoComplete="current-password" required autoFocus={Boolean(estado.usuario)} />
      </label>
      {estado.erro && <p className="erro-form">{estado.erro}</p>}
      <button className="btn btn-primario btn-grande" disabled={enviando}>
        {enviando ? "Entrando…" : "Entrar"}
      </button>
    </form>
  );
}
