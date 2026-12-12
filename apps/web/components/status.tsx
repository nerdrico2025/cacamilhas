const MAPA: Record<string, { nome: string; cls: string }> = {
  OK: { nome: "Sucesso", cls: "pill pill-ok" },
  BLOCKED: { nome: "Bloqueio", cls: "pill pill-erro" },
  ERROR: { nome: "Erro", cls: "pill pill-aviso" },
};

export function Status({ s }: { s: string | null | undefined }) {
  if (!s) return <span className="pill">Aguardando</span>;
  const m = MAPA[s] ?? { nome: s, cls: "pill" };
  return <span className={m.cls}>{m.nome}</span>;
}
