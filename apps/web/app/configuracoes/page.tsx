import { lerConfiguracoes } from "@/lib/db";
import { salvarConfiguracoes } from "../acoes";

export const dynamic = "force-dynamic";

export default async function Configuracoes() {
  const cfg = await lerConfiguracoes();
  return (
    <>
      <h1>Configurações</h1>
      <form action={salvarConfiguracoes} className="formulario">
        <label>
          Valor do milheiro Smiles (R$ por 1.000 milhas)
          <input name="smilesMileCostBrl" inputMode="decimal" defaultValue={String(cfg.smilesMileCostBrl)} />
        </label>
        <label>
          Taxa de embarque estimada por trecho (R$)
          <input name="estimatedTaxBrl" inputMode="decimal" defaultValue={String(cfg.estimatedTaxBrl)} />
          <span className="suave">A busca da Smiles não traz a taxa; ela só aparece depois de escolher o voo.</span>
        </label>
        <label>
          Chat ID do Telegram
          <input name="telegramChatId" defaultValue={cfg.telegramChatId ?? ""} placeholder="123456789" />
          <span className="suave">Opcional se TELEGRAM_CHAT_ID estiver definido no worker; o valor daqui tem prioridade. O token do bot fica em TELEGRAM_BOT_TOKEN.</span>
        </label>
        <label>
          Cooldown de alertas (horas)
          <input type="number" name="alertCooldownHours" min={0} defaultValue={cfg.alertCooldownHours} />
        </label>
        <button className="primario">Salvar</button>
      </form>
    </>
  );
}
