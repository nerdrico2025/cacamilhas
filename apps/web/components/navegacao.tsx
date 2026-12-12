"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITENS = [
  { href: "/", nome: "Visão geral" },
  { href: "/rotas/nova", nome: "Nova rota" },
  { href: "/configuracoes", nome: "Configurações" },
];

export function Navegacao() {
  const atual = usePathname();
  return (
    <nav className="nav">
      {ITENS.map((i) => {
        const ativo = i.href === "/" ? atual === "/" || atual.startsWith("/rotas/") && atual !== "/rotas/nova" : atual.startsWith(i.href);
        return (
          <Link key={i.href} href={i.href} className={ativo ? "nav-item ativo" : "nav-item"}>
            {i.nome}
          </Link>
        );
      })}
    </nav>
  );
}
