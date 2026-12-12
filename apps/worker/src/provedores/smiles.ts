import { chromium, type Browser, type Response } from "playwright";
import { classificarResposta, lerBuscaSmiles, linkBuscaSmiles, SMILES_SEARCH_URL_PART, type Trecho } from "@cacamilhas/core";
import type { FlightProvider, ResultadoBusca } from "./tipos.js";

/**
 * Coleta da Smiles com um Chromium comum, sem plugins de stealth, sem proxy
 * e sem nada para esconder que é automação. Abre a página de busca, espera a
 * resposta JSON da API interna e lê as tarifas. Qualquer sinal de bloqueio é
 * devolvido como "bloqueio" para o coletor pausar.
 */
export class SmilesProvider implements FlightProvider {
  readonly nome = "SMILES" as const;
  private browser: Browser | null = null;

  constructor(private readonly timeoutMs: number) {}

  private async navegador(): Promise<Browser> {
    if (!this.browser || !this.browser.isConnected()) {
      this.browser = await chromium.launch({ headless: true });
    }
    return this.browser;
  }

  async buscar(trecho: Trecho, adultos: number): Promise<ResultadoBusca> {
    const browser = await this.navegador();
    const contexto = await browser.newContext({ locale: "pt-BR", timezoneId: "America/Sao_Paulo" });
    try {
      const pagina = await contexto.newPage();
      // Economia de banda: não baixa imagens, fontes nem mídia.
      await pagina.route("**/*", (rota) => {
        const tipo = rota.request().resourceType();
        return tipo === "image" || tipo === "font" || tipo === "media" ? rota.abort() : rota.continue();
      });

      const esperaBusca = pagina
        .waitForResponse(
          (r) => r.url().includes(SMILES_SEARCH_URL_PART) && r.request().method() === "GET",
          { timeout: this.timeoutMs },
        )
        .catch(() => null);

      let doc;
      try {
        doc = await pagina.goto(linkBuscaSmiles({ ...trecho, adults: adultos }), {
          waitUntil: "domcontentloaded",
          timeout: this.timeoutMs,
        });
      } catch (e) {
        // Falha de rede ou DNS ao abrir a página não é bloqueio da Smiles: vira erro comum.
        return { tipo: "erro", motivo: `página não abriu: ${(e as Error).message.split("\n")[0]}`, httpStatus: null };
      }
      if (doc) {
        const c = classificarResposta(doc.status(), "");
        if (c.tipo === "bloqueio") return { ...c, httpStatus: doc.status() };
      }

      const resposta: Response | null = await esperaBusca;
      if (!resposta) {
        const html = await pagina.content().catch(() => "");
        const c = classificarResposta(200, html);
        if (c.tipo === "bloqueio") return { ...c, httpStatus: null };
        // A página abre mas a busca nunca responde: é o comportamento visto quando a Smiles barra o IP.
        return {
          tipo: "bloqueio",
          motivo: `a busca não respondeu em ${Math.round(this.timeoutMs / 1000)}s (provável bloqueio)`,
          httpStatus: null,
        };
      }

      const status = resposta.status();
      const corpo = await resposta.text().catch(() => "");
      const c = classificarResposta(status, status === 200 ? "" : corpo);
      if (c.tipo !== "ok") return { ...c, httpStatus: status };

      let json: unknown;
      try {
        json = JSON.parse(corpo);
      } catch {
        return { tipo: "erro", motivo: "resposta da busca não é JSON", httpStatus: status };
      }
      return { tipo: "ok", tarifas: lerBuscaSmiles(json, trecho), httpStatus: status };
    } finally {
      await contexto.close().catch(() => {});
    }
  }

  async fechar(): Promise<void> {
    await this.browser?.close().catch(() => {});
    this.browser = null;
  }
}
