import type { ReactNode } from "react";
import "./globals.css";

export const metadata = { title: "Caça Milhas" };

export default function Raiz({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
