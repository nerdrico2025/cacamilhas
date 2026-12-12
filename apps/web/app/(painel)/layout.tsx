import type { ReactNode } from "react";
import Link from "next/link";
import { cookies } from "next/headers";
import { Navegacao } from "@/components/navegacao";
import { IconeSair } from "@/components/icones";
import { COOKIE_SESSAO, lerSessao } from "@/lib/sessao";
import { sair } from "../login/acoes";

export default async function LayoutPainel({ children }: { children: ReactNode }) {
  const usuario = (await lerSessao((await cookies()).get(COOKIE_SESSAO)?.value)) ?? "";
  return (
    <div className="app">
      <header className="topo">
        <div className="topo-interno">
          <Link href="/" className="marca">
            <img src="/icon.svg" alt="" width={28} height={28} />
            <span>Caça Milhas</span>
          </Link>
          <Navegacao />
          <div className="usuario">
            <span className="avatar">{usuario.slice(0, 1).toUpperCase()}</span>
            <span className="usuario-nome">{usuario}</span>
            <form action={sair}>
              <button className="btn btn-fantasma btn-icone" title="Sair" aria-label="Sair">
                <IconeSair />
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="conteudo">{children}</main>
    </div>
  );
}
