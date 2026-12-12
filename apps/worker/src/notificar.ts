import { enviarTelegram } from "@cacamilhas/core";
import { config } from "./config.js";
import { lerConfiguracoes } from "./db.js";

/** Envia ao Telegram se o bot e o chat estiverem configurados. Devolve true se enviou. */
export async function notificarTelegram(html: string): Promise<boolean> {
  const cfg = await lerConfiguracoes();
  const chatId = cfg.telegramChatId || config.telegramChatId;
  if (!config.telegramToken || !chatId) {
    console.warn("[telegram] TELEGRAM_BOT_TOKEN ou TELEGRAM_CHAT_ID não configurado; mensagem não enviada");
    return false;
  }
  await enviarTelegram(config.telegramToken, chatId, html);
  return true;
}
