import Link from "next/link";
import { FormRota } from "./form";

export const metadata = { title: "Nova rota · Caça Milhas" };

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
      <FormRota />
    </>
  );
}
