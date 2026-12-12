import { enviarTelegram } from "@cacamilhas/core";
import { config } from "./config.js";
import { lerConfiguracoes } from "./db.js";

/** Envia ao Telegram se o bot e o chat estiverem configurados. Devolve true se enviou. */
export async function notificarTelegram(html: string): Promise<boolean> {
  const cfg = await lerConfiguracoes();
  if (!config.telegramToken || !cfg.telegramChatId) {
    console.warn("[telegram] TELEGRAM_BOT_TOKEN ou chat id não configurado; mensagem não enviada");
    return false;
  }
  await enviarTelegram(config.telegramToken, cfg.telegramChatId, html);
  return true;
}
