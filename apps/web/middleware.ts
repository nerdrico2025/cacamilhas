import { NextResponse, type NextRequest } from "next/server";

/** Login único: autenticação básica com a senha de PAINEL_SENHA. */
export function middleware(req: NextRequest) {
  const senha = process.env.PAINEL_SENHA;
  if (!senha) {
    return new NextResponse("Defina PAINEL_SENHA para usar o painel.", { status: 503 });
  }
  const auth = req.headers.get("authorization") ?? "";
  if (auth.startsWith("Basic ")) {
    const [, informada] = atob(auth.slice(6)).split(/:(.*)/s);
    if (informada === senha) return NextResponse.next();
  }
  return new NextResponse("Autenticação necessária", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="Caca Milhas", charset="UTF-8"' },
  });
}

export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"] };
