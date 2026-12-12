import Link from "next/link";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata = { title: "Caça Milhas" };

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>
        <header>
          <Link href="/" className="marca">Caça Milhas</Link>
          <nav>
            <Link href="/">Rotas</Link>
            <Link href="/rotas/nova">Nova rota</Link>
            <Link href="/configuracoes">Configurações</Link>
          </nav>
        </header>
        <main>{children}</main>
      </body>
    </html>
  );
}
