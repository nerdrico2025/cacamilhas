import { FormLogin } from "./form";

export const metadata = { title: "Entrar · Caça Milhas" };

export default async function Login({ searchParams }: { searchParams: Promise<{ volta?: string }> }) {
  const { volta } = await searchParams;
  return (
    <div className="login">
      <div className="login-arte" aria-hidden>
        <div className="login-arte-conteudo">
          <img src="/icon.svg" alt="" width={44} height={44} />
          <h2>Milhas no preço certo.</h2>
          <p>Monitore trechos com datas flexíveis e receba o alerta no Telegram quando a tarifa Clube Smiles cair.</p>
        </div>
      </div>
      <div className="login-form">
        <div className="login-cartao">
          <div className="login-cabecalho">
            <img src="/icon.svg" alt="" width={36} height={36} />
            <h1>Entrar</h1>
            <p>Acesse o seu painel do Caça Milhas.</p>
          </div>
          <FormLogin volta={volta ?? "/"} />
        </div>
      </div>
    </div>
  );
}
