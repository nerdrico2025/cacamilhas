import { lerConfiguracoes } from "@/lib/db";
import { FormConfig } from "./form";

export const dynamic = "force-dynamic";

export default async function Configuracoes() {
  const cfg = await lerConfiguracoes();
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
    </>
  );
}
