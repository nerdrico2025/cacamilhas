"use client";

import { startTransition, useActionState } from "react";
import { salvarPrograma, type EstadoConfig } from "../acoes";

export interface DadosPrograma {
  id: string;
  name: string;
  airline: string;
  isActive: boolean;
  mileCostBrl: string;
  flatMiles: number | null;
  bands: { ateMilhasVoadas: number; milhas: number }[];
  sourceUrl: string;
  sourceKind: string;
  checkedAt: string;
}

export function FormPrograma({ p }: { p: DadosPrograma }) {
  const [estado, acao, enviando] = useActionState<EstadoConfig, FormData>(salvarPrograma, { erro: null, salvoEm: null });
  return (
    <form
      className="cartao form-secao"
      onSubmit={(e) => {
        e.preventDefault();
        const dados = new FormData(e.currentTarget);
        startTransition(() => acao(dados));
      }}
    >
      <input type="hidden" name="id" value={p.id} />
      <div className="programa-cabecalho">
        <div>
          <h3>{p.name}</h3>
          <p className="ajuda" style={{ margin: "2px 0 0" }}>
            Emite voos da {p.airline} · <a href={p.sourceUrl} target="_blank" rel="noreferrer">fonte {p.sourceKind}</a>, conferida em {p.checkedAt}
          </p>
        </div>
        <label className="interruptor">
          <input type="checkbox" name="isActive" defaultChecked={p.isActive} /> Usar
        </label>
      </div>
      <div className="linha">
        <label className="campo">
          <span>Seu milheiro nesse programa</span>
          <div className="com-prefixo"><i>R$</i><input name="mileCostBrl" inputMode="decimal" defaultValue={p.mileCostBrl} placeholder="ex.: 70" /></div>
          <small>Quanto você paga por 1.000 milhas ou pontos.</small>
        </label>
        {p.flatMiles !== null && (
          <label className="campo">
            <span>Milhas por trecho</span>
            <input type="number" name="flatMiles" min={0} step={500} defaultValue={p.flatMiles} />
            <small>Preço único, qualquer distância.</small>
          </label>
        )}
      </div>
      {p.flatMiles === null && (
        <div className="campo">
          <span>Faixas por distância do trecho</span>
          <div className="faixas">
            {p.bands.map((b, i) => (
              <div key={i} className="faixa-linha">
                <span className="suave">até</span>
                <input type="number" name="bandAte" min={1} defaultValue={b.ateMilhasVoadas} aria-label="Distância máxima em milhas voadas" />
                <span className="suave">milhas voadas →</span>
                <input type="number" name="bandMilhas" min={0} step={500} defaultValue={b.milhas} aria-label="Milhas cobradas" />
                <span className="suave">pontos</span>
              </div>
            ))}
          </div>
        </div>
      )}
      {estado.erro && <p className="erro-form">{estado.erro}</p>}
      <div className="form-rodape">
        {estado.salvoEm && !enviando && <span className="pill pill-ok" style={{ alignSelf: "center" }}>Salvo</span>}
        <button className="btn" disabled={enviando}>{enviando ? "Salvando…" : "Salvar programa"}</button>
      </div>
    </form>
  );
}
