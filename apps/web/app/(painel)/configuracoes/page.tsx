import { lerConfiguracoes } from "@/lib/db";
import { dataBr } from "@/lib/formato";
import { faixasDe, listarProgramas } from "@/lib/tabelas";
import { FormConfig } from "./form";
import { FormPrograma } from "./programa";

export const dynamic = "force-dynamic";

export default async function Configuracoes() {
  const cfg = await lerConfiguracoes();
  const programas = await listarProgramas();
  return (
    <>
      <div className="pagina-topo">
        <div>
          <h1>Configurações</h1>
          <p className="subtitulo">Valores usados no cálculo do custo equivalente e nos alertas.</p>
        </div>
      </div>
      <FormConfig
        inicial={{
          smilesMileCostBrl: String(cfg.smilesMileCostBrl),
          estimatedTaxBrl: String(cfg.estimatedTaxBrl),
          telegramChatId: cfg.telegramChatId ?? "",
          alertCooldownHours: cfg.alertCooldownHours,
          chatPorVariavel: Boolean(process.env.TELEGRAM_CHAT_ID),
        }}
      />

      <div className="secao-titulo" style={{ maxWidth: 760 }}>
        <h2>Tabelas fixas de milhas</h2>
      </div>
      <p className="subtitulo" style={{ maxWidth: 760, marginTop: -6, marginBottom: 16 }}>
        Programas com preço fixo por trecho. Informe o seu milheiro em cada um para o app comparar com a Smiles. Se o programa mudar a tabela, corrija aqui.
      </p>
      <div className="form">
        {programas.map((p) => (
          <FormPrograma
            key={p.id}
            p={{
              id: p.id,
              name: p.name,
              airline: p.airline,
              isActive: p.isActive,
              mileCostBrl: p.mileCostBrl === null ? "" : String(p.mileCostBrl),
              flatMiles: p.flatMiles,
              bands: faixasDe(p),
              sourceUrl: p.sourceUrl,
              sourceKind: p.sourceKind,
              checkedAt: dataBr(p.checkedAt),
            }}
          />
        ))}
      </div>
    </>
  );
}
