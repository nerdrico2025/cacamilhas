import { beforeAll, describe, expect, it } from "vitest";
import { criarSessao, lerSessao } from "./sessao";

beforeAll(() => {
  process.env.PAINEL_SENHA = "segredo-de-teste";
});

describe("sessão do painel", () => {
  it.each(["admin", "rafael", "rafael@exemplo.com.br", "joão.silva"])("aceita o usuário %s", async (u) => {
    expect(await lerSessao(await criarSessao(u))).toBe(u);
  });
  it("recusa cookie adulterado", async () => {
    const c = await criarSessao("admin");
    expect(await lerSessao(c.slice(0, -2) + "xx")).toBeNull();
  });
  it("recusa sessão vencida", async () => {
    const c = await criarSessao("admin", Date.now() - 31 * 24 * 3600_000);
    expect(await lerSessao(c)).toBeNull();
  });
  it("recusa sessão assinada com outra senha", async () => {
    const c = await criarSessao("admin");
    process.env.PAINEL_SENHA = "outra";
    expect(await lerSessao(c)).toBeNull();
    process.env.PAINEL_SENHA = "segredo-de-teste";
  });
});
