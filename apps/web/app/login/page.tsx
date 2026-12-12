import { FormLogin } from "./form";

const MOTIVOS: Record<string, string> = {
  "sem-cookie": "o navegador não guardou o cookie de login (código sem-cookie).",
  formato: "o cookie de login chegou com formato inválido (código formato).",
  vencida: "a sessão já estava vencida (código vencida).",
  assinatura: "a assinatura do cookie não confere; a senha do painel pode ter mudado (código assinatura).",
};

export const metadata = { title: "Entrar · Caça Milhas" };

export default async function Login({ searchParams }: { searchParams: Promise<{ volta?: string; motivo?: string }> }) {
  const { volta, motivo } = await searchParams;
  const aviso = motivo ? (MOTIVOS[motivo] ?? `motivo: ${motivo}`) : null;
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
          {aviso && (
            <p className="erro-form" style={{ marginBottom: 16 }}>
              Usuário e senha aceitos, mas o painel não conseguiu manter a sessão: {aviso}
            </p>
          )}
          <FormLogin volta={volta ?? "/"} />
        </div>
      </div>
    </div>
  );
}
