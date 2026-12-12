"use client";

import { startTransition, useActionState } from "react";
import { salvarConfiguracoes, type EstadoConfig } from "../acoes";

interface Inicial {
  smilesMileCostBrl: string;
  estimatedTaxBrl: string;
  telegramChatId: string;
  alertCooldownHours: number;
  chatPorVariavel: boolean;
}

export function FormConfig({ inicial }: { inicial: Inicial }) {
  const [estado, acao, enviando] = useActionState<EstadoConfig, FormData>(salvarConfiguracoes, { erro: null, salvoEm: null });
  return (
    <form
      className="form"
      // onSubmit em vez de action: assim o React não limpa os campos quando há erro de validação.
      onSubmit={(e) => {
        e.preventDefault();
        const dados = new FormData(e.currentTarget);
        startTransition(() => acao(dados));
      }}
    >
      <section className="cartao form-secao">
        <h3>Preço</h3>
        <p className="ajuda">Custo equivalente = milhas ÷ 1.000 × milheiro + taxa de embarque.</p>
        <div className="linha">
          <label className="campo">
            <span>Valor do milheiro Smiles</span>
            <div className="com-prefixo"><i>R$</i><input name="smilesMileCostBrl" inputMode="decimal" defaultValue={inicial.smilesMileCostBrl} /></div>
            <small>Quanto você paga por 1.000 milhas.</small>
          </label>
          <label className="campo">
            <span>Taxa de embarque por trecho</span>
            <div className="com-prefixo"><i>R$</i><input name="estimatedTaxBrl" inputMode="decimal" defaultValue={inicial.estimatedTaxBrl} /></div>
            <small>Estimada: a busca da Smiles não traz a taxa.</small>
          </label>
        </div>
      </section>

      <section className="cartao form-secao">
        <h3>Alertas no Telegram</h3>
        <div className="linha">
          <label className="campo">
            <span>Chat ID</span>
            <input name="telegramChatId" defaultValue={inicial.telegramChatId} placeholder={inicial.chatPorVariavel ? "Usando TELEGRAM_CHAT_ID" : "123456789"} />
            <small>{inicial.chatPorVariavel ? "Opcional: o valor daqui substitui o da variável." : "Ou defina TELEGRAM_CHAT_ID no worker."}</small>
          </label>
          <label className="campo">
            <span>Não repetir o mesmo alerta por (horas)</span>
            <input type="number" name="alertCooldownHours" min={0} defaultValue={inicial.alertCooldownHours} />
            <small>Se o preço cair mais, o alerta sai antes.</small>
          </label>
        </div>
      </section>

      {estado.erro && <p className="erro-form">{estado.erro}</p>}
      <div className="form-rodape">
        {estado.salvoEm && !enviando && <span className="pill pill-ok" style={{ alignSelf: "center" }}>Salvo</span>}
        <button className="btn btn-primario" disabled={enviando}>{enviando ? "Salvando…" : "Salvar"}</button>
      </div>
    </form>
  );
}
