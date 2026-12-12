import { NextResponse, type NextRequest } from "next/server";
import { COOKIE_SESSAO, lerSessao } from "./lib/sessao";

/** Tudo exige sessão, menos a tela de login. */
export async function middleware(req: NextRequest) {
  if (!process.env.PAINEL_SENHA) {
    return new NextResponse("Defina PAINEL_SENHA para usar o painel.", { status: 503 });
  }
  const { pathname } = req.nextUrl;
  if (pathname === "/login") return NextResponse.next();

  const usuario = await lerSessao(req.cookies.get(COOKIE_SESSAO)?.value);
  if (usuario) return NextResponse.next();

  const url = req.nextUrl.clone();
  url.pathname = "/login";
  url.search = pathname === "/" ? "" : `?volta=${encodeURIComponent(pathname)}`;
  return NextResponse.redirect(url);
}

export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.svg).*)"] };
