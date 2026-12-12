import { NextResponse, type NextRequest } from "next/server";
import { COOKIE_MARCA_LOGIN, COOKIE_SESSAO, verificarSessao } from "./lib/sessao";

/** Tudo exige sessão, menos a tela de login. */
export async function middleware(req: NextRequest) {
  if (!process.env.PAINEL_SENHA) {
    return new NextResponse("Defina PAINEL_SENHA para usar o painel.", { status: 503 });
  }
  const { pathname } = req.nextUrl;
  if (pathname === "/login") return NextResponse.next();

  const r = await verificarSessao(req.cookies.get(COOKIE_SESSAO)?.value);
  if ("usuario" in r) return NextResponse.next();

  // Acabou de fazer login e mesmo assim não há sessão válida: mostra o motivo na tela de login.
  const acabouDeEntrar = req.cookies.has(COOKIE_MARCA_LOGIN);
  const motivo = r.motivo === "sem-cookie" && !acabouDeEntrar ? null : r.motivo;
  if (motivo) {
    console.warn(`[login] sessão recusada em ${pathname}: ${motivo}; proto=${req.headers.get("x-forwarded-proto") ?? "?"}`);
  }

  const url = req.nextUrl.clone();
  url.pathname = "/login";
  const params = new URLSearchParams();
  if (pathname !== "/") params.set("volta", pathname);
  if (motivo) params.set("motivo", motivo);
  url.search = params.toString() ? `?${params}` : "";
  const resposta = NextResponse.redirect(url);
  if (acabouDeEntrar) resposta.cookies.delete(COOKIE_MARCA_LOGIN);
  return resposta;
}

export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.svg).*)"] };
