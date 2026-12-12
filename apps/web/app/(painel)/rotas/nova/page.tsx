import Link from "next/link";
import { FormRota } from "./form";

export const metadata = { title: "Nova rota · Caça Milhas" };

export const dynamic = "force-dynamic";

function maxPorVarredura(): number {
  const n = Number(process.env.MAX_SEARCHES_PER_RUN);
  return Number.isInteger(n) && n > 0 ? n : 12;
}

export default function NovaRota() {
  return (
    <>
      <Link href="/" className="voltar">← Visão geral</Link>
      <div className="pagina-topo">
        <div>
          <h1>Nova rota</h1>
          <p className="subtitulo">Defina o trecho, a janela de datas e quanto você aceita pagar.</p>
        </div>
      </div>
      <FormRota maxPorVarredura={maxPorVarredura()} />
    </>
  );
}
